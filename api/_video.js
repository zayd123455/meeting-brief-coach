// Reads a YouTube video or an Instagram post for /api/read.
// It asks one outside service, Supadata, one request at a time:
//   1. the transcript (what is said in the video)
//   2. for Instagram only, the metadata (the caption and the author)
// A YouTube title comes from YouTube's own free oEmbed address instead.
// The key is SUPADATA_API_KEY, set only in Vercel's settings.
//
// The link has already been checked by read.js: it is a real youtube.com,
// youtu.be or instagram.com address. We never fetch the link ourselves here;
// we only ever call api.supadata.ai.

const API = "https://api.supadata.ai/v1";
const MAX_TEXT = 20000;     // longest text we keep, same as an article
const MIN_TEXT = 40;        // less than this is not worth saving
const POLL_EVERY = 1500;    // ms between checks on a long video
const POLL_LIMIT = 30;      // give up after about 45 seconds

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// One GET to Supadata. Returns { status, data }: data is read only when
// response.ok, and status is 0 when the request itself failed (no network,
// or no answer within 20 seconds).
// Supadata's free plan allows one request a second and answers 429 to a
// second one inside that second. So on a 429 we wait a little over a second
// and try once more before giving up.
async function ask(path, key) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(API + path, {
        headers: { "x-api-key": key },
        signal: AbortSignal.timeout(20000)
      });
      if (response.status === 429 && attempt === 1) { await wait(1200); continue; }
      if (!response.ok) return { status: response.status, data: null };
      let data = null;
      try { data = await response.json(); } catch (err) { /* no JSON body */ }
      return { status: response.status, data };
    } catch (err) {
      return { status: 0, data: null };
    }
  }
}

// The transcript as plain text, or "" when there is none (for example a photo
// post, or a video with captions switched off).
// seen.transcript remembers the service's status code (200, 401, 429...), so
// a failure can say why. A status code is not a secret.
async function getTranscript(url, key, seen) {
  const first = await ask("/transcript?text=true&mode=auto&url=" + encodeURIComponent(url), key);
  seen.transcript = first.status;
  if (first.status === 200 && first.data) return textOf(first.data.content);

  // A long video comes back as a job to check on.
  if (first.status === 202 && first.data && first.data.jobId) {
    for (let i = 0; i < POLL_LIMIT; i++) {
      await wait(POLL_EVERY);
      const job = await ask("/transcript/" + encodeURIComponent(first.data.jobId), key);
      if (!job.data) continue;
      if (job.data.status === "completed") return textOf(job.data.content);
      if (job.data.status === "failed") return "";
    }
  }
  return "";
}

// Supadata returns a string with text=true, but be safe if it sends chunks.
export function textOf(content) {
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) return content.map((c) => (c && c.text) || "").join(" ").trim();
  return "";
}

// Put the pieces together. Exported so it can be tested without the network.
export function buildSource(type, meta, transcript) {
  const m = meta || {};
  const caption = typeof m.description === "string" ? m.description.trim() : "";
  const who = m.author && (m.author.displayName || m.author.username);

  let title = typeof m.title === "string" ? m.title.trim() : "";
  if (!title && type === "instagram") title = who ? "Instagram post by " + who : "Instagram post";
  if (!title) title = who ? "YouTube video by " + who : "YouTube video";

  // For Instagram the caption is part of the advice, so it goes first.
  const parts = [];
  if (type === "instagram" && caption) parts.push(caption);
  if (transcript) parts.push(transcript);
  const text = parts.join("\n\n").slice(0, MAX_TEXT);

  if (text.length < MIN_TEXT) return null;
  return { type, title: title.slice(0, 200), text };
}

// YouTube's own public oEmbed address gives the real title of a video. The
// host is fixed (only the link is passed along, encoded), it has its own
// 8 second limit, and any failure just returns "".
async function oembedTitle(url) {
  try {
    const response = await fetch(
      "https://www.youtube.com/oembed?url=" + encodeURIComponent(url) + "&format=json",
      { signal: AbortSignal.timeout(8000) }
    );
    if (!response.ok) return "";
    const data = await response.json();
    return typeof data.title === "string" ? data.title.trim() : "";
  } catch (err) {
    return "";
  }
}

// Called by read.js. Returns { type, title, text }, or throws an Error whose
// .code is "NO_KEY" (not set up) or "NOTHING" (no transcript and no caption).
export async function readVideo(url, type) {
  const key = process.env.SUPADATA_API_KEY;
  if (!key) throw Object.assign(new Error("no key"), { code: "NO_KEY" });

  // One request to Supadata at a time: two at once broke its one-a-second
  // limit and the second came back 429. The transcript goes first.
  const seen = { transcript: 0, metadata: 0 };
  const transcript = await getTranscript(url, key, seen);

  // The title. For YouTube we ask YouTube itself (free, no Supadata request).
  // Instagram needs Supadata's metadata for the caption and the author.
  // The metadata is a nice-to-have: if it fails we still save the transcript
  // under a plain title.
  let info = null;
  if (type === "youtube") {
    const title = await oembedTitle(url);
    if (title) info = { title };
  } else {
    info = await ask("/metadata?url=" + encodeURIComponent(url), key)
      .then((r) => { seen.metadata = r.status; return r.status === 200 ? r.data : null; })
      .catch(() => null);
  }

  const source = buildSource(type, info, transcript);
  if (!source) {
    // Say why, as far as the status code tells us.
    let code = "NOTHING";                                     // no speech, or a private post
    if (seen.transcript === 0) code = "UNREACHABLE";          // the service did not answer
    if (seen.transcript === 401 || seen.transcript === 403) code = "KEY_REFUSED";
    if (seen.transcript === 402 || seen.transcript === 429) code = "LIMIT";
    throw Object.assign(new Error("nothing to read"), { code, seen });
  }
  return source;
}
