# EthOrg access wireframes

Review prototype: open index.html in a browser. No dependencies or build step are required. All account actions are simulated; no credentials are stored or transmitted.

## Agreed behavior

- Admins register client emails in Manage clients.
- Login shows email and password together. Users select Sign up themselves for first-time setup.
- Signup checks that the email was registered by an admin before collecting full name, mobile number, password and password confirmation.
- Unregistered emails receive a message to contact the admin team; activated accounts receive a message to log in.
- Successful signup returns to login. The assigned account role routes valid logins to admin or client dashboards.
- Password recovery uses registered email, emailed verification code, password reset and return to login.

## Review controls

The dropdown below signup selects registered, unregistered or already activated email scenarios. The dropdown below login selects client, admin, invalid credentials or incomplete setup. Recovery uses simulated code 123456. Dashboard frames are destination placeholders.

The page includes a labeled flow diagram and a Print / Save PDF button. Client presentation exports can use the browser's landscape print setting.

## Validation

Prototype script parsed successfully. Browser interaction checks confirmed unregistered and existing-account messages, successful signup, invalid verification-code feedback and navigation to reset password. A 390px viewport had no page-level horizontal overflow; the wide flow diagram scrolls within its container.

## Open review

Layout, visual styling and navigation await user review. Password rules, real email delivery and authentication implementation are outside this wireframe.

## 2026-12-10 — Visual refinement

User approved the flow and requested simpler screens. Removed introductory copy, repeated form headings, explanatory footer text and redundant review labels. Login and signup now each have one heading. Required field labels and account error messages remain. Flow diagram is unchanged.

## Admin review

The [admin prototype](admin.html) adds the dashboard, monthly client page, request thread and flow diagram. See [admin notes](docs/admin-wireframe-notes.md) for confirmed behavior, sample-data limits, validation and the draft month-count definition.
