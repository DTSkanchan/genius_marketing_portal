# Replit Agent prompts S1 to S5: switch the website and portal from the mock to the real Genius Admin API

Source of truth: `docs/WebsiteCustomerPortal/API_REFERENCE.md` (attach it to Replit, or paste it into the project as `docs/admin-api-reference.md` first).
Run the prompts in order. Paste one at a time, wait for the report, then send me the report.
Before S1: set these Replit Secrets (never in code or chat): `ADMIN_API_KEY` (the website key), `ADMIN_BASE_URL` (the reachable API URL ending in /api/WebsiteCustomerPortal), `ADMIN_MODE` (`mock` or `real`).

Important contract differences from the old mock (all in the API reference):
- Pricing is by employee BAND per cycle (not rate x employees x months). Amounts are whole-rupee integers.
- Billing cycle is an integer: 0 monthly, 1 quarterly, 3 annual. No half-yearly.
- The portal session is returned only on the FIRST completion of a new registration (A10).
- A12 has a fifth status, UnderReview.

---

## S1. Contract and gateway adapter (no UI changes)

**Goal.** Existing project: change only what is listed. Make the Express gateway able to talk to the real Genius Admin API, with the mock kept as a fallback, switched by one environment variable.

**Scope**
The browser-facing `/api/*` routes and their response shapes must stay backward-compatible in S1 so no page changes. Translate real-Admin shapes to the existing browser shapes inside the gateway adapter, and mark each shim `// COMPAT: remove in S2/S3/S4`. New fields may be added, nothing existing removed or renamed. List every shim in the report.

1. Update `lib/api-spec/openapi.yaml` first, then regenerate `lib/api-zod` and `lib/api-client-react`, so every endpoint and response matches `admin-api-reference.md`: packages with `pricingTiers`, modules, demo-availability, coupons/validate, leads, demo-requests, trial-requests (+ verify-otp, resend-otp), orders, orders/{id}/payment/verify, orders/{id}, portal login, refresh, logout, me, invoices, invoice receipt, subscription, hrms-status, renew, users, invite, track/events, healthz, public/lookups (industries+countries, states, cities). Use integer amounts and integer `billingCycle` (0, 1, 3). Error body is `{error, code, fields}`.
2. Create a real Admin adapter next to the existing mock adapter, behind the same interface. `ADMIN_MODE=real` uses it, `ADMIN_MODE=mock` (default) uses the mock. Real adapter: base URL from `ADMIN_BASE_URL`, header `X-API-Key: ADMIN_API_KEY` on every non-portal call, `Authorization: Bearer <accessToken>` on portal calls, send `X-Request-Id` (a new UUID per call, echoed back and logged), 10 s timeout, no retries on POST except idempotent A9/A10 with the same `Idempotency-Key`.
3. Update the mock so it returns the SAME shapes and rules as the real API (band pricing from the same example tiers: 1-50 / 51-100 / 101-250 / 251-500 for two packages, integer amounts, GST 18% rounded half up, cycles 0/1/3, session only on first completion, UnderReview status, error codes).
4. Portal session handling in the gateway: after login or first payment, store `accessToken` and `refreshToken` server side or in an httpOnly, Secure, SameSite=Lax cookie. The browser JavaScript must never read the tokens. Refresh before `accessTokenExpiresAt`; on a 401 from a portal call refresh once, then retry once, else clear the session. Serialise refresh per session (a mutex), because refresh tokens are single use.
5. Map Admin errors to the gateway's existing error shape without leaking internals; pass `code` and `fields` through. Honour `Retry-After` on 429.
6. Add `GET /api/health` that reports `{mode, adminReachable}` using `GET /healthz` in real mode.

**Do NOT change:** any page, component, copy, styling, route or the design layer.

**Acceptance checklist**
- [ ] `pnpm typecheck` and build pass; codegen produces no drift.
- [ ] With `ADMIN_MODE=mock` every existing page still works.
- [ ] With `ADMIN_MODE=real`, `GET /api/health` shows `adminReachable: true` and a package list request returns the real packages (ids 25 and 26).
- [ ] No secret appears in the repo, logs or browser responses; the API key is never sent to the browser.
- [ ] Report per item: files changed, what was tested and what was not.

---

## S2. Pricing, lookups and checkout with real Razorpay

**Goal.** Existing project: change only what is listed. Use the real packages and band pricing, and run the real checkout.

