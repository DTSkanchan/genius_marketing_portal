# PRD — GeniusPayHR Online Selling Website & Lead Conversion Platform

**Product:** GeniusPayHR Public Selling Website (new, standalone project)
**Document version:** 1.0
**Last updated:** July 17, 2026
**Owner:** Kanchan Roy / DreamzTech, for Genius HRTech Limited
**Status:** Prototype build (target: today)
**Build target:** New Replit project — this is **not** part of the existing Genius Admin Portal codebase. It is a separate, standalone application that talks to Genius Admin only over the API contract in §9.

**Sources:** Anirban Bagchi emails (Jul 3 & Jul 6, 2026) · `HRMS_ERP_Product_Showcase.docx` · design reference `https://geniuspayhr-conversi-q5u3.bolt.host/` (Vite + React + TS)
**Companion document:** `PRD_Genius_Admin_Extension.md` — the corresponding changes inside the *existing* Genius Admin Portal repo. Do not build those changes here; they belong in that project.

---

## 1. Executive Summary

The Selling Website is the public, internet-facing entry point for GeniusPayHR. It showcases the product and pricing, tracks visitor intent, and converts anonymous traffic into leads, demo bookings, trial signups, and paying customers — with an AI chatbot assisting at every stage. It is a brand-new codebase, built and deployed independently of the Genius Admin Portal, and integrates with Admin only through a small, well-defined public API (§9). Nothing in Admin is rebuilt here: package data, demo scheduling ownership, trial/lifecycle tracking, and subscription management all remain Admin's responsibility — this project only originates records into them.

## 2. Goals and Non-Goals

