# EthOrg admin wireframe review

Updated: 2026-12-11. Prototype: [admin.html](../admin.html). Uses synthetic demo clients, requests and billing rows. No backend, real upload, real document preview or persistence is implemented. Refresh resets actions.

## Confirmed workflow

Admins have Dashboard and Manage clients navigation. Dashboard summarizes total clients, pending requests and follow-up requests for the selected billing month. Client links open a client-specific page showing contact details, billing, conversations and historical requests grouped by billing month. A request submitted in December about November belongs under November.

Clients receive monthly billed line items and can request correction of an existing item or addition of a missing item. Each request can have optional supporting documents. Requests are pending until reviewed; follow-up remains unresolved. Admins can approve, reject or request follow-up. Approval updates or adds billed line items while retaining original values and the approval history. Rejection does not modify billing. Messages, documents and decisions remain associated with their client and billing month for later verification.

Client month accordion headers display a small correction count. The dashboard uses a right-aligned month dropdown with managed counts in its options. **Draft interpretation:** “corrections managed” counts approved and rejected correction requests; pending/follow-up and missing-item requests are excluded. Dashboard counts cover all demo clients; client month headers count only that client. User review should confirm this definition. Total clients is the current overall client count; month filters affect requests and correction counts.

## Screens

- 06 Dashboard: right-aligned billing month dropdown, total clients, pending, follow-up, corrections managed, client list and requests to review.
- 07 Client: client details and Monthly history with collapsible billing months, all closed by default. Each header shows its correction tag and request count. Expanding a month reveals request totals, Requests & conversations / Billed line items tabs and its thread. One month is expanded at a time.
- 08 Request thread: request message, optional document, original/requested or approved values, historical messages, reply, decision actions and audit history. Displayed beside the client list on wide screens and below it on narrow screens.
- Manage clients: search by client or contact; Client, Contact, Status and Pending / Follow-ups columns. Register client opens an existing-client selection and login-email form. Saving links the email to that client and changes its account status to Pending signup.

Flow diagram is embedded below the prototype and includes navigation, monthly filtering, review, approval/rejection/follow-up and audit history. Print / Save PDF is available for review.

## Validation

Browser interactions confirmed client navigation, month filtering, original and approved value display, approval updating 8 units to 10 and amount to $1,250, managed tag increment from 1 to 2, approved missing item appearing as a new $500 line, rejection preserving billing, follow-up retaining an open thread, and October history remaining under October despite November submission. No browser script errors were observed. A mobile billing overflow was fixed and the 390px billing view was rechecked without page-level overflow.

## Next review

Review dashboard layout, client detail/thread arrangement, month count semantics and billing columns. Billing fields in this prototype are illustrative, not an approved production schema. Client-side request submission and further Manage clients review remain future work. Proposed React/Hono authentication APIs in the separate authentication handoff do not implement this workflow.

## Dashboard refinement

The dashboard client list includes only clients with pending requests, follow-ups or correction activity in the selected billing month. Approved/rejected corrections remain visible as managed history; clients with no relevant activity are excluded. Manage clients retains all clients. The Total clients statistic continues to represent the overall registered client count. Client-specific month tabs and correction tags remain unchanged.

## Manage clients refinement

No month selector appears on Manage clients. Search is case-insensitive and matches client or contact names. Pending / Follow-ups counts cover all billing months; dashboard and client pages retain their existing month filters. Status is account registration state: Not registered, Pending signup or Active. These status labels and all-month count scope are draft implementation interpretations.

Registration attaches a login email to an existing unregistered client rather than creating a new client. The demo form selects that client, shows its existing contact/mobile details and accepts the login email. Save rejects an email already attached to another client, updates the existing client to Pending signup, and leaves the client count unchanged. Existing registered clients are excluded from this form; email-editing/reassignment has not been designed. The flow diagram now includes registration.

Browser checks confirmed client-name and contact-name search, empty search feedback, four requested table columns, absent Manage clients month controls, duplicate-email feedback, email linking without duplicate client creation, updated client detail status and no page-level mobile overflow at 390px. Demo registration resets on reload; no real account or email is created.

## 2026-12-11 — Collapsible client months

User requested removal of the client month selector and a section showing all months closed by default, openable on demand. Replaced the selector and always-visible monthly content with Monthly history accordions, newest first, retaining managed-correction tags. Entering the client page closes all months; opening a specific request from the dashboard expands its billing month. Demo months are September–December 2026; production must derive the available billing months from client data rather than hardcoding that range.

Browser checks confirmed four collapsed headers initially, no old month tabs, opening/closing, October history, approval updating November billing and its tag, and no mobile page overflow. Supersedes earlier client-tab references in these review notes; dashboard month dropdown and Manage clients search remain unchanged.
