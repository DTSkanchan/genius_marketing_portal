# GeniusPayHR — Website and Customer Portal Change Report

**Prepared:** 15 October 2026  
**Scope:** Work completed in this conversation, including consolidated documentation, customer portal feedback, the website review, the latest pricing and demo-login fixes, and the two subsequently merged maintenance/content-documentation changes.  
**Delivery environment:** Development preview. This report does not certify the published site or production readiness.

---

## 1. Executive summary

The session covered the public website, customer portal presentation, prototype login reliability, documentation, and maintenance safeguards.

The main outcomes are:

1. Created a consolidated Markdown specification covering the complete website and customer portal.
2. Improved the customer portal dashboard, invoices, and subscription presentation.
3. Displayed the shared demo credentials on the login page with a one-click form-fill button.
4. Fixed the demo account disappearing after mock API restarts by recreating it automatically at startup.
5. Updated website branding, hero presentation, navigation, module content, KPI displays, footer links, and contact-form validation.
6. Added three separate, review-only colour proposals without changing the default palette or introducing a theme chooser.
7. Made Home and Pricing display six cards, with four or five visible on desktop and the remainder accessible by horizontal scrolling. Compare has matching six-column presentation.
8. Clearly marked the two unconfigured package slots as pending instead of inventing prices or enabling checkout for them.
9. Prepared a client content-and-approval questionnaire.
10. Archived 36 obsolete website rewrite scripts as non-runnable historical references to reduce the risk of old content being restored.

**Important distinction:** The content questionnaire is complete, but outstanding client content and commercial/legal approvals have not been supplied or implemented as approved material.

---

## 2. Consolidated documentation

### Completed

Created a single master reference:

`docs/geniuspayhr-website-and-customer-portal-final.md`

It brings together the website requirements, integration scope, bounded customer portal requirements, and implementation reference.

The document covers:

- Product purpose, ownership, and explicit exclusions.
- Visitor, prospect, buyer, Company Admin, and Billing Only roles.
- Public website and customer portal route inventories.
- Branding, layout, typography, and content requirements.
- Homepage and individual website page specifications.
- Paid self-registration and simulated checkout.
- Portal dashboard, invoices, subscription, renewal, and user invitations.
- HRMS setup visibility and the boundary with BD/Admin-owned provisioning.
- End-to-end journeys, calculations, data structures, and API contracts.
- Security, accessibility, acceptance criteria, and handover requirements.
- Prototype limitations, production dependencies, and outstanding approvals.

The two earlier documents remain historical references rather than being deleted.

**Interpretation:** “Final” means consolidated documentation, not final business approval or production certification. The master document predates some of the latest website and demo-login updates; this report records those later changes rather than claiming the master specification has been fully revised again.

---

## 3. Public website changes

### 3.1 Hero and typography

- Reviewed the current hero against the recovered original Bloom implementation.
- Restored the original Outfit font-weight loading and Bloom-based desktop/tablet typography and spacing.
- Kept the requested centred, three-line heading:

  ```text
  Transform Your
  HR Operations
  with AI-Powered ERP.
  ```

- Adjusted the small-screen heading size so the final line does not wrap onto a fourth line.
- Removed the mobile width workaround.
- Restored the hero badge and adjusted the spacing.
- Retained the existing hero photograph and presented it in a dashboard-style frame with a decorative chart motif.
- Kept the trial/demo calls to action and existing no-credit-card wording.
- Left the photograph ready for replacement when an approved client image is supplied.

**Qualification:** The result is intentionally not pixel-identical to the old Bloom hero: it retains the photograph, chart motif, current calls to action, and working palette. Mobile typography also accommodates the explicit three-line requirement.

### 3.2 Branding and colour proposals

- Positioned the supplied GeniusPayHR logo on the left and the supplied parent-company logo at the far right, including mobile treatment.
- Preserved the default website palette.
- Added or retained these separate proposal routes:

  | Proposal | Preview route |
  | --- | --- |
  | Genius Navy | `/preview/genius-navy` |
  | Navy with a soft warm accent | `/preview/navy-warm` |
  | Soft Pink | `/soft-pink`, also `/preview/soft-pink` |

- Used supplied-logo navy, green, and blue as the basis for the navy proposal.
- Kept all proposal pages unlisted and marked `noindex, nofollow`.
- Ensured returning to the homepage restores the default palette and normal page metadata.
- Kept third-party and social brand marks in their original colours.
- Did not introduce a visitor-facing palette chooser or apply these previews to customer portal pages.

