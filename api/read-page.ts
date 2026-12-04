import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import type { IncomingMessage, ServerResponse } from "node:http";

const MAX_BYTES = 2_000_000;
const MAX_TEXT = 24_000;

function isPublicAddress(address: string): boolean {
  const value = address.toLowerCase().split("%")[0];
  if (isIP(value) === 4) {
    const p = value.split(".").map(Number);
    const [a,b] = p;
    return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) ||
      (a === 198 && (b === 18 || b === 19)));
  }
  if (isIP(value) === 6) {
    // Permit globally routable IPv6 only; reject loopback, link-local,
    // unique-local, unspecified, IPv4-mapped and documentation ranges.
    return value.startsWith("2") || value.startsWith("3");
  }
  return false;
}

async function validatePublicUrl(input: string): Promise<URL> {
  let url: URL;
  try { url = new URL(input); } catch { throw new Error("Enter a valid webpage URL."); }
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only HTTP and HTTPS URLs are supported.");
  if (url.username || url.password) throw new Error("URLs containing credentials are not accepted.");
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Private or local network addresses are not supported.");
  }
  const literal = isIP(host);
  const addresses = literal ? [{ address: host }] : await lookup(host, { all: true, verbatim: true });
  if (!addresses.length || addresses.some((entry) => !isPublicAddress(entry.address))) {
    throw new Error("This address is not a publicly routable website.");
  }
  url.hash = "";
  return url;
}

function decodeEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)));
}

function extractText(html: string): { title: string; text: string } {
  const title = decodeEntities((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "")
    .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()).slice(0, 240);
  const text = decodeEntities(html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|iframe|nav|footer|header)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/section|\/article)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ").trim()).slice(0, MAX_TEXT);
  return { title, text };
}

async function readPublicPage(start: URL): Promise<{ url: string; title: string; text: string }> {
  let current = start;
  for (let redirects = 0; redirects <= 4; redirects++) {
    current = await validatePublicUrl(current.toString());
    const response = await fetch(current, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(12_000),
      headers: { "User-Agent": "VectraApps-PageReader/1.0 (+https://vectra-apps.vercel.app)", "Accept": "text/html,application/xhtml+xml,text/plain;q=0.8" }
    });
    if ([301,302,303,307,308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location || redirects === 4) throw new Error("The page redirected too many times.");
      current = new URL(location, current);
      continue;
    }
    if (!response.ok) throw new Error("The website returned HTTP " + response.status + ".");
    const type = response.headers.get("content-type") || "";
    if (!/(text\/html|application\/xhtml\+xml|text\/plain)/i.test(type)) {
      throw new Error("This link does not return a readable HTML or text page.");
    }
    const reader = response.body?.getReader();
    if (!reader) throw new Error("The website returned an empty response.");
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BYTES) { await reader.cancel(); throw new Error("The page is larger than the 2 MB reading limit."); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    const html = new TextDecoder("utf-8").decode(bytes);
    const extracted = extractText(html);
    return { url: current.toString(), ...extracted };
  }
  throw new Error("Could not reach the requested page.");
}

export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  const reply = res as ServerResponse & { status: (code: number) => { json: (value: unknown) => void } };
  if (req.method !== "POST") return reply.status(405).json({ error: "Method not allowed." });
  try {
    let body = req.body as { url?: unknown } | undefined;
    if (!body) {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    }
    if (typeof body?.url !== "string" || body.url.length > 2048) {
      return reply.status(400).json({ error: "A webpage URL is required (maximum 2,048 characters)." });
    }
    const start = await validatePublicUrl(body.url);
    const page = await readPublicPage(start);
    if (!page.text.trim()) return reply.status(422).json({ error: "The page did not contain readable text." });
    return reply.status(200).json(page);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Page reading failed.";
    const status = /valid webpage|only HTTP|credentials|private or local|publicly routable/i.test(message) ? 400 : 502;
    return reply.status(status).json({ error: message });
  }
}
