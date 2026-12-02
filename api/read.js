// Reads a link for the page. POST { url } -> { type, title, text }.
// Only signed-in people may call it. v1 reads articles; YouTube and
// Instagram answer 501 "not_ready" until they are built.
//
// Error codes the page turns into its two different messages:
//   invalid_link : not a link we read (bad URL, private address, a PDF...)
//   read_failed  : a link we should be able to read, but the page failed
//                  (404, timeout, paywall, almost no text)

import { requireUser, unauthorized } from "./_auth.js";

const MAX_TEXT = 20000;    // longest text we keep from one page
const MIN_TEXT = 200;      // shorter than this means we did not really read it
const BROWSER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

// Is this a link we are willing to fetch? Returns { ok, url, type }.
// Refuses anything that is not http(s), localhost, bare IP addresses and
// private names, so the function cannot be pointed at our own network.
export function checkUrl(input) {
  let url;
  try {
    url = new URL(String(input).trim());
  } catch (err) {
    return { ok: false };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return { ok: false };

  const host = url.hostname.toLowerCase().replace(/\.$/, "");   // "localhost." counts as localhost
  const isIp = /^\d+(\.\d+){0,3}$/.test(host) || host.includes(":") || /^0x/.test(host);
  const isPrivateName = host === "localhost" || host.endsWith(".localhost")
    || host.endsWith(".local") || host.endsWith(".internal") || !host.includes(".");
  if (isIp || isPrivateName) return { ok: false };

  return { ok: true, url, type: detectType(host) };
}

// youtube, instagram or article, from the host name.
export function detectType(host) {
  const is = (domain) => host === domain || host.endsWith("." + domain);
  if (is("youtube.com") || is("youtu.be")) return "youtube";
  if (is("instagram.com")) return "instagram";
  return "article";
}

// Turn the common HTML entities back into characters.
export function decodeEntities(text) {
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
    rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“",
    ndash: "–", mdash: "—", hellip: "…" };
  return text
    .replace(/&#x([0-9a-f]+);/gi, (m, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (m, num) => String.fromCodePoint(parseInt(num, 10)))
    .replace(/&([a-z]+);/gi, (m, name) => (name.toLowerCase() in named ? named[name.toLowerCase()] : m));
}

// The page title from <title>, or "" if there is none.
export function extractTitle(html) {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match) return "";
  return decodeEntities(match[1]).replace(/\s+/g, " ").trim().slice(0, 200);
}

// Strip tags from a piece of HTML and tidy the whitespace.
function tagsToText(html) {
  const withBreaks = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr|section|blockquote|ul|ol|table)>/gi, "\n");
  const noTags = withBreaks.replace(/<[^>]*>/g, " ");
  return decodeEntities(noTags)
    .replace(/[ \t\f\v ]+/g, " ")      // runs of spaces become one
    .replace(/ ?\n ?/g, "\n")               // no spaces around line breaks
    .replace(/\n{3,}/g, "\n\n")             // at most one blank line
    .trim();
}

// Readable text from a whole HTML page.
export function extractText(html) {
  // 1. Drop what is never article text.
  let page = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|template|nav|header|footer|aside|form)\b[^>]*>[\s\S]*?<\/\1>/gi, " ");

  // 2. Prefer the <article> or <main> part if the page has one.
  const region = page.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)
    || page.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  if (region) {
    const text = tagsToText(region[1]);
    if (text.length >= MIN_TEXT) return text.slice(0, MAX_TEXT);
  }

  // 3. Otherwise use the whole body.
  const body = page.match(/<body\b[^>]*>([\s\S]*)/i);
  return tagsToText(body ? body[1] : page).slice(0, MAX_TEXT);
}

export default {
  async fetch(request) {
    if (request.method !== "POST") {
      return Response.json({ error: "post_only" }, { status: 405 });
    }
    const user = await requireUser(request);
    if (!user) return unauthorized();

    let input;
    try {
      input = (await request.json()).url;
    } catch (err) {
      return Response.json({ error: "invalid_link" }, { status: 400 });
    }

    const checked = checkUrl(input);
    if (!checked.ok) return Response.json({ error: "invalid_link" }, { status: 400 });
    if (checked.type !== "article") {
      return Response.json({ error: "not_ready" }, { status: 501 });
    }

    try {
      const response = await fetch(checked.url, {
        headers: { "User-Agent": BROWSER_AGENT, "Accept": "text/html,application/xhtml+xml" },
        signal: AbortSignal.timeout(10000)
      });
      // After redirects, make sure we did not land somewhere private.
      if (!checkUrl(response.url).ok) {
        return Response.json({ error: "invalid_link" }, { status: 400 });
      }
      if (!response.ok) return Response.json({ error: "read_failed" }, { status: 502 });

      const kind = (response.headers.get("content-type") || "").toLowerCase();
      if (!kind.includes("text/html") && !kind.includes("application/xhtml")) {
        return Response.json({ error: "invalid_link" }, { status: 400 });   // a PDF, an image...
      }

      const html = (await response.text()).slice(0, 3000000);
      const text = extractText(html);
      if (text.length < MIN_TEXT) {
        return Response.json({ error: "read_failed" }, { status: 502 });
      }
      const title = extractTitle(html) || checked.url.hostname;
      return Response.json({ type: "article", title, text });
    } catch (err) {
      return Response.json({ error: "read_failed" }, { status: 502 });
    }
  }
};