**Status:** These are proposals, not approved replacement branding.

### 3.3 Navigation and footer

- Removed the duplicate Products navigation entry.
- Kept a single Modules navigation item linking to `/modules`.
- Aligned desktop and mobile navigation.
- Removed Compliance (PF/ESI) as a footer product entry.
- Kept separate Attendance and Leave footer entries pointing to their real homepage module anchors.
- Restored the original brand-colour treatments for LinkedIn, Facebook, Instagram, X, and YouTube.
- Left official social destinations visibly pending instead of inventing profile URLs.

### 3.4 Modules and homepage content

- Removed the “Modular HR Platform” badge and unwanted “Powered by AI” section kicker.
- Applied the supplied module-banner and Contact-page supporting copy.
- Ordered module discovery as:
  1. Recruitment
  2. Employee
  3. Attendance
  4. Payroll
  5. Performance
- Removed Compliance as a discovery module while retaining legitimate payroll/statutory references and the Compliance Officer persona.
- Updated eight workforce cards to the supplied order and descriptions.
- Updated the nine detailed module sections:
  - Recruitment
  - Employee
  - Time and Attendance
  - Leave
  - Payroll
  - Performance
  - Learning and Development
  - HR Administration
  - Analytics & Reports
- Kept Employee content description-based without invented business statistics.
- Presented Recruitment as supplied marketing content; this did not create or provision a new backend HRMS module.

### 3.5 KPI and setup-time presentation

Consolidated the homepage into one KPI strip displaying:

| Metric | Displayed value |
| --- | --- |
| Companies | 500+ |
| Resources Managed | 500K+ |
| Payslips Served | 50K+ |
| Uptime | 99.9% |

- Changed setup-time presentation to less than 72 hours, including its compact `<72h` equivalent.
- Changed the relevant Countries label to Industries.
- Retained the existing 45+ figure with a visible pending-confirmation notice.

**Approval caveat:** These are displayed values, not independently audited business results. The former country count is not evidence of an industry count; “45+ Industries” still requires client confirmation.

### 3.6 Forms and provisional content

- Made phone entry required on both the homepage lead form and Contact form.
- Added clear validation for blank or short numbers.
- Preserved the existing lead endpoint and passed valid entered phone values through the existing contract.
- Added or retained visible pending notices for customer logos, testimonials, resources/case studies, pricing/features, policies, and illustrative claims.
- Avoided presenting unapproved content as final client-approved facts.

---

## 4. Pricing and package comparison

### Requested outcome

Show six pricing cards, with four or five visible on desktop and the remainder viewable by scrolling.

### Implemented outcome

- Home and Pricing now render six cards using a shared horizontal pricing rail.
- At a 1024px viewport, four cards are fully visible.
- At a 1440px viewport, five cards are fully visible.
- Remaining cards are reachable by scrolling within the pricing region rather than making the entire page overflow.
- Compare uses matching six-column presentation with contained horizontal scrolling.
- Existing package-feature expand/collapse controls and provisional feature notices remain available.
- Existing configured package names, prices, and checkout behaviour were preserved.

### Catalog accuracy

The backend currently has four configured plans:

1. Starter
2. Growth
3. Enterprise Pro
4. Custom Enterprise

To provide six visible cards without inventing commercial information:

- Package 5 and Package 6 are clearly marked **Details pending**.
- Their names, final prices, features, and availability await confirmation.
- They have no checkout action.
- They are display placeholders, not two new purchasable backend products.

Proposed pricing-feature groups remain subject to client sign-off; no new package entitlements were introduced.

---

## 5. Customer portal changes

### 5.1 Dashboard presentation

- Made account and subscription information easier to scan using clearer labels, spacing, and visual hierarchy.
- Added or clarified the package taken, included modules, billing cycle, employee count, account holder/Admin name, and relevant dates.
- Displayed package pricing from the catalog for the selected billing cycle, with a retry path if the package data cannot be loaded.
- Used role-appropriate account-holder labelling.
- Retained subscription status and HRMS setup visibility.

**Financial distinction:** The dashboard's “Total Payable” display uses the agreed selected catalog rate. It is not the tax-inclusive invoice total and does not replace backend invoice calculations.

### 5.2 Invoices

- Improved invoice-table spacing, row readability, and amount alignment.
- Made invoice totals more prominent.
- Improved the invoice dialog's metadata and amount breakdown.
- Retained subtotal, discount, GST, total, payment status, and print controls.
- Preserved the existing financial calculations; this was a presentation update, not a change to GST or billing rules.

