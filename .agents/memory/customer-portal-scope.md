---
name: Customer portal prototype scope
description: Agreed limits for self-registration and the customer portal prototype.
---

The approved self-registration work includes company setup, simulated payment and printable invoices, login, renewal, and Company Admin/Billing Only access. Policy Configuration and Client Portal Theme Management are explicitly outside this scope: do not add screens, fields, or stubs for them.

**Why:** Genius requested a bounded prototype for an agreed work estimate, not a complete customer administration platform. Real portal emails, GST-compliant PDF invoices, password recovery, MFA, and production authentication were also deliberately excluded.

**How to apply:** Preserve these limits for fixes and follow-ups to the prototype unless the user explicitly authorizes new scope. Reuse checkout and the existing orders/payment flow; leave other marketing pages and themes alone during portal work.

HRMS tenant setup is owned by Genius HRTech's BD team in the separate Genius Admin Portal project. Customer registration must not imply that an HRMS tenant is already provisioned.

**Why:** The user explicitly distinguished paid customer registration from BD completing HRMS setup. That Admin project is not part of this codebase; a customer-visible setup indicator is not permission to build an Admin screen here.

**How to apply:** Keep any local status-changing stand-in clearly labelled prototype-only and separate from normal customer actions. A demo sandbox URL is a placeholder, not a working provisioned HRMS tenant. Only make explicitly authorized header/marketing changes during portal fixes.

“Sign Up” means paid customer registration, starting with package selection—not free-trial activation. Keep free-trial entry points separate.

**Why:** The user chose this distinction after trial activation followed by Customer Login failed, and repeated that signup must finish at “dashboard / account,” not “Sandbox Live!” The trial flow does not create a Customer Portal account.

**How to apply:** Preserve the sequence package selection → checkout → successful payment → automatic Customer Portal sign-in. Do not redirect Sign Up back into the free-trial flow or silently provision portal accounts from trial requests.

The client intentionally defines the Dashboard's “Total Payable” display as the current package's catalog price for its active billing cycle, not the company's employee-count/month-multiplied, tax-inclusive invoice amount.

**Why:** The customer feedback explicitly requests that catalog value in a UI-only revamp while forbidding changes to checkout calculations and billing business logic. Reinterpreting the label as an invoice total would contradict that requirement.

**How to apply:** Keep this dashboard display separate from invoice/order totals unless the client explicitly revises its meaning. Financial calculations remain server-authoritative and unchanged.

The public demo login must remain usable after every mock API restart. Never publish credentials for an account created only by a one-off manual test.

**Why:** The user repeatedly could not enter the prototype because the displayed account vanished with in-memory data, blocking client review.

**How to apply:** Automatically recreate the dedicated demo fixture on startup, retain normal password checks and company scoping, and verify the displayed credentials against a restarted API. Explain that user-created test accounts and sessions still reset. This is prototype reliability, not approval for production authentication.