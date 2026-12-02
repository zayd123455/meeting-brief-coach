// Reads a link for the page. POST { url } -> { type, title, text }.
// Only signed-in people may call it. Articles are read here; YouTube and
// Instagram links are handed to _video.js.
//
// Error codes the page turns into its two different messages:
//   invalid_link : not a link we read (bad URL, private address, a PDF...)
//   read_failed  : a link we should be able to read, but the page failed
//                  (404, timeout, paywall, almost no text, a private post)
//   not_set_up   : a video link, but the video key is missing in Vercel

import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import { requireUser, unauthorized } from "./_auth.js";
import { readVideo } from "./_video.js";

const MAX_TEXT = 20000;    // longest text we keep from one page
const MAX_BYTES = 3 * 1024 * 1024;   // most we will download from one page
const MAX_HOPS = 3;                  // most redirects we will follow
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

// Is this IP address one we must never fetch? (private, loopback, link-local,
// carrier-grade NAT, multicast, unspecified; IPv4 and IPv6.) Anything we
// cannot understand counts as private, to be safe.
export function isPrivateAddress(ip) {
  const text = String(ip).toLowerCase().split("%")[0];

  if (text.includes(":")) {
    // IPv6. An IPv4 address wrapped inside ::ffff: is judged as that IPv4.
    const dotted = text.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (dotted) return isPrivateAddress(dotted[1]);
    const hex = text.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (hex) {
      const high = parseInt(hex[1], 16), low = parseInt(hex[2], 16);
      return isPrivateAddress([high >> 8, high & 255, low >> 8, low & 255].join("."));
    }
    // Spell out the eight 16-bit groups (:: stands for the missing zeros).
    const [head, tail] = text.split("::");
    const front = head ? head.split(":") : [];
    const back = tail ? tail.split(":") : [];
    const g = text.includes("::")
      ? [...front, ...Array(8 - front.length - back.length).fill("0"), ...back]
      : front;
    const n = g.map((x) => parseInt(x, 16));
    if (n.length !== 8 || n.some(Number.isNaN)) return true;
    if (n[0] === 0) return true;                       // ::/8  unspecified, loopback, old mapped forms
    if ((n[0] & 0xfe00) === 0xfc00) return true;       // fc00::/7  private
    if ((n[0] & 0xffc0) === 0xfe80) return true;       // fe80::/10 link-local
    if ((n[0] & 0xff00) === 0xff00) return true;       // ff00::/8  multicast
    if (n[0] === 0x64 && n[1] === 0xff9b) return true; // 64:ff9b::/96 and 64:ff9b:1::/48 NAT64 (carry IPv4)
    if (n[0] === 0x2002) return true;                  // 2002::/16 6to4 (carries IPv4)
    if (n[0] === 0x2001 && n[1] === 0) return true;    // 2001::/32 Teredo (carries IPv4)
    if (n[0] === 0x2001 && n[1] === 0xdb8) return true;// 2001:db8::/32 documentation
    if (n[0] === 0x100 && n[1] === 0 && n[2] === 0 && n[3] === 0) return true; // 100::/64 discard
    return false;
  }

  const parts = text.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  return a === 0 || a === 10 || a === 127                    // unspecified, private, loopback
    || (a === 169 && b === 254)                              // link-local
    || (a === 172 && b >= 16 && b <= 31)                     // private
    || (a === 192 && b === 168)                              // private
    || (a === 100 && b >= 64 && b <= 127)                    // carrier-grade NAT
    || a >= 224;                                             // multicast and reserved
}

// A DNS lookup that refuses private addresses. We hand this to http(s).request
// as its `lookup` option, so the check runs on the connection itself: the
// socket can only connect to an address that passed isPrivateAddress.
export function safeLookup(hostname, options, callback) {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err);
    if (addresses.length === 0 || addresses.some((a) => isPrivateAddress(a.address))) {
      const refused = new Error("private address");
      refused.code = "PRIVATE_ADDRESS";
      return callback(refused);
    }
    if (options && options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
}