### 5.3 Subscription page

- Moved subscription status beside the page heading.
- Improved label/value alignment and row spacing.
- Separated the renewal action more clearly from the subscription details.
- Preserved role restrictions and existing renewal behaviour.

### Scope retained

This remains a bounded customer-account prototype. It does not add HRMS policy configuration, portal theme management, production authentication, real payment processing, or production HRMS provisioning.

---

## 6. Demo login: root cause, fix, and reviewer access

### Previous issue

The login page displayed credentials for an account that had been created manually in the in-memory mock API. When that API restarted, the account disappeared and login returned “Incorrect email or password.”

### Fix

- Automatically recreate the dedicated public demo account whenever the mock API starts.
- Create its associated demo company and sample paid invoice at the same time.
- Initialise an active subscription period for review.
- Make repeated fixture initialisation safe without erasing unrelated test accounts.
- Preserve normal email/password validation; this is not a password bypass.
- Continue excluding passwords from public user responses.
- Update the login-page notices to explain which data resets and which demo access is restored.

### Reviewer access

Open `/portal/login` and select **Use demo credentials**, then **Sign in**.

| Field | Public prototype value |
| --- | --- |
| Email | `portal.demo.1791925716@example.com` |
| Password | `PortalDemo@123` |
| Demo company | Portal Demo Company |
| Demo user | Demo Admin |
| Role | Company Admin |
| Starting package | Starter, quarterly billing |

These are public prototype credentials, not production credentials.

### Reset behaviour

- The dedicated demo account is automatically restored after a mock API restart.
- Existing sessions still reset, so reviewers may need to sign in again.
- User-created test accounts and other temporary mock records are not made persistent by this fix.
- The shared demo account is for prototype review, not secure production customer access.

---

## 7. Client content and approvals

Created:

`docs/website-client-content-questionnaire.md`

The questionnaire asks for approved inputs covering:

- Customer/client logos and publication permissions.
- Business Development, Operations, and customer testimonials.
- Resources, case studies, supporting evidence, and destination links.
- Package wording, pricing presentation, and feature-group approval.
- Industries count and other business/benefit claims.
- Privacy Policy, Terms, legal entity details, and security/certification wording.
- Official social-profile URLs.
- Replacement hero photograph, usage rights, and crop guidance.
- Final approval ownership and treatment of unresolved sections.

**What the merged work completed:** The questionnaire and approval-collection document.

**What it did not complete:** Replacing provisional claims with final approved client content. No approved replacement materials were supplied through that change.

---

## 8. Maintenance safeguards

Archived 36 obsolete root-level website rewrite scripts.

- Preserved them as non-runnable Markdown references under `docs/archive/website-rewrite-scripts/`.
- Added an inventory explaining their historical purpose and risks.
- Added a root-level warning in `RETIRED_WEBSITE_SCRIPTS.md`.
- Removed runnable legacy entry points rather than retaining executable aliases.
- Checked package commands, workflow declarations, build configuration, and the post-merge hook for dependencies on the retired scripts.
- Did not change the active website, checkout, portal, or backend behaviour as part of this archival work.

**Reason:** The old scripts contained broad replacements against earlier page structures. Reusing them could restore outdated text, old colours, obsolete imports, or historical form behaviour.

This is a maintenance safeguard, not a new automated CI guard. The archival work also did not change the existing database/post-merge policy.

---

## 9. Verification completed during implementation

### Technical checks

| Check | Recorded result |
| --- | --- |
| Workspace TypeScript checks | Passed across shared libraries and configured artifacts |
| Website production build | Passed |
| Whitespace/diff check | Passed |
| Demo-account startup regression tests | 3 passed |
| Exact displayed credentials after API restart | Authentication succeeded |
| Protected account endpoint after login | Succeeded |
| Incorrect password | Rejected with HTTP 401 |

The regression tests covered startup availability, recreation after emptying volatile stores, complete demo-company/invoice data, password omission from public user data, and safe repeated initialisation.

### Website browser checks

