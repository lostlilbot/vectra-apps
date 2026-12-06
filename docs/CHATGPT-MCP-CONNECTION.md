# ChatGPT-native Vectra MCP connection

## Endpoint

- Canonical remote MCP endpoint: `https://vectra-apps.vercel.app/api/mcp`
- Transport: MCP Streamable HTTP
- Authentication: none for the public tools listed below
- No ChatGPT credentials, cookies, session tokens or API keys are collected or proxied.

## Tools exposed

1. `vectra_connection_status` — reports service and capability availability.
2. `vectra_capability_catalog` — returns the bilingual specialist catalogue and each capability's actual implementation state.
3. `vectra_plan_work` — creates a structured plan; explicitly planning-only.
4. `vectra_operating_principles` — returns privacy, evidence, cost and approval rules.

The MCP App resource `ui://vectra/workspace.html` provides a structured plan display.

## Connect from ChatGPT

Use ChatGPT on the web, not the Android app:

1. Open ChatGPT Settings and the Apps / Plugins area available to your account.
2. Choose **Add custom MCP server** (the label may vary by current UI).
3. Name it **Vectra Apps**.
4. Enter the endpoint above.
5. Select **No authentication**. The public tools do not require an account token.
6. Review the server permissions and confirm creation.
7. Install/enable the app, then ask ChatGPT: **“Use Vectra to check its connection status and show me its capability catalogue.”**
8. For a second test, ask it to plan a Vectra Honduras buyer-opportunity research workflow in English or Spanish.

Custom MCP availability is controlled by ChatGPT plan and workspace policy. OpenAI's current help documentation states that full custom MCP support is available on ChatGPT Business and Enterprise/Edu, while Pro can connect with read/fetch permissions. If this account does not show the custom MCP option, the account cannot complete the final connection step; the server remains deployed and ready for an eligible ChatGPT workspace.

## Security boundary

The current public connection deliberately exposes no private workspace records and no external write actions. The former browser-page tools required an OAuth flow that was not actually implemented; they have been removed from the public tool list rather than presenting a false OAuth claim. Private tools must not be restored until a real OAuth authorization server, refresh-token support, audience/resource validation and cross-account tests are implemented.

## Current limitation

A successful deployment or endpoint GET is not proof that ChatGPT has connected. The final acceptance test is a real ChatGPT tool discovery and tool-call round trip using the connected app. The planning tool does not perform external research or execute actions. Alex's full execution workflows remain separate implementation gates.
