# Vectra Browser Bridge — 0.2.0

A user-controlled Chrome Manifest V3 extension that pairs with a signed-in Vectra Apps account using a one-time code. It inspects the active page only after the user presses **Inspect current page**, then shares the page brief only after the user presses **Share with Vectra**.

## Install on desktop Chrome

1. Download or clone this repository.
2. Open `chrome://extensions`.
3. Enable Developer mode.
4. Choose **Load unpacked** and select this `browser-extension` folder.
5. In Vectra Apps, sign in and generate a Chrome pairing code.
6. Enter the one-time code in the extension and connect.
7. Inspect a page, review it, then explicitly choose whether to share it.

## Current scope and limits

- User-initiated, read-only page inspection and sharing to the user's Vectra workspace.
- Pairing codes are single-use and expire after five minutes.
- No remote navigation, clicking, form filling, submission, purchasing or publishing.
- No cookie, password or credential access.
- URL fragments are removed and query parameters with names suggesting tokens, authentication codes, keys, secrets, sessions, passwords, signatures or credentials are stripped before sharing.
- Uses the activeTab permission; no broad host permissions.
- Shared page snapshots are stored in the user's Vectra workspace. They are not yet automatically supplied to ChatGPT-hosted Alex or the MCP server.

## Security status

This is an integration prototype, not yet production-hardened. Rate limiting and abuse protection for pairing redemption, explicit per-site grants, end-to-end retrieval by Alex, revocation tests and a security review remain required before production approval. Never share sensitive pages unless you intend their visible content to be stored in your Vectra workspace.

## Android

This extension is for desktop Chrome. Chrome for Android does not support ordinary desktop Chrome extensions. Android browser integration needs a separate design and must not be represented as remote Chrome control.
