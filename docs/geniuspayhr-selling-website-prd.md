# GeniusPayHR Selling Website — Master Functional PRD

> **Historical reference:** The current combined website and Customer Portal specification is [GeniusPayHR — Final Website and Customer Portal Specification](geniuspayhr-website-and-customer-portal-final.md). Use that document for consolidated current scope, later overrides, portal behavior, and production gaps.

**Master status:** Authoritative consolidated specification  
**Product:** GeniusPayHR Public Selling Website and Lead Conversion Platform  
**Audience:** Product, design, engineering, QA, marketing, BD/Ops, and Admin integration owners  
**Consolidated:** September 15, 2026

## How to use this document

This master PRD preserves the complete expanded client website PRD and the complete integration-scope PRD. Requirements in Parts I and II are normative except where the Final Theme Decision addendum supersedes them. Part III preserves the superseded three-theme review extension for historical traceability; it is not the production theme specification. Part IV provides traceability.

### Source hierarchy and conflict rules

1. The expanded July 17, 2026 client PRD in Part I is authoritative for product scope, the literal 19-block homepage order, visual/content requirements, ownership boundaries, user journeys, local entities, Admin payload shapes, measurable non-functional requirements, and prototype build order.
2. The July 22, 2026 integration PRD in Part II is authoritative for the current contract-first prototype API, generated hooks/Zod validation, endpoint behavior, status codes, prototype calculations, and integration acceptance criteria.
3. The earlier July 17 source is the baseline predecessor. Its requirements remain represented in the expanded source; the expanded source adds the client's explicit colorful, infographic-led direction and literal homepage checklist rather than removing baseline functionality.
4. Part III adds the approved Prism Core, Kaleido Bloom, and Human Stories routes and parity rules. It may change presentation by theme, but it may not remove, reorder, rename away, or functionally weaken any requirement in Parts I or II.
5. Where prototype and production requirements differ, the prototype behavior in Part II is the current acceptance contract; the production target in Part I remains the required launch destination. Such differences must be tracked explicitly rather than silently blended.
6. The GeniusPayHR Selling Website — Theme Finalization & Client Feedback Implementation log dated 22 September 2026 has highest precedence for the final theme, theme-choice removal, and content it directly addresses. Its Final Theme Decision addendum below supersedes conflicting directions in Parts I and III; unrelated product and integration requirements remain in force.

---

# Part I — Complete Client Product and Visual Requirements

The following expanded source is preserved verbatim so every mandatory block and journey remains implementation-testable.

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

**Home (`/`) — required section checklist, per the client's reference design.** The prior build dropped roughly half of these — treat this as a literal checklist, not inspiration; every numbered block below must exist on the page, in this order, before this counts as done:

1. **Header/nav** — logo, Products/Modules/Pricing/Performance/Compare/Contact links, a small trust pill badge ("Trusted by 500+ HR Leaders"), "Book Demo" (outline) + "Sign Up" (filled) buttons.
2. **Hero** — exact tagline “Transform Your HR Operations with AI-Powered ERP.”, with a preferred break after “Transform Your”; Bloom-led energy and color on the Human Stories photography-led layout, heading roughly 15–20% smaller than its review version, and a Bloom-colored Prism Core chart/dashboard motif as an accent rather than a full Prism hero. Preserve the subheadline and dual CTA (**Start Free Trial** + **Watch Demo**) and existing trust treatment. Do not invent KPI figures in decorative graphics.
3. **Client logo bar** — "Powering HR for 500+ Companies Worldwide" + a row of partner/client logos.
4. **Primary metrics strip** directly under the logos — the only primary KPI band; Bloom palette tokens only, with Companies, Resources Managed, Payslips Served, Uptime in that order. Retain existing published values, leave new counts visibly pending, and obtain verified counts/units from Kanchan before publication.
5. **Mid-page photo/gradient banner** — "Empower your workforce to do their best work", a human-centric image or gradient panel, rendered as a small carousel (dots + prev/next arrows) even if it only has 1–2 slides for the prototype.
6. **Retired by September 22, 2026 review:** no second KPI band. Keep only the primary metrics strip in #4; this is a deliberate override of the earlier two-strip reference.
7. **"Everything You Need to Manage Your Workforce" / formerly "Complete HR Suite"** — broad connected-platform eyebrow, 8-card module grid (Employee Management, Smart Payroll, Time & Attendance, Leave Management, Performance & Goals, Recruitment, Analytics & Reports, Tour and Travel). Recruitment replaces “Recruitment and ATS”; Tour and Travel replaces “Compliance and Security” with a high-level travel-workflow summary, not a claim the module is built. Each card has its own Bloom-colored icon chip and an "Explore All Modules" link below the grid.
8. **"Explore Our HRMS Modules"** — eyebrow "Powered by AI", interactive module explorer labeled Recruitment and Time & Attendance. Remove “ATS”, “Applicant Tracking System”, “AI Resume Screening”, and “Real-time Tracking” wording site-wide, including suite cards, module directory, and persona pages. Other module content and working links remain.
9. **"Why Teams Choose GeniusPayHR"** — eyebrow "Why Choose Us", 6-card colorful benefit grid (AI-Powered Automation, Save 80% of HR Time, Enterprise-Grade Security, Reduce Costs by 60%, Built for Every Team Size, Real-Time Analytics).
10. **"The GeniusPayHR Difference"** — dark differentiator banner with a checklist against competitors (no implementation fees, dedicated account manager, etc.) and a "See It In Action" CTA.
11. **Differentiator stat strip** — 24/7 (Expert Support), 45+ (Countries), 4.9/5 (Rating), <24h (Setup Time) — directly under #10, distinct from the earlier stats bands.
12. **Pricing** — eyebrow "Simple, Transparent Pricing", monthly/annual toggle, 3 cards (Starter / Professional / Enterprise-Custom) with the middle plan visually highlighted (gradient border/background + "Most Popular" badge).
13. **FAQ accordion** — at minimum: "Is there a free trial?", "Can I change plans later?", "What payment methods do you accept?", "Is my data secure?"
14. **"Connects With Your Favorite Tools"** — eyebrow "Seamless Integrations", logo grid with labels (Slack, QuickBooks, Zoom, Microsoft 365, Google Workspace, Salesforce, Dropbox, Zapier).
15. **Business Development and Operations stories** — data-driven testimonials attributed only to real BD and Operations colleagues once the internal Genius HRTech team supplies cleared quotations, names, and roles. Until then, explicitly label both placeholders “[BD testimonial pending from Genius HRTech]” and “[Operations testimonial pending from Genius HRTech]”; never fabricate endorsements, names, or ROI claims.

