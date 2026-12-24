# ethorg.com deployment plan

User explicitly authorized publishing the application to ethorg.com/ as its landing entry. Root serves the existing access application and navigates to login. No new marketing landing page was designed or requested.

- [x] Verify authenticated Cloudflare account and current ethorg.com DNS; existing apex A records point at parking hosts, with MX/TXT records present.
- [x] Confirm Workers Paid already active; no subscription upgrade.
- [x] Create separate production D1/KV resources and apply the initial schema without importing local test accounts.
- [x] Generate a fresh production JWT secret in ignored owner-private storage.
- [x] Configure ethorg.com/* Worker route, workers.dev disabled, native sender, CPU budget and hourly expiry cleanup. Preserve DNS/mail records.
- [x] Run tests, typecheck and deploy dry run. All 54 tests passed.
- [x] User selected all verified ethosailsolutions.org mailboxes. Implemented isolated, email-bound administrator enrollment; no account before proof of mailbox ownership.
- [x] Deploy authorized Worker; HTTP-to-HTTPS confirmed. Automated HTTPS root/API smoke checks remain challenged by the pre-existing Under Attack setting.
- [x] Record production version, routing, resource identifiers and verification limits; sync documentation to Agentic.

Production D1: ethorg-access-production / 795e0d34-4b34-4903-88a9-2f39ccc3bc1d.
Production session KV: ethorg-access-production-sessions / c10b15beaf544d39870d341adeedc255.
Email sender: welcome@crm.ethorg.com. JWT lifetime: 45 minutes, no refresh.

Admin enrollment security tests and independent review passed. Added hourly maintenance with a regression test preserving active reset grants. Existing Under Attack mode is retained; HTTP redirects to HTTPS, while automated HTTPS checks are challenged. Client same-origin cookie support was fixed and regression-tested for Cloudflare clearance.

Final publication: 2026-12-11; Worker ethorg-access; version cdc7de32-a1c6-4d14-af26-5fb9e93cc081; route ethorg.com/*; hourly cron. All 58 tests, strict TypeScript and production build passed. Cloudflare deployment/triggers succeeded. HTTP-to-HTTPS redirect verified. Existing Under Attack mode blocked automated live page/API verification; this limitation is retained explicitly.
