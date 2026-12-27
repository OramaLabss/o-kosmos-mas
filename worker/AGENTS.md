---
description: Rules for Cloudflare Worker and Pages Function backend files (worker/** and functions/api/**).
---

# Worker & API Rules (`worker/`, `functions/api/`)

- **Defensive boundary validation:** Reject non-object JSON bodies (`null`, arrays, primitives), oversized payloads, missing/invalid HTTP methods, and forged `Origin` headers. Never trust client-supplied types.
- **SSRF & outbound safety:** All outbound webhook/API URLs MUST validate as `https:` with no embedded credentials and no private/loopback IPs (`127.*`, `10.*`, `169.254.*`, `192.168.*`, `172.16-31.*`, `::1`, `localhost`). Local `http://127.0.0.1:*` URLs may ONLY be permitted when `env.ALLOW_LOCAL_TEST_URLS === 'true'` (never set in production).
- **Supabase secret keys:** New `sb_secret_...` keys are NOT JWTs and MUST ONLY be sent via the `apikey` header (never `Authorization: Bearer`). Legacy `eyJ...` `service_role` keys send both.
- **Non-blocking & bounded outbound I/O:** Always wrap outbound calls with `AbortSignal.timeout(...)` and dispatch fire-and-forget tasks via `ctx.waitUntil(...)`.
- **PII scrubbing:** Recursively redact sensitive keys (`email`, `password`, `token`, `pin`, `childname`, etc.) and embedded email addresses via `scrubPiiValue` before logging or alerting.
- **App version tracing:** Always read `body.appVersion || request.headers.get('x-app-version')` and include `appVersion` in structured observability logs.
- **Testing:** Every file under `worker/` and `functions/api/` MUST have a colocated `*.unit.test.ts` achieving ≥ 90% coverage (≥ 95% recommended) with ≤ 10 mocks.
