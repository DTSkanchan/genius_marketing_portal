# PRD — GeniusPayHR Selling Website: Integration Scope

> **Historical reference:** This original prototype scope is consolidated and updated in [GeniusPayHR — Final Website and Customer Portal Specification](geniuspayhr-website-and-customer-portal-final.md), including Customer Portal APIs and superseding business rules.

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