### 2.1 Goals
- Ship a fully responsive, SEO-friendly marketing site that stands on its own domain/subdomain.
- Provide a self-serve conversion funnel: Visitor → Lead → Demo/Trial → Paying Client.
- Provide an AI chatbot that guides visitors, shows demo videos, and pushes toward booking or purchase (per Anirban's Jul 6 email).
- Provide a demo-booking flow where the client picks 2–3 preferred slots from real BD availability (sourced from Admin).
- Provide a self-serve checkout with Razorpay/Stripe, GST-aware invoicing.
- Push every conversion event (lead, demo request, trial request, paid order) to Genius Admin via API so BD/Ops work exclusively inside Admin.

### 2.2 Non-Goals
- **No internal lead/demo/BD/subscription management UI.** This project never shows an internal team a queue, pipeline, or dashboard — that's Admin's job.
- **No package/pricing authoring.** Packages are fetched read-only from Admin; this project cannot create or edit a package.
- **No analytics/BI dashboard.** All conversion analytics render inside Admin's Dashboard (see companion doc), not here. This project only *emits* tracking events.
- **No statutory/payroll compliance logic** of any kind.

## 3. Personas

| Persona | Needs | Primary journey |
|---|---|---|
| **Anonymous Visitor** | Understand the product, compare pricing | Home → Modules → Pricing → Compare |
| **Identified Prospect** | Get a specific question answered, download material | Gated content, chatbot, contact form |
| **Demo Seeker** | See the product live before buying | AI-guided chat → Book a Demo (pick 2–3 slots) |
| **Trial User** | Hands-on evaluation | Instant signup → onboarding wizard → sandbox |
| **Buyer** | Purchase directly | Pricing → Checkout → Payment → Invoice |

## 4. Information Architecture

### 4.1 Site map / routes
| Route | Purpose |
|---|---|
| `/` | Home — hero, module highlights, primary CTAs |
| `/modules` | Module-wise interactive showcase (Core HR, Payroll, Attendance, Compliance, Performance) |
| `/modules/:persona` | Persona-based navigation (HR / CFO / Compliance Officer) |
| `/pricing` | Packages & pricing, billing cycle toggle, calculator |
| `/compare` | Comparison vs. competitors |
| `/resources` | Gated brochures / case studies |
| `/demo` | Book a Demo flow |
| `/trial` | Start Free Trial flow |
| `/checkout` | Checkout & payment |
| `/contact` | Contact form |
| `/privacy`, `/terms` | Legal (baseline) |
| Chatbot | Persistent floating widget on every route |

### 4.2 Authentication & shell
- No internal login/session model (unlike Admin). Public pages are unauthenticated.
- Trial signups get a lightweight JWT-based session scoped only to their sandbox/onboarding flow — not related to Admin's `sessionStorage` role model.
- No sidebar/internal shell — this is a public marketing site with a standard header/nav + footer.

## 5. Cross-Cutting Conventions

### 5.1 Visual system
Reuse the GeniusPayHR brand tokens for continuity with Admin, applied to a marketing-forward layout:

| Token | Value |
|---|---|
| Primary Blue | `#2563EB` |
| Dark Text | `#0F172A` |
| Light Background | `#F8FAFC` |
| Success Green | `#16A34A` |
| Warning Yellow | `#F59E0B` |
| Error Red | `#DC2626` |

- Branding: GeniusPayHR logo, tagline "Streamline • Simplify • Succeed".
- Typography: system sans-serif, larger marketing type scale than Admin (hero/display sizes needed).
- Follow the visual language of the shared design reference (`geniuspayhr-conversi-q5u3.bolt.host`) for layout/hero treatment.

### 5.2 Data & validation conventions
- Currency in INR via `Intl.NumberFormat`, ₹ symbol.
- Dates: ISO `YYYY-MM-DD` for storage, locale-friendly display.
- Required fields marked with a red asterisk; client-side validation blocks submit.

### 5.3 Technology stack
- **Frontend:** React + TypeScript (Vite), Tailwind CSS — matches the shared prototype's stack.
- **Backend:** Node.js/Express (or Next.js API routes), JWT for trial-account sessions.
- **Payments:** Razorpay (primary, India), Stripe (secondary/international).
- **Chatbot:** LLM-backed conversational service.
- **Tracking:** first-party lightweight JS SDK for session/page/heatmap events.
- **Data (prototype phase):** static/in-memory mock data mirroring the shapes Admin exposes (see §8), swappable for the real API later.

---

## 6. Module Specifications

### 6.1 Package Showcase (Interactive)
**Purpose:** Module-wise, persona-based interactive showcase.
- Core HR, Payroll, Attendance, Compliance (key USP), Performance Management — each with feature drill-down.
- Persona-based navigation: HR, CFO, Compliance Officer.
- Dynamic CMS-driven content, video/GIF embeds, comparison pages, optional pricing calculator.
- **Data:** consumes `GET /public/packages` and `GET /public/modules` (read-only; see §9). Never edits this data.

### 6.2 Pricing & Subscription Display
- Pricing models: PEPM, tiered slabs, custom enterprise (routes to Contact, not self-serve checkout).
- Billing cycle toggle: Monthly / Quarterly / Annual.
- Coupon codes, volume discounts — validated via `POST /public/coupons/validate`.
- Real-time client-side price calculation; GST computed at checkout time (not here).

### 6.3 Casual Browser Footprint Tracking
**Objective:** capture visitor intent signals before conversion.
- Anonymous session tracking, page journey, scroll/click heatmaps, time-per-module, exit-intent detection.
- IP/company detection (B2B enrichment), return-visitor cookies, UTM campaign tracking.
- Progressive capture: opportunistically ask for mobile/email via gated content or chatbot rather than a hard form wall.
- **Output:** derived visitor score + hot-lead triggers (e.g., "visited Pricing + Compliance") sent to Admin as part of the Lead payload — raw click-stream data stays local, only the summary is transmitted (see §9).

### 6.4 Book a Demo
Implements Anirban's Jul 6 requirement precisely:
1. AI guides the client per their stated need, optionally surfaces a demo video, then pushes toward booking or purchase.
2. Calendar shows real available slots (from `GET /public/demo-availability`); client selects **2–3 preferred slots**.
3. Submission creates a demo request in Admin with status `Pending Confirmation` — this project does **not** finalize the slot; Admin/BD does.

- Location/zone detection for online vs. on-site mode.
- Confirmation via email/WhatsApp/SMS once Admin confirms (triggered from Admin side, not built here — but this project must expose a webhook/callback endpoint to receive the confirmation and update the client-facing status page).
- Reschedule/cancel links, auto reminders (T-24h, T-1h).

### 6.5 Free Trial / Request Trial
- Instant signup: email + mobile OTP.
- Onboarding wizard: company size, industry, modules required.
- Triggers sandbox auto-provisioning (this project owns the provisioning trigger; provisioning status is also pushed to Admin's BD pipeline — see companion doc).
- Trial validity (7/14/30 days, from the package's `trialDays`), feature-limited or full access, guided onboarding walkthrough.

### 6.6 Checkout & Payment
- Checkout: plan selection → company details → payment.
- Payment methods: UPI, Cards, Net Banking via Razorpay/Stripe.
- GST (India) computed and shown before payment.
- Auto invoice + receipt email (PDF) on success.
- On payment-success webhook, `POST /orders/webhook` notifies Admin, which creates the Subscription record (Admin-side responsibility — see companion doc). This project's responsibility ends at confirming payment and generating the invoice.

### 6.7 Lead Capture & Contact
- Entry points: contact forms, gated "download brochure" content, chatbot interaction.
- Client profiling and lead tagging: industry, company size, interest module.
- All captures post to `POST /leads` with a consistent payload shape (see §8) regardless of entry point, tagged with the correct `entryPoint`.

### 6.8 AI-Powered Chatbot
- Answers HRMS product/pricing questions using the same content as 6.1/6.2.
- Recommends modules based on stated industry/need.
- Surfaces a relevant demo video mid-conversation.
- Pushes toward demo booking (6.4) or purchase (6.6) once qualified.
- Captures lead info conversationally → posts to `POST /leads` with `entryPoint: "Chatbot"`.
- Transcript summary + captured fields are included in the payload for Admin's Lead detail panel (Admin renders this; this project does not build a transcript viewer).

### 6.9 Analytics — explicitly out of scope here
This project renders no dashboard. It only emits events (page views, funnel steps, conversions) to its own tracking pipeline, which Admin's Dashboard consumes/aggregates (see companion doc). Do not build any chart/KPI UI in this project.

---

## 7. Local Data Model (this project's own entities)

| Entity | Key fields |
|---|---|
| `VisitorSession` | `{sessionId, cookieId, ipCompanyMatch, utmSource, utmMedium, utmCampaign, firstSeenAt, lastSeenAt, returning}` |
| `PageEvent` | `{sessionId, page, module, enteredAt, exitedAt, scrollDepth, clicks[]}` |
| `ChatbotConversation` | `{conversationId, sessionId, leadId?, transcript[], recommendedModules[], demoPushed, capturedFields{}}` |
| `TrialSignup` | `{trialRequestId, email, mobile, otpVerified, companySize, industry, modulesRequested[], sandboxUrl, provisioningStatus}` |
| `OnlineOrder` (local copy, mirrored to Admin) | `{orderId, leadId, packageId, billingCycle, couponCode, gross, gst, discount, total, gateway, gatewayTxnId, status, invoiceUrl}` |
| `CmsPage` / `CmsModuleContent` | Marketing content — headline, body, media, comparison rows |

## 8. Shapes Consumed From / Sent To Admin (must match exactly)

**Consumed (read-only, from Admin's existing data model):**
- `Package`: `{id, name, tier, prices{monthly,quarterly,annual}, modules[], employeeLimits, trialDays, supportLevel, isPubliclyListed, publicDescription, comparisonHighlights[], marketingBadges[]}`
- `BdAvailability`: `{bdOwnerId, availableSlots[{start,end}]}`

**Sent (writes into Admin's existing entities, via new endpoints — see companion doc §API surface):**
- `Lead` payload: `{company, contactName, email, phone, country, state, city, industry, employeeCount, leadSource: "Website", entryPoint, interestModule, notes, visitorScore, hotLeadTriggers[], pageJourney[], utmSource, utmMedium, utmCampaign}`
- `Demo` request payload: `{leadId, preferredSlots[], mode, aiAssisted}`
- Trial request payload: `{leadId, companySize, industry, modulesRequested[], trialDays}`
- Order webhook payload: `{orderId, leadId/clientId, packageId, billingCycle, couponCode, gross, gst, discount, total, gateway, gatewayTxnId, status, invoiceUrl}`

## 9. Integration Contract (API calls this project makes)

| Method & path | Direction | Purpose |
|---|---|---|
| `GET /public/packages` | Read | Published packages/pricing |
| `GET /public/demo-availability` | Read | Open BD slots |
| `POST /public/coupons/validate` | Read/validate | Coupon check at checkout |
| `POST /leads` | Write | New lead from any entry point |
| `POST /demo-requests` | Write | Preferred slots → `Pending Confirmation` demo |
| `POST /trial-requests` | Write | Trial signup → BD pipeline |
| `POST /orders/webhook` | Write | Payment confirmation → Subscription creation |

All write endpoints are API-key authenticated (not session-based like Admin's internal auth) and append-only.

**For the prototype phase:** if Admin's real API isn't live yet, mock these endpoints locally with fixture data matching the shapes above exactly, so swapping in the real Admin API later requires no payload changes.

## 10. Non-Functional Requirements

| Area | Requirement |
|---|---|
| Performance | LCP < 2.5s on marketing pages; checkout flow interactive under 3s |
| SEO | Pre-rendered/SSR marketing pages, clean meta/OG tags |
| Responsiveness | Mobile-first, full parity down to 375px |
| Security | PCI-compliant checkout (tokenized payment); public API calls rate-limited, API-key gated |
| Accessibility | WCAG AA on forms and CTAs |
| Browser support | Latest two versions of Chrome, Edge, Firefox, Safari |

## 11. Open Questions
1. Sandbox auto-provisioning infra and SLA — owned by this project or a separate provisioning service?
2. Custom-enterprise pricing: Contact-only, or a scoped "request quote" flow inside this project?
3. Chatbot LLM vendor/hosting?
4. India-only for v1, or multi-currency from day one?

## 12. Replit Agent Build Order (Prototype — build in this order)
1. Marketing shell: Home, Module Showcase, Pricing (mock `Package` data matching §8 shape exactly), Compare page.
2. Lead Capture + Contact form + gated brochure flow → `POST /leads` (mocked).
3. Book a Demo: calendar UI with mock `BdAvailability`, 2–3 slot selection, submit as `Pending Confirmation`.
4. Free Trial signup UI (OTP mocked), onboarding wizard.
5. Checkout UI (Razorpay/Stripe test mode), invoice preview, GST calculation.
6. Chatbot widget (rule-based or lightweight LLM stub) with video-guided demo push.
7. Visitor tracking SDK stub (event logging only; heatmap rendering not needed for prototype).