**September review content handoff:** Confirm the preferred replacement eyebrow (currently “One Connected Platform” pending sign-off), verified values/units for Resources Managed and Payslips Served, whether the pre-existing Companies and Uptime values remain approved, and BD/Operations quote text plus names/roles. New counters intentionally show “To be confirmed” and testimonial cards explicitly mark pending copy until those inputs are supplied. Every visitor sees the finalized Human Stories/Bloom hybrid directly at `/`; no saved theme choice or alternate theme routes exist. The 22 September finalization feedback takes precedence over earlier checklist and gradient guidance wherever they conflict.
16. **"Stay Ahead with HR Insights"** — eyebrow "Resources & Insights", 4 color-coded newsletter/article cards, each a distinct gradient/accent (not a repeated template).
17. **Newsletter subscribe banner** — separate dark banner with an email input + subscribe button — distinct from #16, which is article cards, not a signup form.
18. **Final CTA + contact section** — dark background; left side: headline + 2–3 benefit rows with icons (Phone, Email, Live Chat) and their contact details; right side: a "Send Us a Message" form (Name, Email, Company, Message, Send button).
19. **Footer** — logo + tagline, link columns (Product, Solutions/Company, Resources, Legal), social icons, a small newsletter input, copyright bar.



### 4.2 Authentication & shell
- No internal login/session model (unlike Admin). Public pages are unauthenticated.
- Trial signups get a lightweight JWT-based session scoped only to their sandbox/onboarding flow — not related to Admin's `sessionStorage` role model.
- No sidebar/internal shell — this is a public marketing site with a standard header/nav + footer.

## 5. Cross-Cutting Conventions

### 5.1 Visual system — CLIENT DIRECTION: colorful, icon-driven, infographic-led

**This overrides any single-blue, minimal, monochrome treatment.** An earlier prototype pass came back close to Admin's own restrained internal-tool palette (one blue, mostly grayscale, quiet icons) — the client has explicitly said that reads as too plain for a public selling site and wants the maximalist, colorful, infographic/video-forward direction instead. Keep GeniusPayHR's brand blue as the primary anchor (buttons, links, logo) but the marketing site as a whole should feel vibrant and multi-hued, not single-tone.

**Palette — assign a distinct accent per module/section, not one accent for everything:**

| Role | Value | Used for |
|---|---|---|
| Brand Blue (primary) | `#2563EB` | Logo, primary CTAs, links |
| Core HR — Indigo | `#4F46E5` | Core HR icon chip, related stat |
| Payroll — Green | `#16A34A` | Payroll icon chip, related stat |
| Attendance — Red/Coral | `#DC2626` | Attendance icon chip |
| Compliance — Purple | `#7C3AED` | Compliance icon chip (still the flagged USP) |
| Performance — Teal | `#0D9488` | Performance icon chip |
| Recruitment/Onboarding — Orange | `#EA580C` | Additional module chips |
| Warning/Highlight | `#F59E0B` | Badges, "Most Popular" ribbons |
| Dark Text | `#0F172A` | Body copy |
| Light Background | `#F8FAFC` | Section base |

