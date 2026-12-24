# EthOrg access implementation plan

Goal: implement the approved access UI with React, TypeScript and a Hono Worker.
Spec: docs/auth-workflow-handoff.md and REVIEW.md.

The user authorized implementation of the existing design. Preserve index.html as the review prototype; place the application in app/. No deployment in this task. D1 was subsequently approved; Cloudflare Email was selected with a stub for now. Implement D1 authentication and an explicit unavailable email adapter.

- [x] Set up Vite, React, Hono, Workers static assets, strict TypeScript and Vitest.
- [x] Write failing UI tests for signup eligibility, validation, recovery, login role routing, route guards, and service failures.
- [x] Implement src/App.tsx, src/api.ts, src/styles.css with one page per route, accessible forms and pending states.
- [x] Write failing Hono tests for health, unavailable authentication, and unknown API routes; implement src/worker.ts to fail closed until services are approved.
- [x] Run unit/component tests, type checking, production build and local Worker smoke checks. Document remaining integration requirements honestly.

Review focus: retain email on errors; block direct reset/dashboard routes; prevent duplicate requests; clear secret fields when navigating; never infer account roles in the browser.

Scope update: D1 migrations, durable sessions and recovery, minimum admin registration UI, local admin provisioning and emulator integration tests were added after user approval. No cloud deployment.

Final review: independent read-only reviewer found oversized bcrypt login input; regression test failed before the fix and passed after bounding input. Final suite 35/35, typecheck and production build passed. Actual local Worker smoke flow passed. Email delivery and remote deployment remain deferred as requested.
