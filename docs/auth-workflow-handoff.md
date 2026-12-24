# EthOrg authentication — Hono and React implementation handoff

Status: implemented and published to https://ethorg.com/ on 2026-12-11. The original handoff below is retained as design history; README.md and the update below describe current behavior.
Updated: 2026-12-10.
Audience: the agent implementing the Hono backend and React frontend.

## Start here

Build the authentication journey described below using Hono and React. Keep it simple and practical. The reference is [the local interactive wireframe](../index.html); [review notes](../REVIEW.md) summarize the discussion and browser checks.

The prototype is a standalone HTML review tool, not production code. It simulates accounts, role routing and email delivery. Its scenario dropdowns, frame numbers, reset-frame controls, side-by-side review layout, presentation header and flow diagram are review tooling: do not put them into the actual application. Implement one page at a time in the application.

This document distinguishes agreed product behavior from a proposed implementation contract. Use existing repository conventions when integrating into another project. Do not introduce a new platform, hosting target or authentication provider without a project requirement.

## Confirmed product decisions

- The entry page is Login, with email and password visible together.
- Admins register client emails through Manage clients before clients can sign up.
- First-time users explicitly choose Sign up. Do not add an email-first login sequence or automatically redirect login attempts into signup.
- Signup checks the supplied email before collecting account details.
- Only a registered, not-yet-activated client can complete signup.
- Signup collects full name, mobile number, password and password confirmation.
- Successful signup returns the user to Login. It does not automatically log them in.
- Successful login sends admins to the admin dashboard and clients to the client dashboard, based on their assigned account role. There is no public role picker.
- An already activated client attempting signup is told to log in.
- An email not registered by an admin cannot sign up; show the contact-admin message below.
- Forgot password uses registered email → emailed verification code → new password → Login.
- Keep the design simple, modern and clean. The user explicitly removed introductory helper text, repeated headings and explanatory footer text.
- The flow diagram was approved. Dashboard content and the Manage clients page layout have not been designed.

## Account states

Use the following conceptual states; adapt names to the existing data model:

1. **Not registered:** no admin-created client account exists for the email. Signup is blocked.
2. **Pending setup:** an admin registered the client email, but the client has not created a password/profile. Signup is allowed; login is not.
3. **Active:** signup completed. Login and password recovery are available; signup is blocked.

Role (`admin` or `client`) is separate from activation state. Admin registration creates a pending client, not an admin. Initial admin provisioning is unresolved; public signup must never grant admin access.

## Pages and behavior

### 01 · Login — `/login`

Visible content:

- EthOrg branding.
- Heading: **Log in**.
- Email address field.
- Password field, masked.
- Small **Forgot password?** link.
- Primary **Log in** button.
- **Sign up** link.

Do not include “Welcome back,” “Enter your details to access your account,” or “EthOrg client & administrator access.” Keep the footer free of explanatory copy.

Submit email and password together. An authenticated admin goes to the admin dashboard; an authenticated client goes to the client dashboard. Derive role from the backend account, not the email domain, a frontend rule or a user-supplied role.

Errors stay on this page. Use `Email or password is incorrect. Please try again.` for invalid credentials. For a known pending account, the prototype uses `Please sign up to complete your account setup.` Keep the Sign up link available; never redirect automatically.

### 02 · Sign up — `/signup`

Use one heading: **Sign up**. Do not add “First-time access,” a second “Create your account” heading, or a descriptive footer.

**Step A — Registration check:** show email address, **Continue**, and a **Log in** link. On Continue:

- Pending setup: reveal the details form.
- Not registered: stay on signup and show exactly:
  > This email isn’t registered. Please contact the admin team to register before signing up.
- Active account: stay on signup and show:
  > You already have an account. Please log in.

The user can correct an unsuccessful email check or return to Login. Preserve their entered email after an error.

**Step B — Account details:** keep the checked email visible and read-only, then show full name, mobile number, password, confirm password, and **Create account**. This is a second state of the same signup page, not another public registration route.

Require all fields. Check password confirmation before submission and validate on the backend as appropriate. A mismatch shows `Passwords don’t match. Please try again.` The final backend request must recheck eligibility; the preliminary email check does not authorize account creation.

On success, atomically save the profile and password hash and activate the existing admin-created client account. Return to `/login` with `Account setup complete. Please log in.` Do not create a second client or start an authenticated session.

The prototype also shows a completion view with **Back to login**. A separate success page is unnecessary: use a brief confirmation and return to Login, preserving the agreed destination.

### 03 · Forgot password — `/forgot-password`

Heading: **Forgot password?**

Show email address, **Send verification code**, and **Back to login**. This link is reached from Login. Submit the registered email, send the code, then show Verify code. No new account is created.

Unknown emails, pending accounts, delivery failures, resend limits and code lifetime need concrete implementation policy; see unresolved decisions. Do not silently invent product behavior for those cases.

### 04 · Verify email code — `/verify-code`