Every feature/module card gets its **own** colored icon badge (a filled or soft-tinted circle behind the icon, not a uniform gray or single-blue treatment across all cards) — this is the single biggest visual difference the client is reacting to.

**Gradients:** use multi-color gradients (blue → purple → pink/orange) for at least: the hero background wash, the top stats/KPI band, and the primary conversion banner — not flat single-color blocks.

**Infographics & data-driven visuals (required, not optional):**
- Hero includes a live-feeling product mockup/dashboard preview (animated bar chart, KPI tiles, colorful status pills) — not just a headline + two buttons.
- A colorful KPI/stats band (e.g., Customers, Employees Managed, Countries, Uptime) using a gradient background with large numbers in mixed accent colors, not a single blue strip.
- A "Why Choose Us" grid where every card has its own colored icon.
- A testimonial/case-study card showing hard numbers (e.g., "75% faster payroll", "3.4x ROI") as colorful inline stat callouts, not plain text quotes.
- A trust bar of client/partner logos.
- A newsletter/resources section with distinctly color-coded cards (each card a different gradient/accent, not a repeated template).

**Video & motion:**
- Hero and/or module-showcase area should support embedded product demo video or an animated GIF-style walkthrough, per the original docx spec (§6.1 in the companion admin scope) — this was under-delivered in the plain pass and needs to be visibly present, not just technically supported.
- Purposeful scroll-reveals and hover micro-interactions on cards; keep motion orchestrated (a few deliberate moments) rather than absent entirely.

**Pricing cards:** the featured/recommended plan should stand out with a gradient border or gradient card background and a "Most Popular" badge — not all three plans in identical flat white cards.

**Typography:** keep a confident, larger display scale for headlines (as in the reference), with color used *within* headlines (e.g., mixed-color word treatment, like "Transform Your **HR Operations**" with the accent phrase in gradient or a contrasting hue) rather than single-color headline text throughout.

- Branding: GeniusPayHR logo, tagline "Streamline • Simplify • Succeed".
- This is still one product/brand — colorful does not mean inconsistent. Reuse the same 6–8 accent colors everywhere (icon chips, stat numbers, badges) rather than introducing new ad hoc colors per section.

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


---

# Part II — Complete Contract-First Integration Requirements

The following integration scope is preserved verbatim because it defines the current prototype API behavior and acceptance contract.

# PRD — GeniusPayHR Selling Website: Integration Scope

**Version:** 1.0 · **Date:** 22 July 2026 · **Status:** Prototype (mock Admin backend)

This document covers **only the integration surface** between the public Selling Website (frontend) and the API Server (acting as the gateway to the GeniusPayHR Admin system). Visual/content scope is covered in the main Selling Website PRD.

---

## 1. Goals and Non-Goals

### 1.1 Goals
- Provide a single, contract-first API surface (OpenAPI) through which the Selling Website reads Admin-published data (packages, modules, demo slots) and writes conversion events (leads, demo requests, trial signups, orders).
- Guarantee that every visible price, plan, and demo slot originates from the Admin side of the contract — no hardcoded catalog data in the frontend.
- Support the four conversion funnels end-to-end: **Lead capture → Demo booking**, **Trial signup with OTP**, **Checkout with coupon + GST + payment**, and **Contact/lead forms**.
- Capture anonymous visitor analytics (page views) with a fire-and-forget event endpoint.
- Keep the integration contract production-shaped: payloads, status codes, and field names must not change when the mock Admin backend is replaced by the real one.

### 1.2 Non-Goals
- Real payment gateway integration (payment is simulated in test mode).
- Real SMS/OTP delivery (OTP is mocked; `123456` always verifies).
- Persistence — all Admin-side data is in-memory; restarts reset state.
- Authentication/authorization — all endpoints are public (prototype scope).
- Admin UI, CRM sync, email notifications, invoicing PDFs, webhooks.
- Multi-currency or non-Indian tax regimes (INR + 18% GST only).

---

## 2. Architecture

```
┌────────────────────────┐        ┌─────────────────────────┐       ┌──────────────────┐
│ Selling Website (SPA)  │  HTTPS │ API Server (Express 5)  │  (in- │  Mock Admin Data │
│ React + Vite + wouter  │ ─────▶ │ /public/*  /leads       │ proc) │  in-memory store │
│ Generated React hooks  │        │ /orders /track/events   │ ────▶ │  (mockData.ts)   │
└────────────────────────┘        └─────────────────────────┘       └──────────────────┘
```

- **Contract-first:** `lib/api-spec/openapi.yaml` is the source of truth. Code generation produces:
  - `lib/api-client-react` — typed React Query hooks used by the frontend (`useGetPackages`, `useCreateOrder`, etc.). The frontend never hand-writes fetch calls.
  - `lib/api-zod` — Zod schemas used by the API server for request validation.
