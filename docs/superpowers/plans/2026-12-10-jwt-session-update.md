# JWT session and form usability implementation plan

User request: password visibility controls everywhere, an accepted mobile example, Hono sign/jwt helpers, bearer tokens, expiration and KV-backed single-device sessions.

Approach: retain D1 accounts/recovery. Add approved KV binding and JWT secret. Issue HS256 tokens at /api/login (retain /api/auth/login alias), including sub, sid, session_version, iat and exp. KV stores version-specific sid/version records; D1 account version increments atomically at login and is checked via a primary read to enforce revocation despite KV propagation lag. Logout conditionally increments D1 version, so an old logout cannot revoke a newer login; do not delete KV after a racy read. Password reset already increments account version.

- [x] Add failing tests for toggles, phone example, token storage/headers/401 handling, JWT expiration/tampering, second login, stale KV, logout and reset revocation.
- [x] Implement shared PasswordField and API token lifecycle; redirect on authenticated-request 401.
- [x] Replace cookie authentication with Hono sign/jwt plus KV and authoritative D1 version checks. Retain old sessions table for migration safety, but stop using it.
- [x] Configure local KV/secret, run tests/typecheck/build/live local checks and document guarantees and limitations.

KV matching is fail-closed: propagation lag can temporarily reject the newest token. Version-specific keys avoid concurrent login overwrite races and same-key rapid-write contention. UI kickout happens on the next protected call; no push/polling is requested. No remote resources or deployment.

Review correction: KV keys include account ID and session version, rather than overwriting a shared key. D1 selects current version. Controlled interleaving reproduces and verifies the fix for an older KV write finishing last. The client also ignores a 401 belonging to an older token after a new login.

Final verification: 47 tests passed, strict TypeScript check passed, production Workers/React build passed. Both review concurrency fixes have failing-before/passing-after regression evidence. Live local JWT/KV smoke passed. No cloud resource provisioning or deployment.