Heading: **Enter verification code**.

Show one code field, **Verify code**, **Resend code**, and **Change email**. Change email returns to Forgot password. Resend requests another code and displays a short status message. A valid code authorizes only password reset for the associated account.

Incorrect or expired codes stay on this page:

> Incorrect or expired code. Try again or request a new code.

The prototype accepts `123456` for demonstration only. Never carry this fixed code or simulated delivery into the implementation.

### 05 · Reset password — `/reset-password`

Heading: **Set a new password**.

Show new password, confirm password, and **Reset password**. Require a valid reset authorization from successful code verification; knowing this URL is insufficient.

Mismatched passwords show an inline error. A successful reset updates the password, consumes reset authorization, and returns to Login with:

> Password reset successfully. Please log in.

Do not automatically log the user in.

### Destination pages and prerequisite

- `/admin`: admin dashboard destination; content is outside this design.
- `/client`: client dashboard destination; content is outside this design.
- Admin-only Manage clients: must support registering the client email and creating the pending account. Its exact route, fields beyond email, duplicate-email behavior and layout remain undesigned.

These dashboard routes are proposed names, not user-selected URL requirements.

## Navigation diagram

```mermaid
flowchart TD
    Admin[Admin: Manage clients] -->|Register client email| Pending[Pending client account]
    Login[01: Login] -->|Choose Sign up| Signup[02: Sign up — email check]
    Pending -.->|Eligible email| Signup
    Signup -->|Not registered| Missing[Contact admin message — stay on signup]
    Missing -->|Correct email| Signup
    Missing -->|Back to login| Login
    Signup -->|Already active| Existing[Already signed up message]
    Existing -->|Log in| Login
    Signup -->|Registered and pending| Details[02: Name, mobile, password, confirmation]
    Details -->|Invalid fields or mismatch| Details
    Details -->|Account activated — success message| Login
    Login -->|Valid credentials, admin role| AD[Admin dashboard]
    Login -->|Valid credentials, client role| CD[Client dashboard]
    Login -->|Invalid credentials — show error| Login
    Login -->|Pending setup — show signup prompt| Login
    Login -->|Forgot password?| Forgot[03: Enter registered email]
    Forgot -->|Send email code| Verify[04: Verify code]
    Verify -->|Incorrect or expired — retry| Verify
    Verify -->|Resend code| Verify
    Verify -->|Change email| Forgot
    Verify -->|Valid code| Reset[05: Reset password]
    Reset -->|Mismatch — show error| Reset
    Reset -->|Successful reset — success message| Login
```

## Proposed Hono / React contract

The following is an implementation starting point, not an approved choice of libraries or storage. Keep account eligibility, credentials, role and reset authorization on the server. React renders state and follows the server's authenticated account role.

### API responsibilities

- `POST /api/auth/login`: accepts email/password; creates the authenticated session and returns the authenticated role. Never accept a requested role as authority.
- `GET /api/auth/me`: returns the authenticated account identity and role for page reloads and route guards.
- `POST /api/auth/logout`: ends the session.
- `POST /api/auth/signup/check`: accepts email; returns an outcome such as `eligible`, `not_registered` or `already_active`, allowing React to display the agreed states.
- `POST /api/auth/signup`: accepts registered email, full name, mobile and password; rechecks eligibility and activates the existing pending client atomically.
- `POST /api/auth/password/forgot`: starts email-code recovery.
- `POST /api/auth/password/verify`: verifies the code for its recovery challenge and issues short-lived reset authorization.
- `POST /api/auth/password/reset`: requires that authorization and saves the new password.
- `POST /api/admin/clients`: authenticated admin-only operation to register a client email. Integrate into existing client-management APIs if present.

Use consistent error identifiers and display the agreed copy in React. Return field validation separately from general form errors. Choose exact status codes and response schemas in the target repository. Avoid sending password confirmation if the frontend already checks it, unless the existing API requires it.

### Data responsibilities

Persist a unique canonical email lookup, assigned role, activation state, profile, and password hash. Associate pending and activated states with the same client identity. Choose email normalization deliberately and use it consistently across registration, signup, login and recovery.

Recovery needs an account-bound challenge, hashed code or equivalent secure verifier, expiry, attempt/resend controls, and single-use reset authorization. Exact schema and persistence provider are not selected. Keep code verification and password reset bound to the same account/challenge; never let the browser switch the target email after verification.

### Backend and frontend boundaries

- Hono authenticates requests and enforces admin/client authorization on every protected API; React route guards alone are insufficient.
- Use password hashing suitable for the chosen runtime. Never store or log passwords, raw reset codes, session secrets or reset authorizations.
- Use secure session cookies with appropriate HttpOnly, Secure and SameSite settings; account for CSRF and deployment origins when choosing session behavior.
- Bound and rate-limit login, signup eligibility and recovery attempts. Recheck signup atomically to prevent duplicate activation under simultaneous requests.
- Validate required values server-side. Password rules and mobile formatting must match between server validation and visible frontend behavior.
- Provide loading states, prevent duplicate submissions and retain non-secret input on recoverable errors. Do not persist passwords in browser storage.
- Keep public signup's explicitly requested email-status messages. Recovery disclosure policy is still unresolved; do not assume signup's messages apply to recovery.