- **Routing:** the SPA runs under the artifact base path; all API calls use the generated client's base URL (never root-relative `/api/...`).
- **Backend:** Express 5 routers — `routes/public.ts` (read endpoints + coupon validation) and `routes/conversions.ts` (write endpoints). Structured logging via `req.log` (pino).
- **State:** in-memory maps for leads, demo requests, trial requests, and orders; catalog data from `mockData.ts`. IDs are server-generated.
- **Analytics session:** frontend generates a `sessionId` stored in `localStorage`; sent with every tracking event.

---

## 3. Integration Flows

### 3.1 Read flows (Admin → Website)
1. **Packages/pricing** — `GET /public/packages`: 4 tiers (incl. a `custom` tier with no purchasable prices). Powers Home pricing, /pricing, /compare, /checkout.
2. **Modules** — `GET /public/modules`: 5 modules (Compliance flagged as USP). Powers module showcases.
3. **Demo availability** — `GET /public/demo-availability`: open BD slots for the demo booking calendar.

### 3.2 Lead → Demo booking
1. Visitor submits contact details → `POST /leads` → returns `leadId`.
2. Frontend loads `GET /public/demo-availability`; visitor selects **2–3 slots**.
3. `POST /demo-requests` with `leadId` + `preferredSlots[]` → demo enters "Pending Confirmation" in Admin.

### 3.3 Trial signup with OTP
1. Visitor submits trial form → `POST /trial-requests` → returns `trialRequestId`; mock OTP "sent" to mobile.
2. Visitor enters OTP → `POST /trial-requests/verify-otp` with `trialRequestId` + `otp`.
3. On success, trial is pushed to the Admin BD pipeline; frontend shows confirmation.

### 3.4 Checkout / Order
1. Visitor arrives at `/checkout?packageId=...&cycle=monthly|annual` (custom-tier plans never reach checkout — they route to Contact Sales).
2. Optional coupon → `POST /public/coupons/validate` → discount % or a structured "not valid" response.
3. `POST /orders` → server computes gross, discount, GST (18%), and total; returns `orderId` + line-item breakdown. Client-side totals are display-only; server figures are authoritative.
4. `POST /orders/{orderId}/pay` → simulated gateway success; order marked paid, invoice reference generated.
5. `GET /orders/{orderId}` → order/invoice status for the confirmation screen.

### 3.5 Visitor tracking
- On every route change, frontend fires `POST /track/events` (page-view + `sessionId`), non-blocking; failures are silently ignored on the client.

---

## 4. Business Logic

| Rule | Detail |
|---|---|
| Pricing tiers | 4 packages; tier `custom` has no prices and is **never purchasable** — CTA must route to `/contact`, and ₹0 must never render. |
| Billing cycles | `monthly` and `annual`; annual is discounted at the package level (prices come from Admin data). |
| Order gross | `perEmployeePrice × 100 employees × months` (flat 100-employee assumption, prototype only; months = 1 or 12). |
| Coupons | `WELCOME10` (10%), `GENIUS20` (20%), `ANNUAL15` (15%). Discount applied to gross before tax. |
| GST | 18%, computed **server-side** on the post-discount taxable amount; rounded to whole rupees. |
| Total | `taxable + gst`. Server response is the single source of truth for all amounts shown. |
| Demo slots | Requests must include **2–3** preferred slots; slots come only from `GET /public/demo-availability`. |
| OTP | Mocked; only `123456` verifies. Wrong OTP returns an error without invalidating the trial request. |
| Payment | `POST /orders/{id}/pay` always succeeds (test mode) and transitions the order to paid + generates an invoice record. |
| Tracking | Fire-and-forget; server accepts and returns quickly; no PII beyond what the visitor submits in forms. |

---

## 5. Validation

### 5.1 Server-side (authoritative; Zod from the OpenAPI contract)
- Every write endpoint validates its body against the generated Zod schema; failures return **400** with the parser error message.
- `POST /demo-requests`: rejects with 400 unless `preferredSlots` length is 2–3 ("Please select 2 to 3 preferred slots.").
- `POST /orders`: rejects custom-tier/priceless packages with 400 ("Custom enterprise plans are handled via Contact Sales."); rejects unknown `packageId` and invalid `cycle`.
- `POST /public/coupons/validate`: unknown code → structured `{ valid: false, message }` (not a 4xx) so the UI can render inline feedback.
- `POST /trial-requests/verify-otp`: unknown `trialRequestId` or wrong OTP → 400 with a user-safe message.
- `GET /orders/{orderId}`: unknown ID → 404.