- Hero: three heading lines and no horizontal page overflow at 360, 375, 768, and 1440px.
- Branding: supplied logos loaded and remained correctly positioned.
- Navigation: Modules links correct; duplicate Products entry absent.
- Content: workforce/module ordering and single KPI strip checked.
- Pricing: the actual six-card presentation checked on Home and Pricing at 1024 and 1440px.
- Pricing visibility: exactly four and five fully visible cards respectively; sixth card reachable.
- Compare: six columns with contained scrolling.
- Pending cards: no fabricated checkout links.
- Feature expanders: open/close behaviour checked in the website review.
- Contact forms: blank/short phone values blocked; valid phone preserved in the request.
- Colour proposals: route loading, unlisted status, noindex metadata, and default-palette restoration checked.
- Mobile public routes: Home, Modules, Pricing, Compare, Contact, Resources, Privacy, and Terms checked for page overflow at 375px.

Form-validation requests were intercepted during the relevant tests; no test leads were saved.

### Customer portal browser checks

The latest demo-login journey passed on desktop and a fresh 375px mobile context:

1. Open the login page.
2. Read the displayed demo credentials.
3. Use the form-fill button.
4. Sign in successfully.
5. Confirm the demo company, Admin name, Starter package, quarterly cycle, and active status.
6. Reload and remain signed in within the same session.
7. Open the seeded paid invoice and verify its details.
8. Sign out and sign in again successfully.

No renewal, invitation, payment, or other demo-data mutation was performed during that login verification.

No uncaught application errors were reported in those completed browser checks. Existing non-blocking source-map-location warnings and the website bundle-size warning remained during the build.

**Test boundary:** These are recorded implementation results, not a new full regression test of all existing checkout, renewal, invitation, or production flows.

---

## 10. Deliverables

| Deliverable | Location |
| --- | --- |
| This consolidated session report | `docs/geniuspayhr-session-change-report.md` |
| Master website and customer portal specification | `docs/geniuspayhr-website-and-customer-portal-final.md` |
| Detailed website review and verification record | `docs/website-client-review-completion.md` |
| Self-contained website review with comparison screenshots | `generated-artifacts/client-review/geniuspayhr-client-review.html` |
| Client content-and-approval questionnaire | `docs/website-client-content-questionnaire.md` |
| Retired-script warning | `RETIRED_WEBSITE_SCRIPTS.md` |
| Historical script inventory and references | `docs/archive/website-rewrite-scripts/README.md` |

The earlier website-review document and screenshot report describe that review's scope. They predate the subsequent six-card display and restart-safe demo-account changes; this session report includes those later updates.

---

## 11. Outstanding approvals and limitations

### Client inputs still required

- Final palette selection.
- Approved replacement hero photograph.
- Approved names, prices, features, and availability for the two additional package slots.
- Final pricing wording and feature grouping.
- Official social-profile URLs.
- Customer logos and permission to publish.
- Approved testimonials, resources, and case-study evidence.
- Confirmation or correction of “45+ Industries.”
- Approval of other illustrative business claims and metrics.
- Legal-team-approved policies and security/certification wording.

### Production work not claimed as complete

- Durable accounts, records, and session handling.
- Production-grade authentication and password recovery.
- Real payment gateway and OTP/email services.
- Production HRMS provisioning.
- Finance-approved production invoicing.
- Full production deployment and end-to-end verification.

### Current environment observation at report preparation

Following the two task merges, the managed API workflow reported a startup failure because port 8080 was already in use. The API health endpoint still returned HTTP 200 through the preview proxy, indicating an API process was responding.

This requires workflow/process cleanup before treating the environment as fully healthy. The previously completed login tests remain valid as historical results, but this report does not claim that a fresh post-merge signed-in test or production test was performed. No runtime cleanup or additional application change was made while preparing this report.

---

## 12. Suggested stakeholder update

The GeniusPayHR website and customer portal prototype have been updated following the review feedback. Completed work includes the hero and branding refinements, corrected navigation and module ordering, KPI/content updates, required phone validation, portal dashboard/invoice/subscription presentation, and consolidated documentation.

Pricing now displays six cards with four or five visible on desktop and the remainder accessible by scrolling. Four are configured plans; two remain clearly marked pending until their approved commercial details are supplied.

The demo login issue has been fixed at startup: the displayed demo account is recreated automatically whenever the mock API restarts. Desktop/mobile login, dashboard reload, invoice viewing, and repeat sign-in passed during verification.

Three separate colour proposals are available for review; the default palette has not been replaced. A client approval questionnaire has been prepared, and 36 obsolete rewrite scripts have been archived to prevent accidental reuse.

Final client assets, pricing details, policy wording, social links, business-claim approvals, and production services remain outstanding. A post-merge API workflow port conflict was observed during report preparation and should be cleared before the next review. The implementation is a prototype; this update is not a production go-live certification.
