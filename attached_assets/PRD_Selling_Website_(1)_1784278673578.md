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
2. **Hero** — mixed-color gradient headline ("Transform Your HR Operations with AI-Powered ERP"), subheadline, dual CTA (**Start Free Trial** + **Watch Demo** — not just one CTA), small trust badges under the CTAs (e.g., "SOC 2 Compliant", "99.9% Uptime SLA"). Right side: an animated dashboard mockup with live-feeling KPI tiles, a mini bar/line chart, and a floating notification-style card (e.g., a small "+12%" callout chip).
3. **Client logo bar** — "Powering HR for 500+ Companies Worldwide" + a row of partner/client logos.
4. **Quick stats row** directly under the logos — 4 figures (Companies, Employees Managed, Countries Served, Uptime).
5. **Mid-page photo/gradient banner** — "Empower your workforce to do their best work", a human-centric image or gradient panel, rendered as a small carousel (dots + prev/next arrows) even if it only has 1–2 slides for the prototype.
6. **Gradient KPI band** — a second, more visually bold stats strip (blue→purple→pink→orange gradient background) repeating/expanding the same figures in large mixed-color numerals — this is deliberately a *second, punchier* stats moment, not a duplicate to be merged with #4.
7. **"Everything You Need to Manage Your Workforce"** — eyebrow "Complete HR Suite", 8-card module grid (Employee Management, Smart Payroll, Time & Attendance, Leave Management, Performance & Goals, Recruitment & ATS, Analytics & Reports, Compliance & Security), each card its own colored icon chip, "Explore All Modules" link below the grid.
8. **"Explore Our HRMS Modules"** — eyebrow "Powered by AI", interactive two-pane explorer: left a clickable list of modules (colored dot per item — Payroll, Time & Attendance, Recruitment & ATS, Performance, Leave, Analytics & Reports, Learning & Development, HR Administration), right a live detail panel for the selected module (e.g., Payroll Management: feature checklist + 3 stat tiles like "80% Time Saved / 15hrs Per Month / 99.8% Accuracy" + a small chart).
9. **"Why Teams Choose GeniusPayHR"** — eyebrow "Why Choose Us", 6-card colorful benefit grid (AI-Powered Automation, Save 80% of HR Time, Enterprise-Grade Security, Reduce Costs by 60%, Built for Every Team Size, Real-Time Analytics).
10. **"The GeniusPayHR Difference"** — dark differentiator banner with a checklist against competitors (no implementation fees, dedicated account manager, etc.) and a "See It In Action" CTA.
11. **Differentiator stat strip** — 24/7 (Expert Support), 45+ (Countries), 4.9/5 (Rating), <24h (Setup Time) — directly under #10, distinct from the earlier stats bands.
12. **Pricing** — eyebrow "Simple, Transparent Pricing", monthly/annual toggle, 3 cards (Starter / Professional / Enterprise-Custom) with the middle plan visually highlighted (gradient border/background + "Most Popular" badge).
13. **FAQ accordion** — at minimum: "Is there a free trial?", "Can I change plans later?", "What payment methods do you accept?", "Is my data secure?"
14. **"Connects With Your Favorite Tools"** — eyebrow "Seamless Integrations", logo grid with labels (Slack, QuickBooks, Zoom, Microsoft 365, Google Workspace, Salesforce, Dropbox, Zapier).
15. **"Trusted by Industry Leaders"** — eyebrow "Customer Success", a testimonial card (avatar, star rating, quote, 2 colorful inline stat callouts like "75% faster" / "3.4x ROI"), a row of client logos below it, and carousel dots.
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