**Scope**
Remove the COMPAT shims belonging to this step and switch the pages to the new contract.

1. Pricing page and the checkout plan summary read from `GET packages`. Price shown for the selected employee count = the band price for the chosen cycle from `pricingTiers` (the band that contains the count). Show 18% GST and the total using the documented formula (gross, discount, net, GST rounded half up, total). Label these as an estimate until the order is created; the order response is the final amount and must replace it. Billing cycle toggle offers monthly, quarterly, annual only. A custom plan (`isCustom: true`) shows "Contact Sales" and never renders a rupee amount or 0. An employee count outside all bands shows a validation message.
2. Checkout form fields: company name, contact name, email, phone, GSTIN (optional, 15 characters), industry, country, state, city, employee count, package, cycle, coupon, password. Industry, country, state and city come from `public/lookups` (states by country, cities by state, dependent dropdowns). Password rule: 8 to 128 characters, at least one letter and one digit, with a show/hide toggle. Coupon: "Apply" calls coupons/validate and shows the message; invalid is not an error state. Show field-level errors from `fields`. Show the EMAIL_EXISTS message "An account with this email already exists. Sign in instead."
3. Pay: call `POST orders` with a fresh `Idempotency-Key` per attempt (reuse the same key only when retrying the same attempt). Open Razorpay Checkout (`https://checkout.razorpay.com/v1/checkout.js`) with `key = gatewayKeyId`, `order_id = gatewayOrderId`, `amount = amountPaise`, `currency = INR`, prefill name/email/phone. On the success handler send `razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature` to `POST orders/{orderId}/payment/verify` through the gateway. Only `status: "Paid"` is success. If the Checkout modal is closed, keep the order and let the customer retry on the SAME order (do not call create-order again unless it expired).
4. Result states: Paid with `session` (set the portal session and go to the dashboard); Paid with `session: null` or `alreadyProcessed: true` (show "Payment received. Sign in with the email and password you used."); `UnderReview` ("Payment received, we will contact you", no retry, no failure message); PAYMENT_INVALID (do not grant access, offer retry or support); network or 500 (retry verify safely, then poll `GET orders/{id}` every 3 s for up to 60 s).
5. Remove the `/portal/dev/hrms-status` route and any `?dev=1` control. Remove "Prototype checkout" and similar text.
6. Success page shows invoice number, total paid, and a link to the portal.

**Do NOT change:** the design layer, header/footer, unrelated pages.

**Acceptance checklist**
- [ ] Real mode: the pricing page shows the real packages and band prices; 10 employees quarterly on Essential HR shows 14,247 + 2,564 GST = 16,811.
- [ ] Custom plan never shows a rupee amount.
- [ ] Dependent dropdowns work; weak password, wrong GSTIN and duplicate email show clear messages.
- [ ] A test payment completes end to end (Razorpay test card 4111 1111 1111 1111) and lands on the dashboard; a repeat verify does not create a second order.
- [ ] Closing the modal keeps the order retryable.
- [ ] Dev route removed. 375, 768, 1280 widths checked, no console errors.
- [ ] Report per item: files, tested versus not tested.

---

## S3. Customer portal on the real API

**Goal.** Existing project: change only what is listed. Wire the portal to the real endpoints.

**Scope**
Remove the COMPAT shims belonging to this step and switch the pages to the new contract.

1. Sign in: `portal/login` through the gateway. Show the same generic message for any 401 AUTH_FAILED; if the message says the account is locked, show "Too many attempts. Try again in 15 minutes." Handle 429 with Retry-After. Logout calls `portal/logout` and clears the session.
2. Dashboard from `portal/me`: company, industry, location, employee count, package, billing cycle (monthly/quarterly/annual), start and end date (use the date part only), status (Active, Expiring Soon, Expired), modules taken, payment done date, Total Payable (before GST, whole rupees), HRMS setup status.
3. HRMS setup status: Under Review, In Progress, Ready. The HRMS portal link appears only when Ready and `hrmsPortalUrl` is present.
4. Invoices: list from `portal/invoices` (number, date in IST, gross, discount, GST, total, status). "View receipt" fetches `portal/invoices/{id}/pdf` through the gateway with the customer's token and shows the returned HTML in a new page or modal with a Print button (the customer prints to PDF). Do not call it a tax invoice; label it "Payment receipt".
5. Subscription page from `portal/subscription`. Renew (company_admin only): `POST portal/subscription/renew`, then the same Razorpay flow as checkout, then verify (no new session on renewals); refresh the dashboard.
6. Users (company_admin only): list from `portal/users`; invite form (name, email, role company_admin or billing_only) via `portal/users/invite`; show 409 EMAIL_EXISTS; invited users show status Invited with the note "Invited users can sign in once the invitation e-mail feature is available."
7. Role gating in the UI: billing_only sees the dashboard, invoices and subscription only; Renew, Users and Invite are hidden. The server still returns 403; show a friendly message if it happens.
8. Session expiry: 401 triggers one silent refresh, else go to sign in with "Your session expired."

