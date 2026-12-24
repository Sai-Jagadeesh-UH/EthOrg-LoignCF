# EthOrg access application

TypeScript React frontend and Hono API targeting Cloudflare Workers, built from [the authentication handoff](docs/auth-workflow-handoff.md). The original [index.html](index.html) remains the review prototype. The actual application is in `app/`. Production is published at https://ethorg.com/.

## Local setup

Use Node.js 22.18+ (Node 26 was used for validation) and npm.

```sh
cd app
npm ci
npm run setup:local
npm run db:migrate
npm run admin:create -- admin@example.com
npm run dev
```

Open http://127.0.0.1:5173. Admin provisioning prompts for a local-development password. It is local-only, creates an active admin, and fails for an existing email; there is no public provisioning API or default password. Log in, register a client email in the minimal Manage clients form, then log out and sign up with that email. Dashboard contents beyond this prerequisite await design.

D1 stores accounts, authoritative session versions and recovery/admin-enrollment challenges. Production uses dedicated D1 and KV resources; local development still simulates those bindings. `db:migrate` and `admin:create` are local-only; `db:migrate:production` explicitly targets the production database. R2 is not configured. Local test accounts were not copied to production.

Password-recovery codes use the native Cloudflare Email Sending binding through `src/email.ts`. The configured sender is `welcome@crm.ethorg.com`, and the binding only allows that sender. The user reports that `crm.ethorg.com` is enabled for Email Sending; this has not been independently checked because the local Cloudflare CLI is not signed in. Emails contain plain text and HTML, a six-digit code, its ten-minute lifetime, and an ignore-if-not-requested notice. No email API key or MIME dependency is needed.

## Validation

```sh
cd app
npm test
npm run typecheck
npm run build
npm run preview
```

Tests include React interactions and Hono requests against real local D1 and KV emulators. They cover account eligibility, role authorization, concurrent activation/reset, hashed passwords, sessions, verification expiry/attempt limits, delivery failure, and navigation. Production build and preview use the Workers runtime through Cloudflare's Vite plugin. Local runtime tests/build require loopback sockets.

## Structure

- `app/src/App.tsx`: login, signup and recovery routes, guarded dashboard destinations.
- `app/src/ManageClients.tsx`: minimum admin-only email-registration UI.
- `app/src/api.ts`: bearer-token storage, request headers and session-ended handling.
- `app/src/PasswordField.tsx`: shared accessible Show/Hide password input.
- `app/src/sessions.ts`: Hono JWT issuance/verification, KV session records and primary D1 version checks.
- `app/src/worker.ts`: Hono API, validation, server authorization and D1 access.
- `app/src/security.ts`: password hashing, token generation and email normalization.
- `app/src/email.ts`: native Cloudflare Email Sending adapter and recovery-code template.
- `app/migrations/`: versioned D1 schema.
- `app/tests/`: frontend and D1 integration tests.
- `app/scripts/create-admin.ts`: local-only first-admin provisioning.
- `app/cloudflare.config.ts`: Cloudflare Vite configuration, D1/KV bindings and JWT secret declaration.
- `app/scripts/setup-local.mjs`: generates an ignored local JWT secret without replacing existing secrets.

## Implementation defaults

These are builder-selected defaults, not previously approved product decisions:

- Email lookup trims whitespace and lowercases the full address.
- Passwords: 12–64 characters, maximum 72 UTF-8 bytes, bcrypt cost 12. UI and API share the policy message. Mobile numbers accept digits and common phone punctuation, 7–24 characters; names are required, maximum 120 characters.
- Sessions: Hono `sign` issues HS256 JWTs with `sub`, random 256-bit `sid`, `session_version`, `iat`, and required `exp` (45-minute lifetime). Hono `jwt` verifies signature and expiry before protected handlers. State-changing API requests also require matching Origin and JSON content type.
- `POST /api/login` returns `{ token, role }`; `/api/auth/login` remains an alias. The client stores the JWT in session storage, sends `Authorization: Bearer <token>` on protected calls, and clears it on logout or a matching-session 401. Protected-call rejection returns the UI to login; no push or polling is used. Session storage survives reloads and is scoped to the browser tab.
- One session per account: login atomically increments D1 `accounts.version`; KV stores `{ sid, session_version }` under `session:<account-id>:<version>` with an 45-minute TTL. Protected requests read the current version from D1 primary, then require that version’s KV record and sid to match the JWT. Logout conditionally increments the version; password reset also increments it. The old D1 `sessions` table is retained for migration safety but no longer read or written.
- Reset: random six-digit code, 10-minute expiry, five verification attempts; one resend per minute and ten per day per email. Reset authorization expires after ten minutes and is single-use. Password reset invalidates all sessions and other outstanding challenges for the account.
- Unknown and pending recovery accounts return the same challenge-shaped response without sending mail. Missing email configuration returns 503 before creating a challenge. Native send failures invalidate the created challenge and return a generic 503; provider error details and raw codes are not returned or logged by application code.
- D1-backed limits bound IP writes, login, signup and eligibility attempts. Limits are fixed-window. Retention cleanup for expired session/challenge/rate-limit rows remains a deployment prerequisite.

## Production deployment

The Worker is published on the exact route `ethorg.com/*`. Root `/` renders Login; signup and password recovery are available from there. workers.dev is disabled. Existing apex DNS, MX and TXT records were preserved; HTTPS redirection was enabled. The account already had Workers Paid, and no subscription upgrade was performed.

Production resources:

- Worker: `ethorg-access`.
- D1: `ethorg-access-production`, ID `795e0d34-4b34-4903-88a9-2f39ccc3bc1d`.
- KV: `ethorg-access-production-sessions`, ID `c10b15beaf544d39870d341adeedc255`.
- Sender: `welcome@crm.ethorg.com`.
- JWT: 45-minute sessions, no refresh, separate random production secret.

From `app/`:

```sh
npm run db:migrate:production
npm run deploy
```

Deployment runs the tests and delegates the production build to Vite. The production JWT secret file is `app/.cloudflare/production-secrets.json`, owner-private and Git-ignored. It contains a different key from local development. Preserve it securely for later deploys; never commit, print or copy it into notes. A missing key requires an intentional secret-recovery/rotation decision, not an automatic new key on every deploy.

An hourly scheduled handler deletes expired challenges, old legacy sessions and rate-limit rows. It preserves a live password-reset grant even when its original email code has expired. CPU budget is capped at 1000 ms per invocation to accommodate password hashing on the existing Paid plan.

The zone's pre-existing `Under Attack` mode remains enabled. Automated requests and the in-app verification browser received Cloudflare challenge pages, so unauthenticated external API smoke tests could not reach the Worker. Same-origin browser requests include Cloudflare clearance cookies alongside JWT headers. Completing the browser challenge is required before using the application. This protection was not disabled.

## KV consistency and concurrent logins

KV alone cannot guarantee immediate global revocation because it is eventually consistent. D1 primary version checks reject old JWTs on the next protected request after a newer login advances the version. KV records use version-specific keys rather than overwriting one shared per-user key: this prevents an older, delayed KV write from destroying a newer login and avoids same-key rapid-write contention. D1 is the current-session authority; KV verifies the sid for that selected version. This deliberately refines the originally requested per-user overwrite design.

An uncached/new version key can still be temporarily unavailable in another region; authentication fails closed if KV is missing or unavailable. A failed login after version allocation may revoke the prior session without issuing a new token; retry login when the service recovers. Existing in-flight requests are not cancelled. Browser kickout is observed on the next protected call.

Local setup creates app/.dev.vars with owner-only permissions and never prints the secret. Keep it out of Git and use a different secret in production. No remote resource provisioning or deployment occurred.

Session expiry is fixed at 45 minutes from login. Activity does not extend it, and no refresh-token flow is implemented. Existing tokens retain their original expiry; the new lifetime applies to newly issued tokens.

## Recovery email setup and local testing

`app/cloudflare.config.ts` declares EMAIL with `bindings.sendEmail`, restricts it to `welcome@crm.ethorg.com`, and sets EMAIL_FROM to that address. The adapter uses the binding type inferred from this configuration. If the sender changes, update both values and enable the corresponding sending domain/subdomain in the same Cloudflare account.

Local development explicitly uses `dev.remote: false`: messages are simulated, never delivered to real inboxes. Cloudflare saves text/HTML message files under ignored `app/.cloudflare/tmp/email/` and reports their paths in the local terminal. Those files contain local test codes; keep them private and out of Git. The simulator can finish writing files just after the send request returns. Application code does not log raw codes.

Validation includes native-binding payload tests, the default Worker adapter through D1-backed reset, provider failure cleanup, resend invalidation, and one-time code checks. A live local Workers smoke test read the simulator message without printing its code, verified the code and confirmed reuse rejection. No real email was sent.

To inspect binding declarations locally, run `cd app && npx cf workers types --include-runtime=false`. Before a live delivery check, authenticate the CLI with the intended account, confirm the sending subdomain and plan/recipient permissions, deploy to an isolated staging environment with real D1/KV bindings, then request recovery for an inbox you control. No remote-email binding or deployment was enabled by this task. The 45-minute JWT lifetime remains unchanged.

## Opt-in live email testing from the local app

Normal npm run dev continues to simulate email. To connect only the EMAIL binding to Cloudflare, authenticate the project-local CLI, then use an explicit recipient you control:

```sh
cd app
npx cf auth login
ETHORG_EMAIL_REMOTE=1 ETHORG_EMAIL_TEST_TO=your-inbox@example.com npm run dev -- --port 5175 --bypass-lock
```

The opt-in mode requires ETHORG_EMAIL_TEST_TO and restricts the remote binding to that recipient and the configured sender. Requests can send real emails in this mode. D1 and KV remain local; do not deploy or substitute production account data for a local test. Stop this dev server after the test. The address is supplied through the environment and is not committed to source. If multiple Cloudflare accounts are available, supply CLOUDFLARE_ACCOUNT_ID for the account that owns the sending subdomain.

On 2026-12-11, authenticated Cloudflare access and the active ethorg.com zone were verified. The local application successfully submitted a real recovery email using the native remote EMAIL binding, restricted to the user-authorized recipient. The user received the real email and supplied its code; local verification succeeded and a second use was rejected. This confirms real inbox delivery and one-time verification. No password was changed. No production deployment was performed.

## Verified organization administrators

The user authorized all verified `@ethosailsolutions.org` mailboxes to self-sign up as administrators. On Sign up, enter that email and Continue, verify the emailed code, then enter profile and password details. No administrator account or password is created until mailbox ownership is verified and signup completes. Only the exact canonical domain qualifies; subdomains and lookalike suffixes do not. Other clients still need an admin to register their email first.

Admin signup uses separate `admin_enrollments` challenges and hashed signup grants, bound to the same email and consumed atomically during activation. These grants cannot reset passwords. Codes last ten minutes with five attempts, one send per minute and ten sends daily; resend consumes old enrollment challenges. No public role picker exists. Existing active accounts cannot be overwritten through this flow.
