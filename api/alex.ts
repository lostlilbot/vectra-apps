import type { IncomingMessage, ServerResponse } from "node:http";

/**
 * Deliberately disabled.
 *
 * Vectra's approved product architecture uses ChatGPT and its available tools
 * exclusively. A standalone Vercel function cannot invoke ChatGPT's internal
 * model or inherit a user's ChatGPT session/quota. Do not replace this with an
 * external model/API provider unless the product owner explicitly revises the
 * masterplan.
 */
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method !== "POST") {
    res.writeHead(405, { Allow: "POST" });
    res.end(JSON.stringify({ error: "Method not allowed." }));
    return;
  }

  res.writeHead(501);
  res.end(JSON.stringify({
    error: "Alex's intelligence is provided through ChatGPT and its available tools. This standalone app endpoint cannot call ChatGPT's internal model or tools. No external AI provider is configured or permitted by the current Vectra masterplan."
  }));
}