### 5.2 Client-side (UX layer; never a substitute for server checks)
- Required-field, email-format, and 10-digit Indian mobile checks before submit.
- Demo booking submit button disabled until ≥2 slots are selected (max 3 enforced in the picker).
- Coupon feedback rendered inline from the validate response; invalid coupons never block checkout.
- Checkout unreachable without `packageId` + `cycle` query params; custom tiers filtered out of all "Get Started" CTAs (Home, Pricing, Compare).

---

## 6. Detailed Scope (Endpoint Inventory)

| # | Endpoint | Method | Purpose | Consumer hook |
|---|---|---|---|---|
| 1 | `/healthz` | GET | Liveness check | — |
| 2 | `/public/packages` | GET | Published packages + prices | `useGetPackages` |
| 3 | `/public/modules` | GET | Module showcase content | `useGetModules` |
| 4 | `/public/demo-availability` | GET | Open BD demo slots | `useGetDemoAvailability` |
| 5 | `/public/coupons/validate` | POST | Coupon check → discount % | `useValidateCoupon` |
| 6 | `/leads` | POST | Create lead from any entry point | `useCreateLead` |
| 7 | `/demo-requests` | POST | Book 2–3 preferred demo slots | `useCreateDemoRequest` |
| 8 | `/trial-requests` | POST | Trial signup → BD pipeline | `useCreateTrialRequest` |
| 9 | `/trial-requests/verify-otp` | POST | Verify mock OTP (123456) | `useVerifyTrialOtp` |
| 10 | `/orders` | POST | Create order w/ GST computation | `useCreateOrder` |
| 11 | `/orders/{orderId}/pay` | POST | Simulate payment success | `usePayOrder` |
| 12 | `/orders/{orderId}` | GET | Order / invoice status | `useGetOrder` |
| 13 | `/track/events` | POST | Anonymous page-view tracking | `useTrackEvent` |

Also in scope: OpenAPI spec maintenance, client/Zod codegen pipeline, request logging, and error-shape consistency (`{ error: string }` for 4xx). Out of scope: everything in §1.2.

---

## 7. Acceptance Criteria

### 7.1 Catalog reads (packages, modules, demo availability)
- [ ] All plan cards, comparison tables, and module showcases render exclusively from API data; no catalog values hardcoded in the frontend.
- [ ] `GET /public/packages` returns 4 packages; exactly one has tier `custom` with no prices.
- [ ] While loading, skeletons render; on API failure, the section degrades gracefully (no crash, no ₹0).

### 7.2 Lead capture
- [ ] Valid submission returns 201 with a `leadId`; the ID is retained for the follow-on demo request.
- [ ] Missing/invalid fields return 400 and the form shows an actionable message without losing user input.

### 7.3 Demo booking
- [ ] Slots shown come only from `GET /public/demo-availability`.
- [ ] Submit is disabled with fewer than 2 selected slots; the picker caps selection at 3.
- [ ] Server independently rejects <2 or >3 slots with 400 even if the client is bypassed.
- [ ] Successful booking returns a confirmation state ("Pending Confirmation").

### 7.4 Trial signup + OTP
- [ ] Trial form submission returns a `trialRequestId` and advances the wizard to OTP entry.
- [ ] OTP `123456` verifies and shows success; any other OTP shows an inline error and allows retry.
- [ ] Verify calls with an unknown `trialRequestId` return 400, not a crash.

### 7.5 Coupon validation
- [ ] `WELCOME10`, `GENIUS20`, `ANNUAL15` return `valid: true` with 10/20/15% respectively.
- [ ] Any other code returns `valid: false` with a friendly message; checkout remains usable.
- [ ] Applied discount visibly updates the order summary before order creation.

### 7.6 Order creation & totals
- [ ] `POST /orders` computes gross = per-employee price × 100 × months; discount, 18% GST, and total match server math exactly on screen.
- [ ] Order creation for a custom-tier package returns 400 with the Contact Sales message; the UI never offers this path.
- [ ] Every amount displayed post-creation comes from the server response, not client math.

### 7.7 Payment & confirmation
- [ ] `POST /orders/{id}/pay` transitions the order to paid and returns invoice details.
- [ ] Confirmation screen fetches `GET /orders/{id}` and shows paid status + invoice reference.
- [ ] Unknown order IDs return 404 and the UI shows a not-found state.

### 7.8 CTA routing (integration-critical)
- [ ] On Home, Pricing, and Compare: custom-tier plans route to `/contact` ("Contact Sales"); all purchasable plans route to `/checkout?packageId=...&cycle=...` with both params present.
- [ ] `₹0` never renders anywhere for any plan/cycle combination.

### 7.9 Visitor tracking
- [ ] A page-view event fires on every route change with a stable `sessionId` from `localStorage`.
- [ ] Tracking failures never surface to the user or block navigation.

