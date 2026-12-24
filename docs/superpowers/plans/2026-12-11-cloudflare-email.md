# Cloudflare recovery-email implementation plan

User authorized replacing the recovery email stub with Cloudflare Email Service. Existing password-reset journey remains the scope; no passwordless login or signup email step is added.

- [x] Verify current Workers Email Sending API and installed binding types.
- [x] Test native binding adapter, sender validation and provider errors before implementation.
- [x] Configure EMAIL send binding and EMAIL_FROM environment value; resolve the adapter per request. Fail explicitly before creating challenges when unconfigured.
- [x] Exercise default Worker delivery, one-time verification/reset, resend and delivery-failure cleanup against local D1 and a captured native email binding.
- [x] Run tests, TypeScript and Workers build; document sender-domain prerequisites and local simulation. Live sending needs a user-selected sender, enabled domain and authenticated Cloudflare access.

No remote resources or deployment. The CLI currently reports not authenticated. Sender address requested asynchronously. Application code must not log raw codes or provider error details.

Final sender: welcome@crm.ethorg.com (user selected); user reports sending subdomain enabled. Live account access remains unauthenticated and real inbox delivery is unverified. Local native simulator and 53-test suite verify the integration without sending real email. The configured binding explicitly disables remote delivery during local development.