// Fetch ONE page without following redirects. Resolves to { status, headers,
// body }. The body is only read for a 2xx HTML page, and downloading stops at
// MAX_BYTES. Rejects on a timeout, a network error, a private address
// (code PRIVATE_ADDRESS) or a page that says it is over 3 MB (code TOO_BIG).
export function getPage(url) {
  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;
    const request = client.request(url, {
      method: "GET",
      lookup: safeLookup,
      headers: { "User-Agent": BROWSER_AGENT, "Accept": "text/html,application/xhtml+xml" },
      signal: AbortSignal.timeout(10000)       // 10 seconds in all
    }, (res) => {
      const status = res.statusCode;
      const headers = res.headers;
      const isHtml = /text\/html|application\/xhtml/i.test(headers["content-type"] || "");
      if (status < 200 || status > 299 || !isHtml) {
        res.destroy();                          // we do not need the body
        return resolve({ status, headers, body: "" });
      }
      if (Number(headers["content-length"]) > MAX_BYTES) {
        res.destroy();
        const big = new Error("too big");
        big.code = "TOO_BIG";
        return reject(big);
      }
      const chunks = [];
      let bytes = 0;
      res.on("data", (chunk) => {
        chunks.push(chunk);
        bytes += chunk.length;
        if (bytes >= MAX_BYTES) {               // enough: stop downloading
          res.destroy();
          resolve({ status, headers, body: Buffer.concat(chunks).toString("utf8") });
        }
      });
      res.on("end", () => resolve({ status, headers, body: Buffer.concat(chunks).toString("utf8") }));
      res.on("error", reject);                  // after destroy() the promise is already resolved
    });
    request.on("error", reject);
    request.end();
  });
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
    // A YouTube video or an Instagram post: _video.js gets its words.
    if (checked.type !== "article") {
      try {
        return Response.json(await readVideo(checked.url.href, checked.type));
      } catch (err) {
        if (err && err.code === "NO_KEY") return Response.json({ error: "not_set_up" }, { status: 503 });
        if (err && err.code === "KEY_REFUSED") return Response.json({ error: "key_refused", seen: err.seen }, { status: 502 });
        if (err && err.code === "LIMIT") return Response.json({ error: "limit", seen: err.seen }, { status: 502 });
        if (err && err.code === "NOTHING") return Response.json({ error: "no_words", seen: err.seen }, { status: 502 });
        return Response.json({ error: "read_failed" }, { status: 502 });
      }
    }

    try {
      // Follow redirects ourselves, so every hop gets the same checks: the
      // link text here, and the address check inside getPage.
      let current = checked.url;
      let page;
      for (let hop = 0; ; hop++) {
        page = await getPage(current);
        if (page.status < 300 || page.status > 399) break;          // not a redirect

        const where = page.headers.location;
        if (!where || hop >= MAX_HOPS) return Response.json({ error: "read_failed" }, { status: 502 });
        current = new URL(where, current);          // Location may be a relative path
        if (!checkUrl(current.href).ok) return Response.json({ error: "invalid_link" }, { status: 400 });
      }
      if (page.status < 200 || page.status > 299) return Response.json({ error: "read_failed" }, { status: 502 });

      const kind = (page.headers["content-type"] || "").toLowerCase();
      if (!kind.includes("text/html") && !kind.includes("application/xhtml")) {
        return Response.json({ error: "invalid_link" }, { status: 400 });   // a PDF, an image...
      }

      const html = page.body;
      const text = extractText(html);
      if (text.length < MIN_TEXT) {
        return Response.json({ error: "read_failed" }, { status: 502 });
      }
      const title = extractTitle(html) || current.hostname;
      return Response.json({ type: "article", title, text });
    } catch (err) {
      // A link that points at a private address is not one we read.
      if (err && err.code === "PRIVATE_ADDRESS") return Response.json({ error: "invalid_link" }, { status: 400 });
      return Response.json({ error: "read_failed" }, { status: 502 });
    }
  }
};