### 7.10 Contract integrity
- [ ] Frontend uses only generated hooks; API server validates only via generated Zod schemas.
- [ ] Regenerating from `openapi.yaml` produces zero drift (typecheck passes across frontend and server).
- [ ] All 4xx responses use the `{ error: string }` shape (except coupon validation's `{ valid, message }` contract).


---

# Part III — Approved Three-Theme Extension and Consolidated Clarifications

**SUPERSEDED as of 22 September 2026 — see the new 'Final Theme Decision' addendum below. The three-theme chooser described in this Part was a review-phase mechanism only and has been removed from the production build.** The historical requirements below are retained only to document that earlier review, not as current implementation instructions.

## 1. Theme entry routes

- `/` displays the saved theme homepage; without a valid saved theme it displays the chooser.
- `/chooser` displays all approved themes.
- `/prism` activates Prism Core and displays its homepage.
- `/kaleido` activates Kaleido Bloom and displays its homepage.
- `/human-stories` activates Human Stories and displays its homepage.
- Theme selection persists under `localStorage` key `genius-theme`; valid values are `prism`, `kaleido`, and `human`.
- Shared routes retain the active theme.

## 2. Non-negotiable theme parity

- Each theme must implement the literal 19-block homepage checklist in Part I §4.1, in the prescribed order.
- Corresponding pages must contain exactly the same canonical content, package/module data, forms, links, validation, API calls, business rules, analytics events, and outcomes.
- A theme may change layout, typography, imagery, color, motion, card geometry, and visual hierarchy. It may not collapse two required blocks into one, omit a block, alter the user journey, or introduce theme-specific business behavior.
- Header and Footer remain blocks 1 and 19 of the checklist even when implemented through the global layout.
- FAQ, the separate mid-page carousel, the dedicated newsletter banner, and the final contact section are independent required blocks.

## 3. Theme personalities

- **Prism Core:** structured, precise, enterprise-focused, with strong hierarchy, restrained motion, and high information density.
- **Kaleido Bloom:** energetic, layered, colorful, infographic-forward, and expressive without reducing readability.
- **Human Stories:** warm, editorial, people-focused, and professional, using approved Indian workplace photography, meaningful alt text, responsive crops, optimized formats, and no critical text embedded in imagery.
- All themes must retain the multi-accent module semantics and colorful/icon-driven public-selling-site character required by Part I §5.1. Prism's restraint must not become monochrome; Human Stories' warmth must not remove infographics; Kaleido's expression must not obscure conversion clarity.

## 4. Demo semantics clarification

- Demo booking is a preference request, not an instant confirmed appointment.
- The visitor must select 2–3 preferred slots sourced only from `GET /public/demo-availability`.
- The client disables submit below 2 selections and caps selection at 3; the server independently rejects any other count.
- `POST /demo-requests` creates a record with status **Pending Confirmation**.
- The immediate success UI confirms receipt and Pending Confirmation status; it must not claim that any selected date/time is finalized.
- Admin/BD owns final slot confirmation. The website owns a client-facing status view and callback/webhook integration for confirmed details.
- Confirmation notification, reschedule/cancel links, and reminders at T-24h and T-1h remain required as defined in Part I §6.4.

## 5. Trial semantics clarification

- Trial uses email plus mobile OTP and a lightweight JWT session scoped only to sandbox/onboarding.
- The onboarding wizard captures company size, industry, and required modules.
- Trial validity derives from package `trialDays` (7/14/30 days); the UI must show the applicable validity and feature-access model.
- Sandbox provisioning is triggered by this project; provisioning status is pushed to Admin's BD pipeline.
- Prototype OTP `123456` and in-memory state are acceptable only under Part II's prototype boundaries. They must not be exposed in production.

## 6. Gated resource and lead capture clarification

- Resources include gated brochures and case studies, not only ungated article cards.
- A gated download progressively captures approved prospect fields, creates a Lead through `POST /leads`, tags `entryPoint` appropriately, and releases the resource only after successful capture.
- Contact forms, gated resources, and chatbot capture all use the exact Lead payload shape in Part I §8.
- Failed submission preserves entered data and does not falsely unlock gated material.

## 7. Chatbot scope clarification

- The persistent chatbot answers from the same canonical product/package content used by the website.
- It qualifies need and industry, recommends modules, surfaces relevant demo video, and routes qualified visitors toward demo or purchase.
- Conversational capture posts `entryPoint: "Chatbot"` to `POST /leads`.
- Transcript summary, recommended modules, demo-pushed state, and captured fields are included for Admin Lead detail; this website does not build the internal transcript viewer.

## 8. Visitor-intent tracking clarification

- Track anonymous session, page journey, module interest, time per module, scroll depth, click/heatmap signals, exit intent, return visitor, IP/company enrichment where lawful, and UTM attribution.
- Raw clickstream remains local to the website tracking pipeline.
- Only the derived visitor score, hot-lead triggers, summarized page journey, and UTM dimensions are transmitted in the Lead payload.
- Tracking and enrichment failures never block browsing or conversion.
- The website emits events but contains no internal analytics/BI dashboard.

## 9. Admin ownership and integration boundary

- Genius Admin owns package/pricing authoring, BD availability, final demo scheduling, trial/lifecycle tracking, subscription creation, and internal lead/demo/BD/subscription management.
- The Selling Website reads published catalog and availability data and originates append-only conversion records through the agreed API.
- The Selling Website must not recreate Admin queues, pipelines, package editors, subscription management, or BI dashboards.
- Production writes are API-key authenticated and append-only as specified in Part I; the current public, unauthenticated mock API remains a prototype exception explicitly documented in Part II.
- The companion Admin extension remains outside this repository and must be coordinated through its contract, not rebuilt here.

## 10. Production launch requirements retained from source

- Marketing-page LCP must be under 2.5 seconds.
- Checkout must become interactive in under 3 seconds.
- Marketing pages must be pre-rendered or server-rendered and include clean route-specific meta and Open Graph tags.
- Full responsive parity is required down to 375px.
- Support the latest two versions of Chrome, Edge, Firefox, and Safari.
- Forms and CTAs must meet WCAG AA; the broader implementation target is WCAG 2.2 AA.
- Checkout must use tokenized PCI-compliant payment handling.
- Public production APIs must be rate-limited and API-key gated where the Admin contract requires it.

## 11. Current prototype-versus-production register

| Area | Current prototype contract | Required production destination |
|---|---|---|
| Admin data | In-memory mock Admin data | Durable Admin-backed records and published catalog |
| Authentication | Public prototype endpoints | API-key authenticated append-only Admin writes |
| OTP | Fixed `123456` | Real delivery, expiry, resend cooldown, attempt limits, and secure verification |
| Payment | Simulated pay endpoint | Razorpay primary / Stripe secondary with server-confirmed webhook reconciliation |
| Demo | 2–3 preferences → Pending Confirmation | Same semantics plus Admin callback/status, notifications, reschedule/cancel, reminders |
| Checkout calculation | 100-employee prototype assumption, monthly/annual | Approved PEPM/tier/volume rules with server-authoritative totals and all supported cycles |
| Invoice | Prototype invoice reference | GST-aware PDF invoice and receipt email |
| Analytics | Fire-and-forget page events | Full intent summary and Admin-consumable conversion analytics without a website dashboard |
| Newsletter/resources | UI content and incomplete submission | Persistent subscription and gated-resource lead flow |
| SEO | SPA prototype | Pre-rendered/SSR pages meeting measurable NFRs |

---

## Final Theme Decision — 22 September 2026

**Production decision:** One visitor-facing theme only. The homepage at `/` renders the final presentation directly. The three-theme chooser, floating switcher, saved `genius-theme` preference, and standalone Prism Core, Kaleido Bloom, and Human Stories theme-activation routes were only review mechanisms and have been removed. Legacy theme URLs redirect client-side to `/` rather than activating variants.

**Base:** Human Stories defines the site-wide layout, photography-led composition, image treatment, and editorial tone, including shared pages. **Palette override:** every site-owned color token in this final presentation is from the Kaleido Bloom palette, not the native warm Human Stories palette; do not mix the two. The primary KPI strip likewise uses Bloom tokens exclusively.

**Hero exception:** The hero uses Bloom as its primary visual treatment—energetic color and composition on the Human Stories photographic base. Reduce the former hero heading size by approximately 15–20%, and adapt the structured chart/dashboard motif from the former Prism Core hero as a decorative Bloom-colored accent, not a pasted Prism hero. The headline must read exactly “Transform Your HR Operations with AI-Powered ERP.”, preferably wrapping after “Transform Your” where space allows. Retain the photograph and working conversion CTAs.

**Content rules:** One primary KPI band only, ordered Companies, Resources Managed, Payslips Served, Uptime; the existing unrelated differentiator statistics are not a second primary KPI band. Recruitment replaces Recruitment and ATS, Tour and Travel replaces Compliance and Security in the suite, and public module copy omits “ATS”, “Applicant Tracking System”, “AI Resume Screening”, and “Real-time Tracking”. Business Development and Operations testimonials remain clearly marked as pending until the internal team supplies approved quotes and real attributions. Do not invent metrics or endorsements.

---

# Part IV — Requirements Traceability Matrix

| ID | Requirement group | Authoritative source | Master location | Verification |
|---|---|---|---|---|
| PRD-GOAL-01 | Standalone public selling site and conversion funnel | Part I §§1–2 | Part I §§1–2 | Architecture and journey review |
| PRD-OWN-01 | Admin owns internal management, catalog authoring, final scheduling, lifecycle/subscriptions, BI | Part I §§1, 2.2, 6, 8–9 | Part I + Part III §9 | Boundary/API review |
| PRD-IA-01 | Full public route map and persistent chatbot | Part I §4.1 | Part I §4.1 + Final Theme Decision (supersedes Part III §1 theme routes) | Route inventory |
| PRD-HOME-01 | Literal homepage blocks, subject to final review's single KPI strip and content overrides | Part I §4.1 items 1–19 | Part I §4.1 + Final Theme Decision | DOM/content checklist for final homepage |
| PRD-VIS-01 | Human Stories photographic layout with Bloom palette and hybrid hero | Part I §5.1 | Final Theme Decision supersedes conflicting visual directions | Visual review at target viewports |
| PRD-DATA-01 | INR, ISO storage dates, required-field conventions | Part I §5.2 | Part I §5.2 | Unit/form review |
| PRD-TECH-01 | React/Vite frontend, API backend, JWT trial session, Razorpay/Stripe, LLM chatbot, first-party tracking | Part I §5.3 | Part I §5.3 | Architecture review |
| PRD-MOD-01 | Interactive module/persona showcase with CMS media and read-only Admin data | Part I §6.1 | Part I §6.1 | Module/persona journeys |
| PRD-PRICE-01 | PEPM/tier/custom pricing, cycles, coupons, volume discount, checkout GST | Part I §6.2; Part II §§3–7 | Parts I–II | Catalog/checkout contract tests |
| PRD-INTENT-01 | Session, journey, heatmap, dwell, exit, enrichment, UTM, progressive capture, score/triggers | Part I §6.3 | Part I §6.3 + Part III §8 | Tracking payload review |
| PRD-DEMO-01 | 2–3 real preferred slots resulting in Pending Confirmation | Part I §6.4; Part II §§3.2, 4–7 | Parts I–II + Part III §4 | Client and server validation tests |
| PRD-DEMO-02 | Admin callback/status, confirmation notifications, reschedule/cancel, T-24h/T-1h reminders | Part I §6.4 | Part I §6.4 + Part III §4 | Integration journey review |
| PRD-TRIAL-01 | Email/mobile OTP, onboarding, provisioning, package-derived validity, guided access | Part I §6.5 | Part I §6.5 + Part III §5 | Trial journey tests |
| PRD-CHECK-01 | Plan→company→payment, UPI/cards/net banking, GST, PDF invoice, Admin webhook | Part I §6.6 | Part I §6.6; Part II §§3.4, 7 | Order/payment contract tests |
| PRD-LEAD-01 | Contact, gated resource, and chatbot use one exact Lead shape with entry point | Part I §§6.7, 8 | Part I + Part III §§6–7 | Payload/entry-point tests |
| PRD-CHAT-01 | Product Q&A, recommendation, video, qualification, conversion, transcript summary | Part I §6.8 | Part I §6.8 + Part III §7 | Conversation scenario review |
| PRD-AN-01 | Website emits events but renders no BI dashboard | Part I §6.9 | Part I §6.9 + Part III §8 | Surface and event audit |
| PRD-MODEL-01 | Visitor, page, chatbot, trial, order, and CMS entity shapes | Part I §7 | Part I §7 | Schema review |
| PRD-SHAPE-01 | Exact Package, Availability, Lead, Demo, Trial, and Order payload shapes | Part I §8 | Part I §8; Part II §6 | OpenAPI/codegen drift check |
| PRD-API-01 | Contract-first endpoint inventory and generated clients/Zod | Part II §§2, 6 | Part II §§2, 6 | Codegen/typecheck |
| PRD-VALID-01 | Authoritative server and client UX validation rules | Part II §5 | Part II §5 | API/form tests |
| PRD-NFR-01 | LCP <2.5s; checkout interactive <3s | Part I §10 | Part I §10 + Part III §10 | Performance measurement |
| PRD-NFR-02 | Pre-rendered/SSR marketing pages with meta/OG | Part I §10 | Part I §10 + Part III §10 | Build/crawl inspection |
| PRD-NFR-03 | Full parity to 375px and latest two major browsers | Part I §10 | Part I §10 + Part III §10 | Responsive/browser matrix |
| PRD-NFR-04 | PCI tokenization, rate limits, API-key gating, WCAG AA | Part I §10 | Part I §10 + Part III §10 | Security/accessibility review |
| PRD-THEME-01 | One final Human Stories/Bloom hybrid; no chooser or switcher | 22 September 2026 finalization feedback | Final Theme Decision addendum; Part III superseded | Root/legacy route and DOM inspection, mobile/desktop visual review |
| PRD-PROT-01 | Explicit prototype exceptions and production destination | Part II §1.2 | Part III §11 | Launch readiness review |

## Traceability completion rule

A requirement may be marked complete only when its authoritative source text remains represented, its master location is implemented without contradiction, and the stated verification method passes. General summaries do not supersede detailed source requirements.
