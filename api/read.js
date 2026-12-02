// Reads a link for the page. POST { url } -> { type, title, text }.
// Only signed-in people may call it. v1 reads articles; YouTube and
// Instagram answer 501 "not_ready" until they are built.
//
// Error codes the page turns into its two different messages:
//   invalid_link : not a link we read (bad URL, private address, a PDF...)
//   read_failed  : a link we should be able to read, but the page failed
//                  (404, timeout, paywall, almost no text)

import { lookup } from "node:dns/promises";
import { requireUser, unauthorized } from "./_auth.js";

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
    if (text.startsWith("::")) return true;            // :: and ::1 and the like
    const first = parseInt(text.split(":")[0], 16);
    if (Number.isNaN(first)) return true;
    if ((first & 0xfe00) === 0xfc00) return true;      // fc00::/7  private
    if ((first & 0xffc0) === 0xfe80) return true;      // fe80::/10 link-local
    if ((first & 0xff00) === 0xff00) return true;      // ff00::/8  multicast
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

// Full check before we fetch a URL: the link itself, then every address its
// host name points to. Returns "ok", "invalid" (not a link we read) or
// "failed" (the host name did not resolve).
// Still NOT covered: the DNS answer could change between this check and the
// request (DNS rebinding); fixing that would need pinning the checked address.
async function checkTarget(url) {
  if (!checkUrl(url.href).ok) return "invalid";
  try {
    const addresses = await lookup(url.hostname, { all: true });
    if (addresses.length === 0) return "failed";
    if (addresses.some((a) => isPrivateAddress(a.address))) return "invalid";
    return "ok";
  } catch (err) {
    return "failed";
  }
}

// Read a response body, but stop at MAX_BYTES so a huge page cannot use up
// the function's memory. Returns the text, or null if the body is too big.
async function readLimited(response) {
  const declared = Number(response.headers.get("content-length"));
  if (declared > MAX_BYTES) return null;
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    text += decoder.decode(value, { stream: true });
    if (bytes >= MAX_BYTES) {
      await reader.cancel();     // enough: stop downloading
      break;
    }
  }
  return text;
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
      // Follow redirects ourselves, so every hop gets the full check.
      let current = checked.url;
      let response;
      for (let hop = 0; ; hop++) {
        const verdict = await checkTarget(current);
        if (verdict === "invalid") return Response.json({ error: "invalid_link" }, { status: 400 });
        if (verdict === "failed") return Response.json({ error: "read_failed" }, { status: 502 });

        response = await fetch(current, {
          redirect: "manual",
          headers: { "User-Agent": BROWSER_AGENT, "Accept": "text/html,application/xhtml+xml" },
          signal: AbortSignal.timeout(10000)
        });
        if (response.status < 300 || response.status > 399) break;   // not a redirect

        const where = response.headers.get("location");
        if (!where || hop >= MAX_HOPS) return Response.json({ error: "read_failed" }, { status: 502 });
        try {
          current = new URL(where, current);       // Location may be a relative path
        } catch (err) {
          return Response.json({ error: "read_failed" }, { status: 502 });
        }
      }
      if (!response.ok) return Response.json({ error: "read_failed" }, { status: 502 });

      const kind = (response.headers.get("content-type") || "").toLowerCase();
      if (!kind.includes("text/html") && !kind.includes("application/xhtml")) {
        return Response.json({ error: "invalid_link" }, { status: 400 });   // a PDF, an image...
      }

      const html = await readLimited(response);
      if (html === null) return Response.json({ error: "read_failed" }, { status: 502 });
      const text = extractText(html);
      if (text.length < MIN_TEXT) {
        return Response.json({ error: "read_failed" }, { status: 502 });
      }
      const title = extractTitle(html) || current.hostname;
      return Response.json({ type: "article", title, text });
    } catch (err) {
      return Response.json({ error: "read_failed" }, { status: 502 });
    }
  }
};
