# GeniusPayHR — Final Website and Customer Portal Specification

**Document type:** Consolidated product requirements, functional scope, integration contract, and handover reference  
**Consolidated date:** 5 October 2026  
**Product:** GeniusPayHR Selling Website and Customer Portal  
**Client:** Genius HRTech Limited  
**Audience:** Client stakeholders, product, design, engineering, QA, marketing, and BD/Operations  
**Document status:** Final consolidated reference; outstanding approvals and production work are explicitly identified below  
**Implementation status:** Working prototype, not a production-readiness certification

---

## Contents

1. [Purpose, authority, and source documents](#1-purpose-authority-and-source-documents)
2. [Product overview and ownership](#2-product-overview-and-ownership)
3. [Personas, roles, and permissions](#3-personas-roles-and-permissions)
4. [Complete route and navigation inventory](#4-complete-route-and-navigation-inventory)
5. [Website design, branding, and content rules](#5-website-design-branding-and-content-rules)
6. [Homepage requirements](#6-homepage-requirements)
7. [Website page and feature specifications](#7-website-page-and-feature-specifications)
8. [Paid self-registration and checkout](#8-paid-self-registration-and-checkout)
9. [Customer Portal specifications](#9-customer-portal-specifications)
10. [End-to-end user journeys](#10-end-to-end-user-journeys)
11. [Business rules and calculations](#11-business-rules-and-calculations)
12. [Data model and payload contracts](#12-data-model-and-payload-contracts)
13. [API inventory, validation, and errors](#13-api-inventory-validation-and-errors)
14. [Architecture and implementation reference](#14-architecture-and-implementation-reference)
15. [Security, privacy, accessibility, and quality requirements](#15-security-privacy-accessibility-and-quality-requirements)
16. [Prototype limitations and production requirements](#16-prototype-limitations-and-production-requirements)
17. [Outstanding approvals and integration decisions](#17-outstanding-approvals-and-integration-decisions)
18. [Acceptance criteria and traceability](#18-acceptance-criteria-and-traceability)
19. [Handover and release checklist](#19-handover-and-release-checklist)
20. [Resolution of superseded requirements](#20-resolution-of-superseded-requirements)

---

## 1. Purpose, authority, and source documents

This is the single consolidated reference for the **complete public website and the customer-facing account portal**. It replaces the need to read separate website and integration documents to understand the current scope.

It consolidates:

- `docs/geniuspayhr-selling-website-prd.md`: expanded website requirements, integration requirements, theme decisions, and earlier traceability.
- `docs/PRD_Selling_Website_Integration_Scope.md`: original contract-first prototype integration scope.
- Subsequent client directions concerning theme finalization, homepage copy, typography, package presentation, supplied logos, and the separate softer-pink comparison.
- The agreed bounded Customer Portal scope and the current frontend, backend, and OpenAPI contract.

### 1.1 Interpretation

- **Current prototype** describes observable behavior in the current source. It is not a claim that every acceptance test has been rerun for this document.
- **Required behavior** defines the intended product outcome.
- **Production requirement** identifies work needed before a real customer launch; it is not represented as already implemented.
- **Pending approval** means the client or integration owner must supply or approve the input.
- Existing documents remain historical references. Conflicting historical instructions are resolved in Section 20.
- This document does not create new scope for the separate Genius Admin project, statutory payroll logic, policy configuration, or portal theme management.
- API field names and response shapes must follow `lib/api-spec/openapi.yaml`. Changes to that contract require regeneration and coordinated consumer updates.

### 1.2 Important distinction

“Final” refers to the consolidation of documentation, not final approval of every brand value, business claim, invoice, integration, or production service.

---

## 2. Product overview and ownership

### 2.1 Product purpose

The Selling Website is the public entry point for GeniusPayHR. It explains the product, showcases modules and packages, captures prospect interest, supports demo and trial requests, and enables paid self-registration.

The Customer Portal is the customer's account and billing area after successful paid registration. It provides subscription visibility, invoices, renewal, limited user invitations, and visibility into HRMS setup.

### 2.2 Goals

1. Provide a responsive, engaging, accessible, SEO-friendly marketing website.
2. Support Visitor → Lead → Demo/Trial → Paying Customer conversion journeys.
3. Keep published packages, prices, modules, and demo availability aligned with the Admin-side contract.
4. Keep paid registration distinct from trial evaluation.
5. Automatically sign a new paid customer into their Customer Portal account.
6. Let authorized customers view billing records and renew subscriptions.
7. Clearly communicate that HRMS setup remains a BD-owned activity.
8. Originate integration records and tracking signals without duplicating internal Admin tools.

### 2.3 Ownership boundary

| Area | This website and Customer Portal | Separate Genius Admin / external owner |
|---|---|---|
| Marketing pages and public navigation | Owns presentation and visitor experience | Supplies approved product/business content |
| Package catalog and pricing | Reads published catalog; displays packages | Authors packages, pricing, limits, discounts, and publication state |
| Leads | Captures and submits prospect information | Owns lead queues, pipeline, BD follow-up, and internal lead detail |
| Demo requests | Displays availability; submits 2–3 preferences | Owns BD calendars and final appointment confirmation |
| Trial requests | Captures request, OTP step, and onboarding information | Owns lifecycle tracking and agreed provisioning service responsibilities |
| Payment and orders | Presents checkout and customer confirmation | Payment provider confirms transactions; Admin owns operational subscription records |
| Customer account | Owns customer-facing account and billing UI | Production account/subscription source and reconciliation must be agreed |
| HRMS setup | Displays setup state and supplied HRMS link | BD completes setup in the separate Genius Admin project |
| Visitor tracking | Emits events and intended lead-intent summaries | Owns internal analytics/BI dashboards |
| Invoicing | Displays prototype invoice and print view | Production finance owner approves GST-compliant invoice generation |

### 2.4 Explicit exclusions

- Internal CRM, lead/demo queues, BD pipelines, package editors, or internal analytics dashboards.
- Rebuilding Genius Admin or fixing its separate bug list.
- Implementing HRMS payroll/statutory compliance engines or the HRMS tenant itself.
- **Policy Configuration and Client Portal Theme Management**, including placeholder screens or fields.
- Production portal email delivery, GST-compliant PDF invoices, password recovery, MFA, and production authentication within the agreed bounded portal prototype.
- Real payment gateway, real OTP delivery, durable persistence, and production provisioning within the original mock integration scope.
- Unapproved subscription upgrade/downgrade, prorating, user editing/deletion, or company-profile editing workflows.

Some excluded prototype services remain production launch dependencies; Section 16 distinguishes those obligations from completed scope.

---

## 3. Personas, roles, and permissions

### 3.1 Website personas

| Persona | Need | Primary journey |
|---|---|---|
| Anonymous visitor | Understand modules, value, and price | Home → Modules → Pricing → Compare |
| Identified prospect | Ask questions or access resources | Contact, gated resources, chatbot |
| Demo seeker | Evaluate with the BD team | Book Demo → preferences → Pending Confirmation |
| Trial user | Evaluate hands-on access | Trial → OTP → onboarding / sandbox demonstration |
| Buyer | Purchase a package | Pricing → Checkout → simulated payment → Customer Portal |
| Existing customer | Access account and billing | Customer Login → Dashboard / Invoices / Subscription |

### 3.2 Customer roles

| Capability | Company Admin (`company_admin`) | Billing Only (`billing_only`) |
|---|---|---|
| Log in / log out | Yes | Yes |
| View own company dashboard | Yes | Yes |
| View own company invoices and print an invoice | Yes | Yes |
| View subscription details | Yes | Yes |
| Initiate and pay renewal | Yes | No |
| List or invite portal users | Yes | No |
| View own company's HRMS setup/link | Yes | Yes |
| Use prototype HRMS status demonstration | Only with explicit dev UI flag | No |
| Access another company's records | No | No |
| Configure HRMS policies or portal themes | Out of scope | Out of scope |

Role restrictions must be enforced on the server, not only by hiding navigation.

The first successful registration payment creates an **Active Company Admin**. Invited users may be either supported role. The current login model identifies one account by email; duplicate emails are rejected across the portal user store.

---

## 4. Complete route and navigation inventory

### 4.1 Public website routes

| Route | Purpose | Access / notes |
|---|---|---|
| `/` | Final default homepage | Public; no theme chooser |
| `/soft-pink` | Separate proposed softer-pink comparison | Public preview; not an approved replacement default |
| `/modules` | Product module directory | Public |
| `/modules/:persona` | Persona-oriented module presentation | HR / CFO / Compliance Officer |
| `/pricing` | Published packages and billing-cycle selection | Monthly / quarterly / annual |
| `/compare` | Package / product comparison | Standard package purchase and custom Contact Sales routing |
| `/resources` | Gated brochures and resource content | Prospect capture before resource success |
| `/demo` | Demo preference request | Not an immediately confirmed appointment |
| `/trial` | Free-trial evaluation | Does not create a paid Customer Portal account |
| `/checkout?packageId=…&cycle=…` | New paid registration | Purchasable package and valid cycle |
| `/checkout?orderId=…&renewal=true` | Existing-company renewal payment | Authenticated Company Admin for that company |
| `/contact` | Contact / sales lead form | Public |
| `/privacy` | Privacy information | Legal review required for production |
| `/terms` | Terms information | Legal review required for production |
| Unmatched routes | Not-found page | Current router fallback |

Historical `/chooser`, `/prism`, `/kaleido`, and `/human-stories` routes are not active theme entry points. The earlier requirement for legacy redirects is a compatibility requirement, not a verified current router capability; unmatched paths currently use the fallback.

### 4.2 Customer Portal routes

| Route | Purpose | Access |
|---|---|---|
| `/portal/login` | Email/password login | Public login screen |
| `/portal/dashboard` | Account, billing summary, HRMS setup | Both customer roles |
| `/portal/invoices` | Company invoice list and print view | Both customer roles |
| `/portal/subscription` | Subscription details and renewal entry | Both may view; Company Admin may renew |
| `/portal/users` | List and invite users | Company Admin only |

There are no agreed policy configuration, portal-theme, password-reset, or MFA routes.

### 4.3 Header and shell

- GeniusPayHR product logo and tagline on the left.
- Supplied Genius parent-company logo at the right.
- Products → `/modules`; Modules → `/modules/hr`; Pricing → `/pricing`.
- Performance → `/modules#performance`; Compare → `/compare`; Contact → `/contact`.
- Book Demo → `/demo`; Sign Up → `/pricing`; Customer Login → `/portal/login`.
- Desktop navigation appears at the `xl` breakpoint; below it, an accessible hamburger menu provides the same paths.
- Mobile menu closes when a navigation item or conversion link is selected.
- The small “Trusted by 500+ HR Leaders” pill is displayed where sufficient header space is available.
- Public pages use the marketing header/footer and chatbot. Authenticated portal pages use a separate responsive account-navigation shell.

---

## 5. Website design, branding, and content rules

### 5.1 Current presentation

- One default visitor-facing design: Human Stories photography-led composition with the current working Bloom-derived palette.
- No theme chooser, floating switcher, or saved theme-choice requirement.
- `/soft-pink` is a separately scoped comparison using proposed muted rose/blush with navy and green accents. Visiting it does not approve or permanently replace the default palette.
- Supplied artwork is used for GeniusPayHR and the Genius parent-company header logos. Preserve aspect ratio, legibility, and the original artwork.
- Current assets: `public/assets/geniuspayhr-logo-full.png` and `public/assets/genius-logo-mark.png` within the website artifact.
- Use the artifact base path when building asset and page URLs.

### 5.2 Hero typography

The earlier 15–20% heading reduction is superseded. Use the recovered original Bloom hero treatment:

```text
Transform Your
HR Operations
with AI-Powered ERP.
```

- Centered alignment; Outfit, weight 900.
- Responsive heading sizes: 36 / 48 / 60 px at the existing responsive breakpoints.
- Preserve the final period, exact wording, gradient/accent phrase, subheadline, existing photograph, primary trial CTA, and demo CTA.
- Keep the structured chart/dashboard motif as a decorative accent; do not invent business KPI values.
- Fraunces remains the general display-heading typeface; Plus Jakarta Sans is the body typeface.

### 5.3 Palette and photography approval

The current default palette is **working**, not final client-approved branding. The separate softer-pink treatment is **proposed**.

Supplied logos do not by themselves approve a site-wide palette. The later request for a logo-coordinated, less-pink option permits a comparison proposal, not automatic adoption. A replacement hero photograph has not been supplied; retain the existing one rather than inventing a replacement asset.

### 5.4 Visual and editorial requirements

- Colorful, icon-driven, infographic-led public presentation; do not reduce it to a monochrome internal-tool interface.
- Reuse a coherent accent system across modules, cards, charts, badges, and conversion areas.
- Distinct module icon chips, confident typography, meaningful gradients, product visuals, and purposeful motion.
- Human-focused photographs require meaningful alt text and responsive cropping.
- Embedded demo/walkthrough media must use approved product assets; mention of video in copy is not a functioning video.
- Featured package should stand out with a badge and differentiated treatment.
- Footer social icons retain their recognizable platform colors.
- Do not fabricate client logos, testimonials, attributions, counts, endorsements, or ROI claims.
- Approved module wording uses **Recruitment**, **Time & Attendance**, and **Tour and Travel**. Remove the retired wording “ATS,” “Applicant Tracking System,” “AI Resume Screening,” and “Real-time Tracking” from public module copy.
- Final package feature grouping and business copy remain subject to Genius HRTech sign-off.

---

## 6. Homepage requirements

The following checklist consolidates the original homepage blocks and later client overrides. It defines required coverage, not a statement that all blocks currently pass acceptance.

| Original block | Required content / current direction |
|---|---|
| 1. Header/navigation | Supplied product and parent logos, public navigation, trust pill, Book Demo, Sign Up, and Customer Login |
| 2. Hero | Exact three-line tagline, original Bloom typography, Human Stories photograph, subheadline, Start Free Trial, Watch Demo, trust treatment, decorative chart accent |
| 3. Client logo bar | “Powering HR for 500+ Companies Worldwide” and approved client/partner logos; claims/assets require verification |
| 4. Primary metrics | One primary KPI strip, ordered Companies → Resources Managed → Payslips Served → Uptime; unverified new values visibly pending |
| 5. Mid-page banner/carousel | “Empower your workforce to do their best work,” human-focused imagery/gradient, dots and previous/next controls |
| 6. Second primary KPI strip | **Retired. Do not add a duplicate primary metrics band.** |
| 7. Workforce suite | “Everything You Need to Manage Your Workforce,” connected-platform eyebrow, eight module cards, Explore All Modules |
| 8. Interactive explorer | “Explore Our HRMS Modules,” “Powered by AI,” Recruitment / Time & Attendance naming and working exploration links |
| 9. Benefits | “Why Teams Choose GeniusPayHR,” six colorful benefit cards |
| 10. Differentiator banner | “The GeniusPayHR Difference,” competitor checklist and See It In Action CTA |
| 11. Differentiator statistics | Support, countries, rating, and setup-time claims; distinct from the one primary KPI band |
| 12. Packages/pricing | Catalog-driven package rail, billing-cycle controls, featured plan, and correct standard/custom CTAs |
| 13. FAQ | Independent accordion: trial, plan changes, payments, security at minimum; answers must match supported product behavior |
| 14. Integrations | “Connects With Your Favorite Tools”; named logos/content only with approved compatibility claims |
| 15. BD/Operations stories | Explicit pending placeholders until real internal quotations, names, and roles are cleared |
| 16. Insights | Four distinctly color-coded resources/article cards |
| 17. Newsletter banner | Separate subscription input/banner, not merged into article cards |
| 18. Final CTA/contact | Benefits/contact details and Name/Email/Company/Message form; real submission required for production |
| 19. Footer | Brand/tagline, Product / Company / Resources / Legal links, social icons, newsletter input, copyright |

### 6.1 Eight suite cards

1. Employee Management.
2. Smart Payroll.
3. Time & Attendance.
4. Leave Management.
5. Performance & Goals.
6. Recruitment.
7. Analytics & Reports.
8. Tour and Travel.

Tour and Travel is high-level marketing content, not a claim that a travel engine is implemented in this repository.

### 6.2 Claims and pending content

- Resources Managed and Payslips Served require verified values and units.
- Pre-existing Companies/Uptime values and differentiator claims require confirmation before publication as verified business facts.
- Keep `[BD testimonial pending from Genius HRTech]` and `[Operations testimonial pending from Genius HRTech]` until approved replacements exist.
- “One Connected Platform” is working eyebrow copy pending sign-off.
- Benefit copy such as “Save 80% of HR Time” and “Reduce Costs by 60%” requires substantiation; historic inclusion does not prove approval.
- The original integration-logo list includes Slack, QuickBooks, Zoom, Microsoft 365, Google Workspace, Salesforce, Dropbox, and Zapier. Do not treat their appearance as proof of implemented integrations.

### 6.3 Package rail

- Catalog data is shared with pricing and checkout; do not invent frontend prices.
- Four packages fill the available desktop row; when five or more are available, five fit at wide desktop sizes and extras scroll horizontally.
- Current responsive rail uses one visible card on small screens, up to two from 640 px, up to four from 1024 px, and up to five from 1280 px.
- Feature expanders must be keyboard accessible and remain visibly provisional while grouping/content approval is pending.
- A custom tier routes to Contact Sales, never to a zero-price checkout.

Homepage sequence and independent-block completeness require a final audit; current source includes a different pricing placement from the older numbered checklist. This document does not silently certify that ordering discrepancy as resolved.

---

## 7. Website page and feature specifications

### 7.1 Module showcase

- Read module data from `GET /public/modules`; read packages from `GET /public/packages`.
- Support module exploration and persona navigation for HR, CFO, and Compliance Officer.
- Retain Core HR, Payroll, Attendance, Compliance as a key USP, and Performance detail.
- Preserve approved public naming and distinguish broad marketing-suite cards from the API module catalog.
- Production target includes CMS-managed content, feature drill-down, approved video/GIF walkthroughs, and optional pricing-calculator capability.
- Loading/error states must not crash the page or substitute invented catalog facts.

### 7.2 Pricing

- Fetch only publicly listed packages.
- Support monthly, quarterly, and annual cycles using API prices.
- Explain per-employee pricing, package limits, support, trial availability, and included modules.
- Custom enterprise has no purchasable price; show Contact Sales instead of ₹0.
- Purchasable package CTA preserves `packageId` and `cycle` in checkout navigation.
- Server-side catalog/order logic remains authoritative; annual savings or volume discounts must follow approved rules, not unsupported marketing copy.
- Package switching/prorating claims do not establish a working portal upgrade feature.

### 7.3 Comparison

- Compare approved package/module content and substantiated competitor differences.
- Standard packages route to checkout; custom packages route to contact.
- No hardcoded competing prices, fabricated results, or unsupported superiority claims.

### 7.4 Contact and lead capture

- Capture company, contact name, email, phone, and relevant prospect context.
- Submit a consistent Lead payload with the correct entry point.
- Optional context includes industry, employee count, geography, interest module, notes, visitor score, hot-lead triggers, journey, and UTM fields.
- Show success only after successful server capture; preserve entered data on failure.
- Dedicated contact, gated-resource, and chatbot paths must not be confused with a purely decorative form.
- The current homepage contact form and newsletter inputs require wiring/validation review before they can be treated as real submission journeys.

### 7.5 Gated resources

1. Visitor selects a brochure/case study/resource.
2. Capture approved prospect fields.
3. Submit `POST /leads` with `entryPoint: "Gated Content"` and resource context.
4. Release the actual approved file only after successful capture.
5. Failed submission must not unlock material or erase entered data.

**Current prototype:** the resource dialog creates a lead and shows a success state. Actual downloadable-file delivery is not established by that success state and remains a production/content dependency.

### 7.6 Demo booking

1. Capture/create a Lead and retain `leadId`.
2. Load availability from `GET /public/demo-availability`.
3. Select **2–3 preferred slots**, not one final appointment.
4. Submit preferred slots, mode (`online` / `onsite`), and `aiAssisted`.
5. Show **Pending Confirmation**.

Both client and server enforce the selection count. BD/Admin owns final confirmation. Production additionally needs real slot validation, confirmed-status callback/view, notification delivery, reschedule/cancel handling, and reminders at T-24h and T-1h. Geographic/mode detection is a target capability, not implied by the presence of a mode field.

### 7.7 Trial evaluation

- Trial entry is separate from Sign Up.
- Collect email, mobile, company size, industry, and required modules through the onboarding flow.
- Submit trial request, then verify OTP.
- Intended trial duration comes from the package (`trialDays`, typically 7/14/30); the current server defaults to 14 when omitted.
- Prototype OTP is a fixed test value, not real SMS/email delivery.
- Incorrect OTP currently returns `verified: false`, preserving retry.
- Successful prototype verification returns “Provisioned” with an `.example` sandbox address. It is not proof of a provisioned HRMS tenant.
- The trial flow does **not** create Customer Portal login credentials or automatically create a paid account.
- Production requires genuine delivery/verification, scoped trial authentication, provisioning integration, feature-access limits, and guided evaluation.

### 7.8 Chatbot

Required product behavior:

- Persistent assistant in the public marketing shell.
- Product/pricing answers based on canonical catalog/content.
- Need/industry qualification and module recommendations.
- Approved product demo media where relevant.
- Demo/purchase routing and progressive contact capture.
- `POST /leads` with `entryPoint: "Chatbot"` and appropriate conversation summary/context.
- Internal transcript inspection remains Admin-owned.

**Current prototype:** keyword-based canned replies and a basic email-like lead capture, not an LLM-backed assistant. Qualification, structured capture, transcript summarization, trustworthy acknowledgement of failed capture, and real video delivery require further work.

### 7.9 Tracking

- Current route tracking emits non-blocking page-view events with a stable local visitor session identifier.
- Additional funnel/CTA events may carry package, billing cycle, location, outcome, and attribution context.
- The event endpoint acknowledges capture; current backend logging is not a durable analytics warehouse.
- Historical theme identifiers retained in analytics contracts do not authorize restoring a theme chooser.
- Production intent scope includes page journey, dwell time/module interest, scroll/click/heatmap signals, exit intent, return-visitor signals, lawful company enrichment, and UTM attribution.
- Raw clickstream stays in the website tracking pipeline. Intended Lead enrichment sends derived score, hot triggers, summary journey, and attribution to Admin.
- Tracking failures must not block browsing, signup, or payment.
- No internal analytics/BI dashboard belongs in this website. The customer account dashboard is a separate, authorized billing surface.

---

## 8. Paid self-registration and checkout

### 8.1 Entry and meaning

**Sign Up means paid customer registration**, starting at package selection:

```text
Sign Up → Pricing → Package/cycle → Checkout details
→ Simulated successful payment → Customer Portal Dashboard
```

Do not redirect Sign Up into trial onboarding or finish registration on “Sandbox Live!”

### 8.2 Registration fields

| Field | Rule |
|---|---|
| Company name | Required, minimum two characters |
| Contact name | Required, minimum two characters |
| Billing email | Valid email; normalized for account identity; cannot already belong to a portal user |
| Phone | Required by the current checkout form; validate an approved mobile format |
| GSTIN | Optional prototype input; production tax validation requires finance-approved rules |
| Industry | Required selection/value |
| Country | Required; India is the current default |
| State | Required; at least two characters in current validation |
| City | Required; at least two characters |
| Employee count | Required integer ≥1; must fit the selected package limit |
| Password | At least eight characters; prototype/test credentials only |
| Confirm password | Must match; client validation field, not sent as a second stored password |
| Payment gateway | Current API supports `razorpay` only; simulated |

### 8.3 Order and payment behavior

1. Load the selected published package and supported cycle.
2. Prevent direct checkout of custom/priceless packages.
3. Show an employee-count-dependent price preview.
4. Optionally validate a coupon with the API.
5. Create an order with company, contact, account, package, cycle, and employee data.
6. Replace preview totals with server-returned gross, discount, GST, and total.
7. Perform the simulated payment step; clearly say no real charge is made.
8. On first registration-payment success, create company, first Company Admin, subscription dates, and invoice.
9. Return a portal session **only in that first successful registration payment response**.
10. Save that session, clear stale account caches, and navigate to `/portal/dashboard`.

New company HRMS state starts **Under Review**, with no active HRMS URL. Payment does not automatically provision HRMS.

### 8.4 Duplicate and repeat protection

- Creating a new order for an existing portal email returns conflict and advises login/renewal.
- The payment handler rechecks duplicate account identity before account creation.
- Repeated successful payment calls do not create duplicate companies, invoices, or renewal extensions.
- Repeated payment responses and order reads must not reissue a portal token or expose the registration password.
- A lost first-payment session should recover through login, not by repeatedly requesting fresh tokens from a public order read.
- Current prototype idempotency is an in-memory check, not durable or concurrency-safe payment reconciliation.

---

## 9. Customer Portal specifications

### 9.1 Login, session, and logout

- Login with email and password; the current email identity is trimmed and lowercased.
- Invalid credentials return a safe error and do not reveal account existence.
- Session data is currently stored in browser `sessionStorage`.
- Authenticated requests use an opaque bearer token.
- The portal shell validates the account through `/portal/me`; the server returns current user/company information.
- Missing/invalid sessions route back to `/portal/login`.
- Logout clears local session data and account/order query caches.
- A 401 encountered by portal data flows clears the session and returns to login.
- A 403 represents a forbidden capability, not successful access.
- Current logout is client-side; there is no server logout/revocation endpoint and no token expiry in the prototype.

### 9.2 Dashboard

Show:

- Company name and logged-in user/role.
- Package name and billing cycle.
- Computed subscription status.
- Subscription end date.
- Outstanding invoice count (non-Paid invoices).
- HRMS setup status or available HRMS portal link.

Use loading skeletons and actionable retry states. Absence of data must not be represented as a successful “all clear.”

### 9.3 HRMS setup visibility

| State | Customer-facing behavior |
|---|---|
| `Under Review` | Explain that the BD team is reviewing/setting up the HRMS portal |
| `In Progress` | Show setup in progress and retain the explanatory message |
| `Ready` with URL | Offer Open HRMS Portal in a separate tab |
| `Ready` without URL | Explicitly explain that the link is not yet available |

BD completes real setup in **Genius Admin**, outside this repository.

The prototype demonstration is available only to Company Admin when explicitly visiting `/portal/dashboard?dev=1`. Its UI is labelled prototype-only; it advances Under Review → In Progress → Ready and assigns an `.example` URL. It is **not** a working HRMS tenant or a normal customer setup action.

The dev endpoint is currently role-guarded, not environment-disabled. Hiding it in normal navigation is not sufficient production protection; remove or disable it before real launch.

### 9.4 Invoices

- List only the authenticated company's invoices.
- Sort newest first.
- Display invoice identity, issue date, amount, payment status, and View action.
- Support loading, empty, error, and retry states.
- View opens a readable invoice sheet with order, billed company, issue date, subtotal, discount, GST, total, and status.
- Print uses the browser print dialog.
- The sheet explicitly says **“Prototype document, not a GST-compliant invoice.”**
- Browser Print / Save as PDF is not server-generated, finance-approved GST PDF invoicing.

### 9.5 Subscription and renewal

Display package, billing cycle, employee limit, start date, end date, and computed status.

Company Admin renewal:

1. Submit authenticated `POST /portal/subscription/renew`.
2. Server creates an order from that company's existing package, cycle, and employee count.
3. Navigate to `/checkout?orderId=…&renewal=true`.
4. Load and pay the existing order using the Company Admin's authenticated session.
5. Confirm payment and make the updated subscription/invoice available.
6. Do not create a second company or a second first-admin account.

Billing Only may view the subscription but receives a clear renewal-restriction message. The API rejects renewal and renewal-order access/payment from the wrong role or company.

**Current date rule:** renewal adds the cycle's calendar months to the existing end date, including when that date has expired. Production must confirm the intended expired-subscription policy; do not silently claim an extension from payment date.

The prototype does not implement automatic renewal, plan changes, cycle changes, proration, refunds, or cancellation.

### 9.6 Users and invitations

- Company Admin can list their company's users and invite by name, email, and supported role.
- Display Name, Email, Role, and Status.
- An invitation creates status **Invited**.
- No real invitation email is sent.
- A dismissible prototype notice explains the temporary test-login method. This document does not reproduce passwords or real credentials.
- First successful invited-user login changes status to **Active**.
- Duplicate email returns 409; entered data should remain available for correction.
- Successful invitation refreshes the visible user list.
- Billing Only has no Users navigation and direct access is blocked; server endpoints also reject access.
- Edit user, delete user, remove access, change role, resend invitation, and invite expiry are not implemented/agreed workflows.

### 9.7 Company isolation

The server derives company ownership from the authenticated user. Do not trust a browser-supplied company ID to authorize portal access.

Invoice lists, user lists, account/subscription reads, renewal creation, and renewal-order viewing/payment must stay within the authenticated company. This prototype guarantee does not extend to public new-registration order reads; that is a launch hardening gap in Section 16.

---

## 10. End-to-end user journeys

| Journey | Sequence | Successful outcome |
|---|---|---|
| Product research | Home → Modules/persona → Pricing → Compare | Consistent approved information and catalog |
| Contact lead | Contact → validation → lead API | Captured lead; honest success/error feedback |
| Gated resource | Resource → form → lead API → approved asset | Lead captured and real asset released |
| Demo | Contact capture → availability → 2–3 preferences → submit | Pending Confirmation, never invented confirmed slot |
| Trial | Trial → request → OTP → onboarding / sandbox demonstration | Trial evaluation; no paid portal account implied |
| New paid registration | Sign Up → Pricing → Checkout → order → payment | New company/admin/invoice and automatic Customer Portal sign-in |
| Returning customer | Customer Login → authenticate → Dashboard | Own company account |
| Invoice viewing | Portal → Invoices → View → Print | Own invoice, labelled prototype document |
| Renewal | Company Admin → Subscription → Renew → existing-order checkout → payment | Existing subscription extended once; new invoice |
| Billing-only access | Invited user login → dashboard/invoices/subscription | Read access; renewal and Users unavailable |
| User invitation | Company Admin → Users → invite → test login | Invited record becomes Active; no email-delivery claim |
| HRMS handoff | Payment → Under Review → BD setup → Ready + supplied link | Customer visibility; real HRMS provisioning remains external |
| Session recovery | Invalid session / API restart → protected route | Clear local session and login prompt, not a crash |

---

## 11. Business rules and calculations

### 11.1 Catalog and cycles

- Public packages come from the API's `isPubliclyListed` filter.
- Current fixtures provide four tiers, including one custom tier; UI must tolerate future catalog growth.
- Cycles: `monthly`, `quarterly`, `annual`; corresponding month multipliers: 1, 3, 12.
- Cycle-specific prices represent a per-employee, per-month rate for that cycle.
- Employee count is customer-entered, a whole number ≥1, and constrained by the package limit.
- The obsolete fixed 100-employee rule must not be used.

### 11.2 Checkout formula

```text
gross    = package.prices[billingCycle] × employeeCount × cycleMonths
discount = round(gross × couponPercent / 100)
taxable  = gross − discount
gst      = round(taxable × 0.18)
total    = taxable + gst
```

- Discounts and GST currently round to whole rupees.
- All post-creation amounts shown to the user must come from the server.
- The fixed 18% GST model is a prototype simplification, not a complete tax engine.
- Display INR using Indian currency formatting.
- Dates use ISO timestamps internally with customer-friendly Indian locale formatting.

### 11.3 Coupons

Current fixture codes: `WELCOME10` → 10%; `GENIUS20` → 20%; `ANNUAL15` → 15%.

- Trim and uppercase input.
- Unknown code returns `{valid: false, discountPercent: 0, message}` without making checkout unusable.
- Invalid codes are ignored by current order discount calculation.
- The current fixture does not impose annual-only eligibility on `ANNUAL15` solely because of its name.
- Production must define package/cycle eligibility, expiry, stacking, usage limits, and authoritative discount policy.

### 11.4 Subscription dates/status

- New registration starts on successful payment.
- End date adds the selected cycle's calendar months, clamping to the final valid day of the destination month.
- Current status is computed using `ceil((endDate − now) / oneDay)`:
  - Negative: **Expired**.
  - Zero through 30: **Expiring Soon**.
  - Greater than 30: **Active**.
- This day-ceiling rule can delay Expired until the computed value is negative; exact expiry timing needs a production decision.
- Renewal updates the existing company's end date; repeated payment must not extend it again.
- Subscription state and HRMS setup state are independent.

---

## 12. Data model and payload contracts

The OpenAPI contract is authoritative for exact types, required fields, and optional/null semantics. The tables below provide a consolidated domain reference.

### 12.1 Marketing and conversion entities

| Entity | Fields / responsibility |
|---|---|
| Package | `id`, `name`, `tier`, `prices{monthly,quarterly,annual}`, `modules[]`, `employeeLimits`, `trialDays`, `supportLevel`, `isPubliclyListed`, `publicDescription`, `comparisonHighlights[]`, `marketingBadges[]`; Admin-owned, read-only |
| Module | API-published identity, descriptive content, feature/media information, and persona relevance |
| BD availability | `bdOwnerId` and available `start`/`end` slots; Admin-owned |
| Lead input | `company`, `contactName`, `email`, `phone`, `entryPoint`; optional geography, industry, employee count, module, notes, score, hot triggers, journey, UTM attribution |
| Lead response | `leadId`, `status`, `createdAt`; backend identifies source as Website |
| Demo input | `leadId`, `preferredSlots[]`, `mode`, `aiAssisted` |
| Demo response | `demoRequestId`, `leadId`, `status`, `preferredSlots[]`, `createdAt` |
| Trial input | `email`, `mobile`, `companySize`, `industry`, `modulesRequested[]`; optional `leadId`, `companyName`, `trialDays` |
| Trial response | `trialRequestId`, `email`, `otpVerified`, `provisioningStatus`, `trialDays`, `createdAt`, optional/null `sandboxUrl` |
| Order input | `packageId`, `billingCycle`, company/contact/email, gateway, industry/geography, `employeeCount`, write-only `password`; optional lead, phone, GSTIN, coupon |
| Online order response | Order/package/cycle identity; gross/discount/GST/total; gateway/transaction/status; invoice reference; company/email/count/date; nullable company/session linkage |
| Tracking event | `sessionId`, `eventType`, `page`; optional module/scroll, UTM, historical theme/variant, location/outcome/mode, company size/industry, package/cycle |

### 12.2 Customer Portal entities

| Entity | Fields |
|---|---|
| Company | `companyId`, `name`, `industry`, `country`, `state`, `city`, `employeeCount`, `packageId`, `packageName`, `billingCycle`, `startDate`, `endDate`, `status`, `hrmsSetupStatus`, nullable `hrmsPortalUrl` |
| Portal user | `userId`, `companyId`, `name`, `email`, `role`, `status`; password excluded from public responses |
| Portal account | `{user, company}` |
| Portal login/session response | `{token, user, company}`; test bearer session, not production auth |
| Invoice | `invoiceId`, `orderId`, `companyId`, `gross`, `discount`, `gst`, `total`, `status`, `issuedAt` |
| Renewal response | `{orderId}` for the created existing-company order |
| Invite input | `{name, email, role}` |

Registration password is transient internal prototype order data and is deleted from that order after account creation. It is not serialized in order/user responses.

### 12.3 Intended production/local domain records

The original website scope also requires richer records, not all currently persisted:

- **VisitorSession:** session/cookie identity, lawful company match, UTMs, first/last seen, returning flag.
- **PageEvent:** page/module, entered/exited timestamps, scroll depth, click signals.
- **ChatbotConversation:** conversation/session/lead linkage, transcript, recommended modules, demo-pushed state, captured fields.
- **TrialSignup:** request/email/mobile, OTP state, onboarding details, sandbox/provisioning state.
- **OnlineOrder:** local payment mirror and Admin subscription linkage.
- **CMS page/module content:** approved headline/body/media/comparison content.

These target entities must not be mistaken for existing durable database tables.

### 12.4 Production Admin exchange

- Read published package/module data, prices, limits, trial rules, and BD availability.
- Originate Lead, Demo request, Trial request, and confirmed payment/order events.
- Intended payment event includes order and lead/client identity, package/cycle/coupon, gross/discount/GST/total, gateway transaction, status, and invoice reference.
- Admin owns subscription creation/reconciliation and internal lifecycle records.
- Production Admin writes use backend-held authentication and append-only semantics as agreed.
- `POST /orders/webhook` is an intended **Admin integration destination**, not an implemented local inbound payment-webhook route in this prototype.

---

## 13. API inventory, validation, and errors

### 13.1 Current endpoint inventory

Paths below are relative to the API service's `/api` prefix. For example, `/portal/me` is accessed through `/api/portal/me`; use the project's routed client/base-path helpers, not a hardcoded development host.

| Method | Path | Purpose | Current authorization |
|---|---|---|---|
| GET | `/healthz` | Liveness | Public |
| GET | `/public/packages` | Published catalog | Public |
| GET | `/public/modules` | Module catalog | Public |
| GET | `/public/demo-availability` | Available demo preferences | Public |
| POST | `/public/coupons/validate` | Coupon feedback | Public |
| POST | `/leads` | Lead capture | Public prototype |
| POST | `/demo-requests` | 2–3 preferences / Pending Confirmation | Public prototype |
| POST | `/trial-requests` | Create trial request | Public prototype |
| POST | `/trial-requests/verify-otp` | Verify test OTP | Public prototype |
| POST | `/orders` | Create paid-registration order | Public prototype |
| POST | `/orders/{orderId}/pay` | Simulated payment | Public for new registration; own Company Admin for renewal |
| GET | `/orders/{orderId}` | Read order | Public for new registration; own Company Admin for renewal |
| POST | `/portal/login` | Customer login | Email/password |
| GET | `/portal/me` | Current user/company | Bearer; own company |
| GET | `/portal/invoices` | Invoice list | Bearer; own company |
| GET | `/portal/subscription` | Subscription details | Bearer; own company |
| POST | `/portal/subscription/renew` | Create renewal order | Own Company Admin |
| GET | `/portal/users` | User list | Own Company Admin |
| POST | `/portal/users/invite` | Invite user | Own Company Admin |
| POST | `/portal/dev/hrms-status` | Demonstration setup transition | Company Admin; prototype-only |
| POST | `/track/events` | Event acknowledgement/logging | Public prototype |

### 13.2 Validation and response rules

- Generated Zod schemas validate write inputs and serialize declared output shapes.
- Client-side checks improve UX but do not replace server validation.
- Most validation failures return **400** with `{error: string}`.
- Missing package/order/trial records currently return **404**.
- Invalid portal credentials or missing/invalid bearer session return **401**.
- Wrong role/company for protected operations returns **403**.
- Duplicate portal email returns **409**.
- Lead, demo, trial, order, renewal, and invitation creation use **201** where implemented.
- Tracking returns **202** with `{accepted: true}`.
- Unknown coupon is **200** with structured invalid feedback, not a transport failure.
- Incorrect trial OTP is currently **200** with `verified: false`; unknown trial is **404**. These supersede the old blanket 400 description.
- Demo request count outside 2–3 is **400**.
- Custom-tier order is **400**; unknown package is currently **404**, not the historical 400.
- Registration password and internal records must not leak through schema serialization.

### 13.3 Client behavior on errors

- Preserve form input and provide an actionable message.
- Do not display success on failed mutation.
- Keep submit buttons disabled while pending to reduce accidental duplicate actions.
- Show skeletons while loading; distinguish unavailable data from empty results.
- Do not render ₹0 or a purchasable CTA as a fallback for unavailable prices.
- Clear account-specific caches on login/logout and when changing identity.
- Refresh/invalidate affected company, invoice, subscription, and user data after successful mutations.
- Separate unauthorized login recovery from forbidden-role feedback.

---

## 14. Architecture and implementation reference

### 14.1 Current structure

```text
Public Selling Website                 Customer Portal
(React/Vite marketing routes)          (same frontend, protected routes)
                  \                   /
             Generated React Query API client
                          |
                    Express API gateway
                          |
        Mock catalog + in-memory conversion/account stores
                          |
          Production target: Genius Admin + approved services
```

- Frontend: React, TypeScript, Vite, wouter, Tailwind, shared UI components, React Query.
- Forms: React Hook Form with client Zod validation.
- Backend: Express 5, generated Zod contracts, structured request logging.
- API contract/codegen: OpenAPI and Orval.
- Current runtime data: in-memory mock catalog, leads/trials/orders, companies/users/invoices/sessions.
- Repository database tooling exists, but the current mock business flows do not persist those records in a database.
- Do not replace an existing external Admin database or create a competing operational system without explicit approval.

### 14.2 Key locations

| Location | Purpose |
|---|---|
| `artifacts/selling-website/src/App.tsx` | Public and portal routing |
| `artifacts/selling-website/src/pages/` | Marketing, lead, trial, and checkout pages |
| `artifacts/selling-website/src/pages/portal/` | Portal shell, auth helpers, dashboard, invoices, subscription, users |
| `artifacts/selling-website/src/components/layout/` | Marketing header/footer and chatbot |
| `artifacts/selling-website/src/index.css` | Working default tokens, typography, responsive rail, proposed soft-pink tokens |
| `artifacts/selling-website/public/assets/` | Supplied logos and public assets |
| `artifacts/api-server/src/routes/public.ts` | Catalog/availability/coupon APIs |
| `artifacts/api-server/src/routes/conversions.ts` | Leads, demo, trial, order/payment, tracking |
| `artifacts/api-server/src/routes/portal.ts` | Customer account and role-guarded APIs |
| `artifacts/api-server/src/lib/mockData.ts` | Mock Admin catalog and coupons |
| `artifacts/api-server/src/lib/portalData.ts` | Prototype company/user/invoice/session state |
| `lib/api-spec/openapi.yaml` | Authoritative API schema |
| `lib/api-client-react/` | Generated frontend API client/hooks |
| `lib/api-zod/` | Generated API validation/types |

### 14.3 Development commands

```sh
# Frontend
pnpm --filter @workspace/selling-website run dev

# API
pnpm --filter @workspace/api-server run dev

# Contract regeneration after an OpenAPI change
pnpm --filter @workspace/api-spec run codegen

# Type checking and build
pnpm run typecheck
pnpm run build

# Existing website tests
pnpm --filter @workspace/selling-website run test
pnpm --filter @workspace/selling-website run test:e2e
```

Use the existing managed artifact workflows and their injected port/base-path settings. Do not hardcode localhost URLs into browser-visible code.

**Important:** restarting the API loses prototype records and sessions. Do not restart it casually during a customer-journey demonstration. Frontend restart does not by itself reset the separate API store.

---

## 15. Security, privacy, accessibility, and quality requirements

### 15.1 Production security

- Durable, appropriately secured account/session storage; hashed passwords or approved identity service.
- Token/session expiry, logout/revocation, brute-force protections, and rate limits.
- Strict server-side company/role authorization on every protected operation.
- Protect new-registration order/payment reads as well as renewal records.
- Real provider-confirmed payments, verified webhooks, durable idempotency, and replay/concurrency protection.
- Never expose backend Admin credentials or provider secrets in frontend bundles, documents, analytics, or logs.
- PCI-compliant tokenized/hosted payment handling; do not collect/store card secrets locally.
- Remove fixed test OTP/invitation credentials and disable dev status mutation for production.
- Sanitize and minimize captured personal information; prevent sensitive logging.
- Review consent, retention, legal notices, and lawful company enrichment/attribution.

### 15.2 Accessibility and responsiveness

- WCAG AA on forms/CTAs; target WCAG 2.2 AA across the experience.
- Mobile-first parity down to 375 px, including checkout and portal.
- Keyboard-operable menus, feature expanders, dialogs, accordions, and horizontal package navigation.
- Labelled fields, visible focus, meaningful alt text, readable contrast, and announced errors.
- Respect reduced-motion preferences.
- Responsive portal navigation and readable invoice/user tables.
- Support the latest two versions of Chrome, Edge, Firefox, and Safari.

### 15.3 Performance and SEO

- Marketing LCP target: **under 2.5 seconds**.
- Checkout interactive target: **under 3 seconds**.
- Production marketing pages require prerendering/SSR and route-specific title, description, canonical, and Open Graph metadata.
- Optimize supplied/approved media without changing artwork or inventing content.
- Ensure stable layout and legible loading/error states.
- These are measurement targets, not benchmarks established by document consolidation.

---

## 16. Prototype limitations and production requirements

| Area | Current prototype / known gap | Required production destination |
|---|---|---|
| Catalog/Admin integration | Mock Admin fixtures | Approved real read API and authenticated backend-originated conversion exchange |
| Persistence | Business state and sessions reset on API restart | Durable transactional records, backups, reconciliation |
| Portal auth | Plaintext test-password checks; opaque in-memory bearer token; no expiry/revocation endpoint | Approved secure identity/session design |
| OTP | Fixed test verification, no real delivery | Delivery, expiry, attempt limits, resend controls, secure verification |
| Trial provisioning | “Provisioned” response and `.example` address | Real provisioning/service contract and account/access limits |
| HRMS setup | Customer status display; role-guarded dev status endpoint and placeholder URL | Admin/BD-owned status sync and real link; dev mutation disabled |
| Payments | Button-triggered simulated success, no actual charge | Razorpay primary, Stripe secondary if approved; signed provider confirmation |
| Payment safety | Sequential in-memory repeat guard | Durable idempotency, race protection, failed/pending/retry/reconciliation handling |
| New-registration orders | Public order reads/pay simulation | Ownership protection and safe payment/account recovery |
| Renewal | Existing end date extended; no plan/cycle changes | Approved expiry policy and secure reconciliation |
| Tax/invoices | Flat 18% GST, printable prototype sheet | Finance-approved tax rules, GST-compliant PDF and receipt delivery |
| Invitations | User created, test login method, no email | Secure expiring invite and delivery; account lifecycle controls if approved |
| Demo | 2–3 preferences → Pending Confirmation; mock availability | Actual slot validation, status callback, confirmation/reminders/reschedule/cancel |
| Resources | Lead capture and dialog success | Real approved files and reliable gated delivery |
| Newsletter | UI inputs; no established persistence/delivery | Approved subscription capture, consent, and mailing integration |
| Homepage contact | Presentational form requires wiring review | Validated durable lead submission and honest feedback |
| Chatbot | Canned keyword replies/basic capture | Approved LLM/content grounding, qualification/media/context, reliable lead acknowledgement |
| Tracking | Non-blocking events, backend logging | Approved durable event pipeline and intent summaries for Admin |
| SEO/performance | SPA prototype; targets not certified here | Production rendering/metadata and measured budgets |
| Content/branding | Supplied logos; working/default and proposed palettes; pending claims/content | Client-approved palette, imagery, business copy, metrics, testimonials |
| Homepage/legacy parity | Required-block/order and legacy redirect audit outstanding | Agreed complete homepage sequence and safe legacy behavior |

Real portal emails, production authentication, password recovery, MFA, and GST PDF invoices remain outside the bounded delivered portal prototype. If launch needs them, scope and approve that work explicitly rather than treating it as silently included or complete.

---

## 17. Outstanding approvals and integration decisions

### 17.1 Client/content inputs

1. Final default brand/product color values, or explicit approval/adoption of the separate soft-pink proposal.
2. Approved replacement hero image, if the current photograph is to change.
3. Approved package feature grouping and final commercial descriptions.
4. Verified KPI counts/units and approval of existing Companies/Uptime and differentiator claims.
5. Cleared BD and Operations testimonials with real names/roles.
6. Final workforce-suite eyebrow and module/resource copy.
7. Approved client/integration logos, real resource downloads, and demo videos.
8. Approved contact details, legal documents, newsletter consent, and factual marketing claims.

### 17.2 Technical/business decisions

1. Production Admin endpoints, authentication, ownership model, and callback/webhook agreement.
2. Production account persistence/authentication and the relationship between portal accounts and Admin client/subscription records.
3. Genuine trial provisioning owner, service, SLA, trial duration/access rules.
4. Razorpay setup and whether international Stripe support is required.
5. India-only launch versus future currencies/tax regimes.
6. Renewal policy for expired subscriptions and exact status/expiry semantics.
7. Coupon eligibility/expiry/stacking and PEPM/tier/volume pricing policy.
8. Production invoice legal/tax fields and numbering/delivery.
9. Approved chatbot provider, product grounding, and escalation behavior.
10. Newsletter/resource delivery and tracking consent/retention.
11. Final homepage ordering/independent-block audit and legacy-route compatibility.

These are unresolved inputs or launch decisions, not authorization to invent missing assets or build excluded Admin functionality.

---

## 18. Acceptance criteria and traceability

The checkboxes are a release-verification checklist, not a claim of tests executed while writing this document.

### 18.1 Website and branding

- [ ] All public routes load with working navigation and usable mobile menus.
- [ ] Supplied GeniusPayHR and Genius parent logos load without cropping, distortion, overlap, or pending placeholders.
- [ ] Hero has the exact tagline/final period and restored typography.
- [ ] Default design is direct at `/`; no chooser/switcher is reintroduced.
- [ ] Soft-pink proposal remains separately scoped until approved.
- [ ] Homepage blocks, independent FAQ/newsletter/banner sections, and approved ordering pass a full audit.
- [ ] Only one primary KPI strip exists; pending metrics/testimonials remain honest.
- [ ] Retired module terminology is absent and factual claims are approved.
- [ ] Package rail handles four, five, and extra cards, including keyboard use.

### 18.2 Catalog, leads, demo, trial

- [ ] Visible plan/module/availability values come from the canonical API.
- [ ] Custom packages never display ₹0 or enter self-serve checkout.
- [ ] Monthly/quarterly/annual selections preserve valid package/cycle navigation.
- [ ] Contact/gated-resource/chatbot capture submits correct entry-point payloads.
- [ ] Failed capture does not claim success, clear input, or release gated assets.
- [ ] Demo UI selects 2–3 slots; server rejects other counts.
- [ ] Demo success says Pending Confirmation, not a finalized appointment.
- [ ] Trial supports successful/incorrect/unknown-request OTP cases correctly.
- [ ] Trial evaluation does not create or promise a paid Customer Portal login.
- [ ] Tracking failure never interrupts browsing or conversion.

### 18.3 Registration and financial calculations

- [ ] Required company/account fields validate; employee count is integer ≥1 and within plan limit.
- [ ] Password confirmation matches and no password is exposed in returned data.
- [ ] Server uses actual employee count and correct 1/3/12-month multipliers.
- [ ] Discount, GST, and total equal server figures on screen.
- [ ] Valid/invalid coupon handling is clear and does not block valid checkout.
- [ ] Existing email produces a conflict and a login/renewal recovery path.
- [ ] First successful registration payment creates company/admin/invoice exactly once.
- [ ] Only that first registration success returns an auto-login session.
- [ ] Completion reaches `/portal/dashboard`, not trial “Sandbox Live!”
- [ ] Repeat payment/read cannot leak session credentials or duplicate records.

### 18.4 Portal and authorization

- [ ] Valid/invalid login, direct protected navigation, logout, and 401 recovery work.
- [ ] Both roles see their own dashboard, invoices, and subscription details.
- [ ] Billing Only cannot list/invite users or initiate/pay renewal, including API bypass.
- [ ] Another company's data and renewal order cannot be read or mutated.
- [ ] Company Admin can invite either supported role; duplicate invitation is rejected.
- [ ] Invitation notice honestly states no real email is sent.
- [ ] Invited user first login changes status to Active.
- [ ] Invoice view/print preserves values and displays the prototype disclaimer.
- [ ] Renewal reuses the company, extends the end date once, and adds one invoice.
- [ ] Updated company/subscription/invoice/user data becomes visible after mutations and navigation.
- [ ] HRMS setup starts Under Review; normal customer UI cannot self-provision a tenant.
- [ ] Dev setup controls are explicitly labelled and gated; real launch disables the endpoint.
- [ ] Ready without URL is handled safely; placeholder URL is never called a real provisioned tenant.
- [ ] Policy Configuration and Client Portal Theme Management are absent.

### 18.5 Production and non-functional gates

- [ ] Contract regeneration/type checking/build pass with no consumer drift.
- [ ] Payment, identity, persistence, and Admin integrations are approved and verified.
- [ ] Test credentials/OTP, dev mutations, and insecure public order capabilities are removed/hardened.
- [ ] 375/768/1440 px layouts and supported browsers pass.
- [ ] Keyboard/contrast/error accessibility passes the agreed AA standard.
- [ ] LCP/checkout timing and SEO rendering/metadata are measured and pass.
- [ ] Legal, privacy, tax/invoice, content, and branding approvals are recorded.
- [ ] No excluded Admin scope or unsupported “working integration” claims are introduced.

### 18.6 Requirement traceability

| ID | Requirement family | Final sections | Source / verification |
|---|---|---|---|
| WEB-01 | Standalone marketing and ownership boundary | 2, 14 | Original website PRD; architecture review |
| WEB-02 | Complete routing and CTA semantics | 4, 8, 10 | Original routes + later paid-signup direction; route/journey checks |
| WEB-03 | Homepage content and section coverage | 5–6 | Expanded homepage checklist + later feedback; content/DOM audit |
| WEB-04 | Current branding/typography and separate proposal | 5, 17, 20 | Later client directions and merged artwork; responsive visual checks |
| WEB-05 | Modules/packages/comparison | 7.1–7.3, 11 | Website/catalog contract; data/CTA checks |
| WEB-06 | Lead/resource/chatbot capture | 7.4–7.5, 7.8 | Website lead shapes; success/failure journeys |
| WEB-07 | Demo semantics and BD ownership | 7.6, 13 | Both prior PRDs; selection/API checks |
| WEB-08 | Trial/OTP/provisioning boundary | 7.7, 13, 16 | Website + current contract; OTP cases |
| WEB-09 | Tracking without internal BI | 7.9, 12–13 | Prior intent scope + current events; payload review |
| BILL-01 | Paid registration and auto-login | 8, 10 | Bounded portal scope; payment-to-dashboard journey |
| BILL-02 | Counts/cycles/coupons/GST | 11, 13 | Current order contract/source; server/client totals |
| PORTAL-01 | Account shell/session/recovery | 9.1, 13 | Portal implementation; login/logout/direct-route checks |
| PORTAL-02 | Company isolation and role matrix | 3, 9.7 | Portal scope/current guards; cross-company/role checks |
| PORTAL-03 | Invoices and printable disclaimer | 9.4 | Bounded prototype scope; list/view/print checks |
| PORTAL-04 | Renewal and idempotency | 8.4, 9.5, 11.4 | Existing-order/payment implementation; renewal/repeat checks |
| PORTAL-05 | Users/invitations | 9.6 | Bounded roles/current API; invite/login/duplicate checks |
| PORTAL-06 | BD-owned HRMS setup | 2, 9.3 | Explicit ownership direction; state/link/dev isolation |
| API-01 | Contract-first inventory and validation | 12–14 | Integration PRD + current OpenAPI; regeneration/HTTP checks |
| NFR-01 | Security/performance/SEO/accessibility | 15–16 | Original launch targets; measured production audit |
| SCOPE-01 | Exclusions, limitations, missing approvals | 2.4, 16–17 | Agreed prototype boundaries; scope/readiness review |

No requirement is complete solely because the backend has an endpoint or the frontend displays a control. The visible journey, request/response contract, permissions, state updates, and failure behavior must all satisfy the applicable criteria.

---

## 19. Handover and release checklist

### 19.1 Documentation handover

- Use this file as the primary combined website/portal reference.
- Treat the two earlier documents as historical sources, not competing implementation instructions.
- Use OpenAPI for exact API details; keep this document aligned when an approved scope/contract change occurs.
- Keep production gaps and pending client inputs explicit.
- Do not record secrets, personal customer data, or working login credentials in project documentation.

### 19.2 Prototype demonstration

- Explain that payments are simulated and no real charge occurs.
- Use test company/contact information and test-only passwords.
- Demonstrate paid registration, returning login, both roles, invoice print, renewal, and HRMS status separately from trial.
- Explain that an API restart resets the test records and sessions.
- Do not claim delivery of invitation emails, a compliant tax PDF, live LLM assistance, or a real HRMS tenant.

### 19.3 Production release

1. Resolve and approve required inputs in Section 17.
2. Implement/approve launch services and hardening in Sections 15–16.
3. Run the relevant acceptance checks, including paid registration/renewal and role/company isolation.
4. Record client/content/legal/finance approvals and integration ownership.
5. Build and publish the approved version; preview changes are not automatically a live release.

This document-only consolidation does not change or certify the running/published application.

---

## 20. Resolution of superseded requirements

| Historical instruction | Current consolidated interpretation |
|---|---|
| Three selectable public themes with saved choice | Removed review mechanism; one default homepage, separate soft-pink comparison only |
| Bloom palette treated as finally approved | Current default is working; later less-pink proposal is not final approval |
| Reduce hero type by 15–20% | Superseded by restoring original Bloom typography |
| Parent-company logo pending / synthetic product header mark | Supplied actual product and parent logos used in the header |
| Exactly three pricing cards | API-driven rail; current four packages, responsive capacity for more |
| Fixed 100 employees for gross | Actual validated customer employee count |
| Only monthly/annual cycles | Monthly/quarterly/annual |
| No customer authentication/sidebar | Still true for anonymous marketing/internal Admin; later approved Customer Portal has its own auth and shell |
| All endpoints unauthenticated | Marketing mocks remain public; portal and renewal operations are company/role guarded |
| Sign Up means trial activation | Sign Up means paid registration; trial stays separate |
| Payment completion ends only at generic invoice/sandbox | New registration auto-signs into Customer Portal Dashboard |
| No invoice UI | Bounded portal includes printable prototype invoice; compliant GST PDF remains excluded |
| Unknown/wrong OTP always 400 | Current unknown trial is 404; incorrect OTP is 200 with `verified: false` |
| Unknown package always 400 | Current unknown package is 404; custom package is 400 |
| Duplicate KPI bands / fabricated quantified testimonials | One primary KPI band; verified claims and pending real testimonials |
| Website owns completed HRMS setup | BD owns real setup in separate Genius Admin; this portal displays status/link |
| “No dashboard” applies to every page | No internal BI/Admin dashboard; approved customer billing/account dashboard is in scope |
| Legacy theme redirects already complete | Historical compatibility expectation; current router falls back to not-found unless explicit redirects are added |

**End of consolidated specification.**