# Vectra Browser Bridge — 0.1.0

A minimal Chrome Manifest V3 extension prototype. It requests access only after the user presses **Inspect current page** (via `activeTab`), extracts a limited page brief locally, and copies it only after the user presses **Copy page brief**.

## Install on desktop Chrome

1. Download/clone this repository.
2. Open `chrome://extensions`.
3. Enable Developer mode.
4. Choose **Load unpacked** and select this `browser-extension` folder.
5. Open an ordinary website, click the Vectra Browser Bridge icon, then press **Inspect current page**.
6. Press **Copy page brief** only if you want to share it; paste it into Alex.

## Current scope

- User-initiated, read-only page inspection.
- No automatic uploads, remote control, form filling, clicking, submitting, credential access or cookie access.
- No broad host permissions.
- Does not yet establish a live authenticated connection to the Vectra MCP server.

## Next integration gate

Implement a signed, short-lived, per-user bridge session between the extension and Vectra. Bind every request to the authenticated Vectra user and explicit per-site grants. Never use extension storage as a substitute for server-side authorisation. Only after that gate passes should guided click/fill operations be added. Consequential actions must pause for explicit user approval.

## Android

Desktop Chrome extensions do not run in Chrome for Android. This prototype is desktop Chrome only. Android support needs a separate design and must not be represented as remote Chrome control.