These are implementation guardrails, not extra visible steps or added pages.

## Visual and accessibility direction

Follow the simplified reference: light neutral background, restrained green accent, compact centered form, clear typography, modest corners and generous spacing. Keep the EthOrg branding at the top. Use one primary action per state and quiet text links for secondary navigation.

Use persistent labels for inputs, semantic forms, correct email/password input types and useful autocomplete values. Ensure keyboard access, visible focus, readable contrast and accessible inline errors/status messages. Move focus appropriately when details appear or navigation completes. On narrow screens, keep a single readable form without page-level horizontal scrolling.

Do not reproduce descriptive review text inside the application. Error and success messages are functional content and should remain. No decorative marketing blocks, role selection, automatic signup routing or extra onboarding steps are requested.

## Acceptance checklist

- [ ] Login opens with email and password together; signup and recovery links work.
- [ ] Admin-created pending client can pass the email check and complete signup.
- [ ] Unregistered signup displays the exact contact-admin message and permits correction.
- [ ] Active-account signup displays the already-signed-up message and login link.
- [ ] Invalid/mismatched fields block submission with useful inline feedback.
- [ ] Backend rejects bypassed eligibility checks and concurrent duplicate activation.
- [ ] Signup success returns to Login with confirmation; it does not log in automatically.
- [ ] Valid admin/client login reaches the correct dashboard; invalid login stays on Login.
- [ ] Pending-account login stays on Login and prompts the user to choose signup.
- [ ] Client cannot access admin APIs by editing URLs or client-side state.
- [ ] Recovery code is emailed and scoped to its intended account/challenge.
- [ ] Incorrect/expired code stays on verification; resend and change email work.
- [ ] Reset URL without valid authorization cannot update a password.
- [ ] Reset succeeds once, returns to Login, and the new password works.
- [ ] Login and signup have one heading each and no explanatory footer text.
- [ ] Keyboard, mobile layout, loading and network-error states work.
- [ ] Demo controls, fixed code, fake accounts and simulated delivery are absent from production.

## Decisions the implementation agent must settle

Reuse the target repository's established choices first. Ask the user only when a missing choice changes product behavior or requires credentials:

- Hosting/runtime, database, session library and email delivery provider are not selected here.
- Initial administrator provisioning and management are not designed.
- Password policy, mobile number formatting and email normalization are not specified.
- Recovery code length/lifetime, retry/resend limits, delivery-error behavior and treatment of unknown or pending-account emails are not specified.
- Session lifetime and whether password reset revokes other sessions are not specified.
- Admin contact channel is not provided. Use the agreed message; do not invent a phone number or email address.
- Dashboard content and detailed Manage clients UI need a later design discussion.

Keep the first implementation scoped to this account-access journey and the minimum prerequisites. No social login, MFA, invitation links, billing screens or broader client dashboard design were requested.

## Existing verification and next step

The HTML prototype's JavaScript parsed successfully. Browser checks exercised unregistered-email and already-active messages, successful signup, invalid recovery code and transition to password reset. Layout checks found no page-level overflow at 390px and 731px widths. After simplification, checks confirmed only Log in / Sign up form headings and removal of footer/eyebrow copy.

These checks validate a wireframe, not authentication security or real email delivery. The implementation agent should inspect the target Hono/React repository, resolve applicable open decisions, implement the confirmed workflow and run meaningful integration checks against real backend behavior.

## Later clarification — existing client registration

The admin registers login access by selecting an existing client and linking its email in Manage clients. Registration does not create a duplicate client record. The wireframe form shows the existing contact/mobile details, accepts the login email and saves account state as Pending signup. See [admin review notes](admin-wireframe-notes.md) for the updated search, table and registration design. This supersedes earlier uncertainty about whether the registration form creates a new client. Initial client data creation/import and later email reassignment remain outside the designed flow.

## 2026-12-11 — Production and verified administrator-domain update

User authorized deployment at ethorg.com/ and all verified @ethosailsolutions.org mailboxes to self-sign up as administrators. This supersedes the unresolved initial-admin provisioning item above. Signup for that exact domain now sends an email code, verifies mailbox ownership, and then collects account details. Server-side single-use signup grants are separate from password reset and bound to the same email. Other clients still need admin-created registration. No public role picker was added.

The application uses Hono JWTs, 45-minute sessions, version-scoped KV sid records and authoritative D1 account versions. Native Cloudflare Email Sending uses welcome@crm.ethorg.com. See ../README.md for current configuration and deployment instructions. Existing Cloudflare Under Attack mode is retained and challenges automated live verification.
