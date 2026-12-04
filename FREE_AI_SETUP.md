# Alex — free inference setup

Vectra Apps uses **Google Gemini API free tier only** for model inference.

- Provider: Google AI Studio / Gemini Developer API
- Model: `gemini-2.5-flash-lite`
- Free-tier text input and output are listed as $0, subject to Google's quotas and availability.
- No Vercel AI Gateway, paid model, paid fallback, web-search grounding, or automatic provider switching is used.
- If the free quota is exhausted, Alex stops and reports the limit. It never retries through a paid provider.

## Required server setting

Set `GEMINI_FREE_API_KEY` as a Vercel environment variable for Preview and Production. Obtain the key in Google AI Studio using a project that remains on the **Free** plan with billing disabled. Do not add a payment method or enable billing. Keep the key server-side; never use a `VITE_` prefix.

Google may use content sent through its free tier to improve products. Do not submit confidential customer or commercial information unless that data-use condition is acceptable.

Official pricing: https://ai.google.dev/gemini-api/docs/pricing

Until the key is configured, Alex deliberately returns an activation message. The rest of Vectra and the public-page reader remain independent of model inference.
