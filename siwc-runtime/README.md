# Vectra SIWC local companion (desktop prototype)

This is the first executable local-runtime milestone for Sign in with ChatGPT. It is intentionally a separate desktop process: the Vercel PWA, Supabase database, MCP endpoint, and browser storage never receive SIWC tokens.

## Requirements

- Node.js 22.12+
- Git
- A desktop OS with a working OS credential store
- macOS Keychain, Windows DPAPI (Electron safeStorage), or Linux GNOME Keyring / KWallet

Linux Electron's basic_text backend is rejected because it uses a hard-coded key. There is no plaintext fallback.

## Install

From the repository root:

```sh
node siwc-runtime/scripts/setup.mjs
```

The setup script checks out the OpenAI SIWC DevKit at pinned commit `0a36fefeb913055c8c7a1a29b63d82b96b2e841a`, installs its dependencies, builds the official `@siwc/local` SDK, and installs this companion.

Then:

```sh
npm start --prefix siwc-runtime
```

## What works in this milestone

- Official OpenAI `@siwc/local` SDK for registration, SIWC sign-in, callback handling, ID-token verification, account profiles, refresh, and Responses API streaming.
- Credential persistence in the local Electron app data directory, encrypted using Electron safeStorage.
- Refuses to start if OS-backed encryption is unavailable.
- Credentials stay in the Electron main process; renderer receives safe status and identity only.
- Explicit account disconnect and profile selection.
- Plan usage is gated on connected status and the `chatgpt.tokens.use.direct` scope.
- Requests use SDK streaming and `store: false`.

## Known limits — do not overstate

- This is a desktop companion prototype, not yet connected to the hosted Vectra PWA.
- Android is not supported by this companion. Android needs a native app / secure local runtime and verified system-browser callback flow; a website cannot replace that.
- Live OpenAI sign-in and a real eligible account test have not been performed in this repository's CI.
- The renderer is a local dashboard only. No loopback web bridge is exposed.
- Do not package or distribute until platform-specific builds, security review, tests, and end-to-end consent flows pass.

## Licence

Vectra Apps remains free and noncommercial. The upstream OpenAI DevKit is licensed under its Noncommercial License; this integration must not be used for Vectra Honduras or commercial advantage. See the upstream licence at https://github.com/openai/sign-in-with-chatgpt-devkit/blob/main/LICENSE.
