import type { IncomingMessage, ServerResponse } from "node:http";

export default function handler(_req: IncomingMessage, res: ServerResponse) {
  res.writeHead(200, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "public, max-age=300"
  });
  res.end(JSON.stringify({
    resource: "https://vectra-apps.vercel.app/api/mcp",
    authorization_servers: ["https://xsastfkohggssiuxixgf.supabase.co/auth/v1"],
    scopes_supported: ["openid", "email", "profile", "offline_access"],
    bearer_methods_supported: ["header"],
    resource_documentation: "https://vectra-apps.vercel.app"
  }));
}
