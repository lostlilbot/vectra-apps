import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createClient } from "@supabase/supabase-js";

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
    return (value.startsWith("2") || value.startsWith("3")) && !value.startsWith("2001:db8:");
  }
  return false;
}

async function validatePublicUrl(input: string): Promise<{ url: URL; address: string; family: number }> {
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
  const selected = addresses[0];
  return { url, address: selected.address, family: isIP(selected.address) };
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

async function requestPinned(url: URL, address: string, family: number): Promise<{ status: number; headers: import("node:http").IncomingHttpHeaders; body: Buffer }> {
  const transport = url.protocol === "https:" ? httpsRequest : httpRequest;
  return new Promise((resolve, reject) => {
    const options = {
      protocol: url.protocol, hostname: url.hostname, port: url.port || undefined,
      path: url.pathname + url.search, method: "GET",
      headers: { "User-Agent": "VectraApps-PageReader/1.0 (+https://vectra-apps.vercel.app)", "Accept": "text/html,application/xhtml+xml,text/plain;q=0.8" },
      timeout: 12_000,
      lookup: ((_hostname: string, _options: unknown, callback: (error: NodeJS.ErrnoException | null, address: string, family: number) => void) => callback(null, address, family)) as never
    };
    const request = transport(options, (response) => {
      const chunks: Buffer[] = []; let total = 0;
      response.on("data", (chunk: Buffer | string) => {
        const part = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk); total += part.length;
        if (total > MAX_BYTES) { request.destroy(new Error("The page is larger than the 2 MB reading limit.")); return; }
        chunks.push(part);
      });
      response.on("end", () => resolve({ status: response.statusCode || 0, headers: response.headers, body: Buffer.concat(chunks) }));
      response.on("error", reject);
    });
    request.on("timeout", () => request.destroy(new Error("The website took too long to respond.")));
    request.on("error", reject); request.end();
  });
}

export async function readPublicPage(start: URL): Promise<{ url: string; title: string; text: string }> {
  let current = start;
  for (let redirects = 0; redirects <= 4; redirects++) {
    const checked = await validatePublicUrl(current.toString()); current = checked.url;
    const response = await requestPinned(current, checked.address, checked.family);
    if ([301,302,303,307,308].includes(response.status)) {
      const location = response.headers.location;
      if (!location || redirects === 4) throw new Error("The page redirected too many times.");
      current = new URL(location, current); continue;
    }
    if (response.status < 200 || response.status >= 300) throw new Error("The website returned HTTP " + response.status + ".");
    const type = String(response.headers["content-type"] || "");
    if (!/(text\/html|application\/xhtml\+xml|text\/plain)/i.test(type)) throw new Error("This link does not return a readable HTML or text page.");
    const extracted = extractText(response.body.toString("utf8"));
    return { url: current.toString(), ...extracted };
  }
  throw new Error("Could not reach the requested page.");
}

export default async function handler(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  const reply = res as ServerResponse & { status: (code: number) => { json: (value: unknown) => void } };
  if (req.method !== "POST") return reply.status(405).json({ error: "Method not allowed." });
  try {
    const authorization = req.headers.authorization || "";
    const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
    if (!token || !supabaseUrl || !supabaseKey) return reply.status(401).json({ error: "Sign in to Vectra before reading a page." });
    const authClient = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !userData.user) return reply.status(401).json({ error: "Your Vectra session is invalid or expired. Please sign in again." });
    let body = req.body as { url?: unknown } | undefined;
    if (!body) {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    }
    if (typeof body?.url !== "string" || body.url.length > 2048) {
      return reply.status(400).json({ error: "A webpage URL is required (maximum 2,048 characters)." });
    }
    const start = (await validatePublicUrl(body.url)).url;
    const page = await readPublicPage(start);
    if (!page.text.trim()) return reply.status(422).json({ error: "The page did not contain readable text." });
    return reply.status(200).json(page);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Page reading failed.";
    const status = /valid webpage|only HTTP|credentials|private or local|publicly routable/i.test(message) ? 400 : 502;
    return reply.status(status).json({ error: message });
  }
}
