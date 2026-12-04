# Sign in with ChatGPT — Vectra Apps integration

**Status: architecture gate completed; local-runtime implementation is the next engineering milestone.**

## Decision

Vectra Apps is currently a Vercel-hosted React PWA. It must not exchange, persist, or proxy Sign in with ChatGPT (SIWC) credentials through Vercel Functions, Supabase, the MCP server, or browser local storage.

OpenAI's open-source SIWC route is designed for an app running in a user's own local runtime. The supported `@siwc/local` SDK depends on Node.js APIs, local filesystem storage, and an OS-backed credential-encryption provider. The SDK's storage implementation also uses private filesystem permissions and interprocess locking. The reference implementation keeps the SDK in Electron's main process and never exposes credentials to the renderer.

Therefore, adding an OAuth button to the existing PWA and storing tokens in IndexedDB/localStorage would be an unsafe and unsupported shortcut. It is deliberately not being shipped.

## Target architecture

1. **Vectra PWA (Vercel):** presentation, workspace, task state, and non-secret local-runtime status. It never receives access or refresh tokens.
2. **Vectra Local Runtime (user-controlled device):** Node.js 22+ companion process / desktop shell. It owns the SIWC SDK instance, callback listener, host ID, profile store, refresh flow, and Responses API calls.
3. **Credential storage:** OS-protected encryption only. Refuse startup when a secure OS credential backend is unavailable; never fall back to plaintext or a hard-coded encryption key.
4. **Local bridge:** loopback-only interface bound to 127.0.0.1. Pair the PWA with the local runtime using a short-lived, one-time pairing secret. Validate origin, pairing state, and request shape. Never expose tokens through bridge responses, logs, telemetry, browser storage, Supabase, or MCP.
5. **Inference:** user-initiated requests from the local runtime use the selected profile only when the session confirms the `chatgpt.tokens.use.direct` sharing scope. Send `store: false`; stream and process through `response.completed`. No general-purpose API proxy and no cross-user use.
6. **Consent:** SIWC is optional. Explain identity sign-in and ChatGPT-plan usage as distinct permissions. A user who declines plan usage can still use Vectra's non-SIWC features.
7. **Lifecycle:** support multiple profiles, account switching, reconnect, explicit disconnect/revoke, cancellation, token rotation recovery, and visible usage management link.

## OpenAI flow requirements

- First registration uses `client_id=dynamic_agent_client`; save the issued client ID returned by registration and reuse it for that account.
- Generate and persist one `ext_agent_host_id` per local host.
- Start a loopback callback on `127.0.0.1`; use the exact callback URI for authorization and token exchange. Do not substitute `localhost`.
- Fresh state, OIDC nonce, and PKCE S256 verifier for every authorization attempt.
- Identity scopes: `openid profile email`.
- Optional plan-usage scopes: `offline_access resource.invoke chatgpt.tokens.use.direct`.
- Resource: `https://api.openai.com/v1`.
- Validate state and verify ID-token signature, issuer, audience, and nonce before saving a profile.
- Use only the official `@siwc/local` SDK and supported flow; never scrape ChatGPT pages, cookies, or browser sessions.

## Eligibility and product constraints

- Open-source ChatGPT plan usage documentation currently identifies **ChatGPT Plus and Pro** as eligible. Do not promise Go eligibility.
- Identity-only SIWC for commercial partner apps is a separate limited programme; it is not the integration route selected here.
- SIWC must remain optional and free inside Vectra Apps. Do not introduce subscriptions, ads, paid tiers, paid AI replacements, or chargeable actions.
- The OpenAI SIWC DevKit is distributed under a noncommercial licence. This route is aligned with Vectra Apps' free, noncommercial purpose; it must not be repurposed for Vectra Honduras or another commercial advantage.

## Implementation sequence

1. Add a local runtime package using the official DevKit as a local workspace dependency; pin and document the upstream revision and licence.
2. Implement secure OS credential encryption and host/profile storage. Fail closed if encryption is unavailable.
3. Add loopback SIWC authorization, callback validation, token exchange, identity verification, profile selection, refresh, disconnect, and revocation.
4. Add a narrow authenticated local bridge. The browser receives only safe session metadata and completed response text, never credentials.
5. Add PWA connection UI, account state, explicit per-request consent, cancellation, and clear Plus/Pro eligibility messaging.
6. Build a distributable Android-compatible local companion strategy before claiming Android SIWC support. The existing PWA alone is not that runtime; Android system-browser OAuth requires a native app-link/callback implementation or an approved local companion.
7. Add automated tests for state/nonce/PKCE, account mismatch, missing scopes, token rotation, secure-storage refusal, origin/pairing validation, cancellation, disconnect, and cross-profile isolation.

## Acceptance criteria

- No SIWC token or client credential exists in Vercel, Supabase, MCP, or browser storage.
- No plaintext credential fallback.
- No request can use another profile's credentials.
- A denied or missing sharing scope disables plan-backed inference without blocking unrelated app functionality.
- Disconnect/revoke prevents future inference and removes local credentials.
- Responses are not stored by the OpenAI request (`store: false`).
- The app never describes SIWC as access to ChatGPT conversations, memories, files, connectors, or billing.

## Primary references

- OpenAI open-source integration cookbook: https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt
- Open-source registration and sign-in: https://developers.openai.com/siwc/token-sharing-open-source/sign-in
- Open-source plan-usage overview: https://developers.openai.com/siwc/token-sharing-open-source
- Android/iOS system-browser requirements: https://developers.openai.com/siwc/native-mobile
- Official DevKit: https://github.com/openai/sign-in-with-chatgpt-devkit
- SIWC Terms (effective 4 November 2026): https://openai.com/policies/sign-in-with-chatgpt-terms/
