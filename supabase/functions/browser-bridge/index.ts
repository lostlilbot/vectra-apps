import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const url = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-vectra-bridge",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: cors });
async function hash(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes)).map(x => x.toString(16).padStart(2, "0")).join("");
}
function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes).map(x => x.toString(16).padStart(2, "0")).join("");
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });
  try {
    const body = await req.json();
    if (body.action === "redeem") {
      const retentionCutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const { error: retentionError } = await admin.from("browser_pairing_attempts").delete().lt("attempted_at", retentionCutoff);
      if (retentionError) return json(503, { error: "Pairing protection is temporarily unavailable." });
      // Prefer Cloudflare's edge-populated client IP header. X-Forwarded-For may
      // contain client-supplied values ahead of proxy-appended addresses.
      const forwarded = req.headers.get("cf-connecting-ip")?.trim()
        || req.headers.get("x-real-ip")?.trim()
        || req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
      if (!forwarded) return json(429, { error: "Pairing temporarily unavailable. Please try again shortly." });
      const ipHash = await hash(forwarded);
      const { error: attemptError } = await admin.from("browser_pairing_attempts").insert({ ip_hash: ipHash });
      if (attemptError) return json(503, { error: "Pairing protection is temporarily unavailable." });
      const cutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();
      const { count, error: countError } = await admin.from("browser_pairing_attempts")
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", ipHash).gte("attempted_at", cutoff);
      if (countError) return json(503, { error: "Pairing protection is temporarily unavailable." });
      if ((count || 0) > 10) return json(429, { error: "Too many pairing attempts. Wait 15 minutes and try again." });
      const code = String(body.code || "").replace(/[^0-9]/g, "");
      if (!/^\d{8}$/.test(code)) return json(400, { error: "Enter the 8-digit Vectra pairing code." });
      const codeHash = await hash(code);
      const { data: pairing, error } = await admin.from("browser_pairing_codes").select("id,user_id,expires_at,used_at").eq("code_hash", codeHash).maybeSingle();
      if (error || !pairing || pairing.used_at || new Date(pairing.expires_at).getTime() < Date.now()) return json(401, { error: "Pairing code is invalid, expired or already used." });
      const { data: claimed, error: claimError } = await admin.from("browser_pairing_codes").update({ used_at: new Date().toISOString() }).eq("id", pairing.id).is("used_at", null).select("id").maybeSingle();
      if (claimError || !claimed) return json(409, { error: "Pairing code has already been used." });
      const token = randomToken();
      const { data: bridge, error: insertError } = await admin.from("browser_bridge_tokens").insert({ user_id: pairing.user_id, token_hash: await hash(token), label: "Chrome Browser Bridge" }).select("id").single();
      if (insertError || !bridge) return json(500, { error: "Could not create browser connection." });
      return json(200, { token, bridge_id: bridge.id, message: "Chrome is connected to your Vectra account." });
    }
    if (body.action === "capture") {
      const bearer = req.headers.get("x-vectra-bridge") || "";
      if (!/^[a-f0-9]{64}$/.test(bearer)) return json(401, { error: "Connect Chrome to Vectra first." });
      const { data: bridge, error } = await admin.from("browser_bridge_tokens").select("id,user_id").eq("token_hash", await hash(bearer)).is("revoked_at", null).maybeSingle();
      if (error || !bridge) return json(401, { error: "Browser connection is invalid or revoked." });
      const page = body.page || {};
      let parsed: URL;
      try { parsed = new URL(String(page.url || "")); } catch { return json(400, { error: "A valid page URL is required." }); }
      if (!["http:", "https:"].includes(parsed.protocol)) return json(400, { error: "Only HTTP and HTTPS pages can be saved." });
      const text = String(page.text || "").slice(0, 12000);
      const { data, error: saveError } = await admin.from("browser_page_snapshots").insert({
        user_id: bridge.user_id, bridge_id: bridge.id,
        title: String(page.title || "").slice(0, 500), url: parsed.toString(),
        description: String(page.description || "").slice(0, 2000),
        page_text: text, selected_text: String(page.selection || "").slice(0, 5000),
        captured_at: new Date().toISOString()
      }).select("id,title,url,captured_at").single();
      if (saveError || !data) return json(500, { error: "Could not save the page brief." });
      await admin.from("browser_bridge_tokens").update({ last_seen_at: new Date().toISOString() }).eq("id", bridge.id);
      return json(200, { saved: true, page: data });
    }
    return json(400, { error: "Unknown action." });
  } catch (_e) {
    return json(500, { error: "Unexpected browser bridge error." });
  }
});