**Do NOT change:** the design layer, public pages, checkout logic.

**Acceptance checklist**
- [ ] Sign in with the customer created in S2 and see the real dashboard values.
- [ ] Receipt opens and prints; another company's data is never shown.
- [ ] billing_only account (create via invite later) cannot see Renew or Users.
- [ ] Locked account, wrong password and expired session messages work.
- [ ] 375, 768, 1280 widths, no console errors.
- [ ] Report per item: files, tested versus not tested.

---

## S4. Leads, demo, trial and tracking

**Scope**
Remove the COMPAT shims belonging to this step and switch the pages to the new contract.

1. Every public form that captures a lead calls `POST leads` first (company, contactName, email, phone mandatory, entryPoint, UTM fields from the URL, referrer, package interest). Duplicate email or phone returns the existing lead (`isExisting: true`); treat it as success.
2. Demo request: load `public/demo-availability` and show days and slots; the visitor picks 2 or 3 slots and online or onsite. Send ISO 8601 times WITH the `+05:30` offset exactly as A3 returned them. Show SLOT_TAKEN ("That slot was just taken, pick another") and VALIDATION messages. Confirmation text: "Request received. Our team will confirm one of your slots." (BD confirms in Admin).
3. Free trial: `POST trial-requests`, then the OTP screen (6 digits, 5-minute validity, resend with a 30 second cooldown, max 3 resends per hour). OTP_INVALID keeps the form open; OTP_EXPIRED offers resend. After verify show "Pending BD Review" wording: "Thanks. Our team will set up your trial shortly."
4. Tracking: fire `track/events` for page views, plan selected, cycle changed, checkout started, payment success. Ignore failures silently.
5. Newsletter form stays on the mock (no real endpoint yet) and is labelled as such in the code.

**Acceptance checklist**
- [ ] 1 slot and 4 slots are blocked in the UI; 2 and 3 are accepted.
- [ ] A slot outside working hours cannot be chosen because the UI only offers A3 slots.
- [ ] OTP flow works with wrong, expired and resent codes (in the dev API the SMS is a mock; read the OTP from the API console log or ask me).
- [ ] No page breaks if tracking fails. Widths 375, 768, 1280 checked.
- [ ] Report per item: files, tested versus not tested.

---

## S5. QA pass (Replit acts as QA, does NOT fix)

Act as QA on the real API (`ADMIN_MODE=real`) and the mock (`ADMIN_MODE=mock`). Do not change code. Output a table with ID, steps, expected, result (Pass/Fail/Blocked), evidence; then a defects list with severity.

Charter and cases (at minimum):
1. Pricing: Essential HR, 10, 50, 51, 250, 500 and 501 employees, monthly/quarterly/annual, with and without WELCOME10 (dev coupon); totals match gross, discount, GST (half up), total.
2. Custom plan: Contact Sales only, never a rupee amount or 0.
3. Checkout validation: empty fields, weak password, bad GSTIN, duplicate email, state not in country.
4. Payment: success, closed modal then retry on the same order, repeated verify, browser refresh after paying (poll order), failed card.
5. Portal: login success, wrong password x5 (lockout message), session expiry and refresh, logout, deep link while signed out.
6. Roles: company_admin vs billing_only (Renew, Users, Invite hidden for billing_only).
7. Receipt: opens, prints, shows no other company's data.
8. Leads and demo: duplicate lead, 1/2/3/4 slots, SLOT_TAKEN message, OTP wrong/expired/resend.
9. Contract: `pnpm typecheck`, codegen drift, error shape `{error, code, fields}` on every failure, no secret or token visible in browser network responses or cookies readable by JS.
10. Responsive: 375, 768 and 1280 on pricing, checkout, dashboard, invoices; no console errors.