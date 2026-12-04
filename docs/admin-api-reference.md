# Website + Customer Portal API reference

Base path: `/api/WebsiteCustomerPortal` (one controller). Every path below is relative to it.
Audience: the developers of the public website gateway (a server that calls these APIs on behalf of browsers).

Status of this document: written from the code and from real responses of the running API. Everything here is exercised by
`tests/GeniusAdmin.WebsiteCustomerPortal.Tests/smoke.ps1` against the dev database **with a fake Razorpay**. The real Razorpay
test-mode payment path has not been exercised yet; section 9 says what is unverified.
No secret, key or token in this file is real. `<...>` marks a value you supply.

---

## 1. Conventions

| Topic | Rule |
| --- | --- |
| Format | JSON, UTF-8, **camelCase** property names. Send `Content-Type: application/json`. |
| Dates and times | ISO 8601 **with the `+05:30` offset** (IST), e.g. `2026-12-04T10:00:00+05:30`. This applies to every date the API returns. |
| Amounts | **Whole rupees as integers** (`14247`, not `14247.00`), currency `INR`. `amountPaise` fields are integers in paise. |
| Nulls | Absent values are returned as `null` (the property is present). |
| IDs | Guids (lower-case, hyphenated) except package, module, lookup and tier ids, which are integers. |
| Billing cycle | **Integers only**: `0` monthly, `1` quarterly, `3` annual. `2` (half-yearly) is **not offered** and is rejected. Names such as `"quarterly"` are **not accepted** on requests (the property would fail to bind: `400 VALIDATION`). Responses that *describe* a cycle (portal reads) use the names `monthly`, `quarterly`, `annual`. |
| Request tracing | Send `X-Request-Id` (max 64 chars). It is echoed in the response header and recorded in the audit log. If omitted or longer than 64 characters, the API generates one and returns it. |
| Idempotency | `Idempotency-Key` header (max 100 chars) on **A9** and **A10**. See each endpoint. |
| Errors | Always `{"error":"human message","code":"MACHINE_CODE","fields":{"fieldName":"reason"}}`. `fields` is an empty object when the error is not about one field. Section 6 lists every code. |
| No caching | Responses carrying personal or payment data are not cacheable; do not cache portal responses in the gateway. |

### Authentication matrix

| Kind | How the caller proves itself | Used by |
| --- | --- | --- |
| **API key** (website) | Header `X-API-Key: <website key>` | All server-to-server endpoints (A1-A10, A12, A13, A13b, A21-A23) |
| **Portal token** | Header `Authorization: Bearer <accessToken>` from A13/A10/A13b | Portal endpoints A14-A20 |
| **Internal key** | Header `X-API-Key: <internal key>` (a *different* key, registered with scope `internal`) | The HRMS status setter only |
| **None** | The request body is authenticated by Razorpay's HMAC signature | A11 webhook only |

Separation rules (all enforced and tested):

* A **staff (Admin) bearer token is never accepted** on any route here, and a **portal token is never accepted** on any Admin route.
* The website key does not work on the internal endpoint, and the internal key does not work on website endpoints.
* A portal token is **not** an API key and vice versa. Portal endpoints need the Bearer token only.
* Portal calls always act on the company inside the token. There is no company id parameter anywhere on the portal API, so one
  company cannot read or change another's data.
* A missing/invalid key or token returns `401 UNAUTHORIZED` with the standard error body. A valid portal token with the wrong role returns `403 FORBIDDEN`.

### Roles (portal)

| Role value | Meaning | Can call |
| --- | --- | --- |
| `company_admin` | Created at the first paid registration | everything in the portal |
| `billing_only` | Created by invite (A20) | A14, A15 (+ receipt), A16, A17 only. **403** on A18, A19, A20 |

---

## 2. Catalogue (API key)

### A1 `GET /public/packages`
Publicly listed packages (active, public, not deleted), in display order.

Response `200`: array of

```json
{
  "id": 25,
  "name": "Essential HR",
  "tagline": "Core HR, attendance and statutory payroll for growing teams",
  "isPopular": false,
  "isFreeTrial": false,
  "trialDays": 0,
  "isCustom": false,
  "maxUsers": 500,
  "themeColor": "#2563eb",
  "supportLevel": null,
  "prices": { "monthly": 4999, "quarterly": 14247, "annual": 50990 },
  "pricingTiers": [
    { "tierId": 20, "minUsers": 1,   "maxUsers": 50,  "prices": { "monthly": 4999,  "quarterly": 14247, "annual": 50990 } },
    { "tierId": 21, "minUsers": 51,  "maxUsers": 100, "prices": { "monthly": 8999,  "quarterly": 25647, "annual": 91790 } },
    { "tierId": 22, "minUsers": 101, "maxUsers": 250, "prices": { "monthly": 17999, "quarterly": 51297, "annual": 183590 } },
    { "tierId": 23, "minUsers": 251, "maxUsers": 500, "prices": { "monthly": 32999, "quarterly": 94047, "annual": 336590 } }
  ],
  "features": [ { "id": 29, "name": "Home", "moduleId": 2 } ]
}
```

* `prices` and each tier's `prices` are **before GST**. A cycle the package does not enable, or a zero price, is `null` (never `0`). Half-yearly never appears.
* `isCustom: true` (custom/enterprise plan) has **all prices `null`**, no tiers, and cannot be bought online (A9 returns `NOT_PURCHASABLE`).
* `strings` such as `tagline`, `themeColor`, `supportLevel` may be `null`.
* Errors: `401`, `500 SERVER_ERROR`.

### A2 `GET /public/modules`
Response `200`: array of `{ "id": 2, "name": "Settings", "icon": "settings-icon", "description": null, "packageIds": [25, 26] }`
(`packageIds` = public packages that include the module).

### A3 `GET /public/demo-availability?days=<n>`
Open future demo slots per BD owner (users in the *Sales Manager* / *Sales Executive* roles).

* `days` optional, 1-31, default 14 (setting `Demo.DaysAhead`). Out-of-range values are clamped.
* Default hours **Mon-Fri 10:00-18:00 IST, 60-minute slots** (table `WebsiteCustomerPortal_BdAvailability`; per-owner rows override the default).
* A slot already taken by a scheduled demo of that owner is not listed.

Response `200`:

```json
[ { "bdUserId": "be7cd110-1c9b-4486-b5c7-08dee34e6f47", "bdName": "Amit Patel",
    "slots": [ { "start": "2026-12-04T10:00:00+05:30", "end": "2026-12-04T11:00:00+05:30" } ] } ]
```

### A4 `POST /public/coupons/validate`
Request: `{ "code": "WELCOME10", "packageId": 25, "billingCycle": 1 }`

| Field | Type | Rules |
| --- | --- | --- |
| `code` | string | required, 1-50 chars |
| `packageId` | int | required |
| `billingCycle` | int | required |

Response **always `200`** for a well-formed request; an invalid, expired, exhausted or non-matching code is not an error:
`{ "valid": true, "discountPercent": 10.00, "message": "Coupon applied" }` or `{ "valid": false, "discountPercent": 0.00, "message": "Coupon is not valid" }`.
`discountPercent` is a decimal. Percent only; applied to the gross price.
Errors: `400 VALIDATION` (malformed body, empty code), `429 RATE_LIMIT`.

### A23 Lookups for forms
| Path | Response `200` |
| --- | --- |
| `GET /public/lookups` | `{ "industries": [ { "id": 1, "name": "IT Services" } ], "countries": [ { "id": 1, "name": "India", "code": "IN", "phoneCode": "+91" } ] }` |
| `GET /public/lookups/states?countryId=<int>` | `[ { "id": 12, "name": "Karnataka" } ]` states of that country |
| `GET /public/lookups/cities?stateId=<int>` | `[ { "id": 340, "name": "Bengaluru" } ]` cities of that state |

Only active, non-deleted rows are returned, ordered by sort order then name. An unknown parent id gives `[]`. These ids are what A5/A9 accept
(`industryId`, `countryId`, `stateId`, `cityId`); A9 rejects an id that does not exist, a state that is not in the given country, or a city that is not in the given state.

**Country metadata clarification (verified against real A23, 2026-12-04):** the India example above does not describe every country's metadata. `code` and `phoneCode` are required response keys but may be `null` when absent from the country master. The observed response had 66 countries, including two with both fields null. Preserve those rows and null values; do not invent codes or discard countries. `id` and `name` remain required and non-null, and non-null codes must be strings. This clarifies an omission in the example, rather than changing country IDs or the lookup envelope.

---

## 3. Leads, demo and trial (API key)

### A5 `POST /leads`
Request:

| Field | Type | Rules |
| --- | --- | --- |
| `company` | string | required, max 200 |
| `contactName` | string | required, max 100 |
| `email` | string | required, valid e-mail, max 100 |
| `phone` | string | required, max 30 |
| `entryPoint` | string? | max 100 (which page/button) |
| `countryId`, `stateId`, `cityId`, `industryId` | int? | optional; an id that does not exist is ignored (stored as null) |
| `employeeCount` | int? | 1-1,000,000 |
| `interest` | string? | max 300 |
| `notes` | string? | max 4000 |
| `utmSource`, `utmMedium`, `utmCampaign`, `utmTerm`, `utmContent` | string? | max 200 each |
| `referrer` | string? | max 500 |
| `packageInterest` | string? | max 100 |

Response `200`: `{ "leadId": "<guid>", "status": "New", "createdAt": "2026-12-03T10:15:00+05:30", "isExisting": false }`

* **Duplicate e-mail OR phone** (any live lead) returns the **existing** lead: same `leadId`, `isExisting: true`, nothing is created or changed.
* The lead appears in Admin with Source `Website` and the entry point as the source remark.
* `status` is one of `New`, `Contacted`, `Scheduled`.
* Errors: `400 VALIDATION` (`fields.<name>`), `429 RATE_LIMIT`.

### A6 `POST /demo-requests`
Request:

```json
{ "leadId": "<guid from A5>", "mode": "online",
  "preferredSlots": [ { "start": "2026-12-07T10:00:00+05:30", "bdUserId": "<optional guid from A3>" },
                      { "start": "2026-12-07T11:00:00+05:30" } ] }
```

| Field | Type | Rules |
| --- | --- | --- |
| `leadId` | guid | required; must be an existing lead (else `404 NOT_FOUND`) |
| `mode` | string | required: `online` or `onsite` (case-insensitive) |
| `preferredSlots` | array | **2 or 3** entries (fewer or more: `400 VALIDATION`), all different |
| `preferredSlots[].start` | string | required. ISO 8601 **with an offset** (`+05:30`, `Z`, any offset). **A value with no offset is rejected** (`400 VALIDATION`, `fields["preferredSlots[0].start"]`). |
| `preferredSlots[].end` | string? | optional, same format. If given it must be exactly one slot length after `start`; if omitted it is filled in |
| `preferredSlots[].bdUserId` | guid? | optional owner from A3; must be an active Sales Manager/Executive |

**Slot time rules.** Any offset is accepted and converted to **IST wall-clock** before checking, so `04:30:00Z` and `10:00:00+05:30` are the same slot.
Each slot must (all else is `400 VALIDATION`, `fields.preferredSlots`):
* be in the future (IST);
* start on a whole minute;
* fall on an allowed weekday (default Mon-Fri) inside the owner's working hours (default 10:00-18:00 IST);
* start on a slot boundary (default: on the hour) and last exactly one slot (default 60 minutes), and end inside working hours.

`409 SLOT_TAKEN` if a named owner already has a scheduled demo at that time.
Response `200`:

```json
{ "demoRequestId": "<guid>", "status": "Pending Confirmation", "mode": "online",
  "slots": [ { "start": "2026-12-07T10:00:00+05:30", "end": "2026-12-07T11:00:00+05:30" } ] }
```

The request creates a lead for BD in Admin (Source `Website`, notes "Website demo request ..."); BD confirms in Admin. Nothing is confirmed automatically.
Errors: `400 VALIDATION`, `404 NOT_FOUND`, `409 SLOT_TAKEN`, `429 RATE_LIMIT`.

### A7 `POST /trial-requests`
Request:

| Field | Type | Rules |
| --- | --- | --- |
| `leadId` | guid | required, existing lead (else `404 NOT_FOUND`) |
| `email` | string | required, valid, max 100 |
| `mobile` | string | required, max 30 |
| `companyName` | string | required, max 200 |
| `companySize` | int? | 1-1,000,000 |
| `industryId` | int? | optional |
| `modulesRequested` | string? | max 1000 |
| `trialDays` | int | required, **1-90** |

Response `200`: `{ "trialRequestId": "<guid>", "otpVerified": false, "provisioningStatus": "OTP Sent" }`.
A 6-digit OTP is sent to `mobile` by SMS (valid 5 minutes; **today the SMS sender is a mock and sends nothing**, see section 9).
Errors: `400 VALIDATION`, `404 NOT_FOUND`, `429 RATE_LIMIT` (more than 5 OTP sends per mobile per hour, or the per-IP limit).

### A8 `POST /trial-requests/verify-otp`
Request: `{ "trialRequestId": "<guid>", "otp": "123456" }` (`otp` 4-10 chars).
Response `200`: `{ "trialRequestId": "<guid>", "verified": true, "provisioningStatus": "Pending BD Review" }`.
Verifying an already verified request returns the same `200` (idempotent). On success a lead "Website free trial" is created for BD. A trial is **never provisioned automatically**.

| Situation | Response |
| --- | --- |
| Wrong OTP | `400 OTP_INVALID` (the request is **not** cancelled; try again). After 5 wrong attempts: `429 RATE_LIMIT` until a new OTP is requested |
| OTP expired, already used or none outstanding | `400 OTP_EXPIRED` |
| Unknown `trialRequestId` | `404 NOT_FOUND` |

### A8 `POST /trial-requests/{trialRequestId}/resend-otp`
No body. Response `200`: `{ "trialRequestId": "<guid>", "otpVerified": false, "provisioningStatus": "OTP Sent" }`; the previous OTP stops working.
Errors: `404 NOT_FOUND`, `400 VALIDATION` (already verified), `429 RATE_LIMIT` (3 resends per mobile per hour).

---

## 4. Orders and payment (API key; A11 is signed)

### Band pricing and totals (how amounts are calculated)

Price is the **Admin pricing band** that contains `employeeCount`, for the chosen cycle. Then, in whole rupees, rounding half up at each step:

```
gross    = band price for the cycle                         (employeeCount 10, quarterly, band 1-50 -> 14247)
discount = round(gross * couponPercent / 100)               (0 if no coupon)
net      = gross - discount
gst      = round(net * 18 / 100)                            (14247 * 18% = 2564.46 -> 2564)
total    = net + gst                                        (14247 + 2564 = 16811)
```

* `employeeCount` outside every band is `400 VALIDATION` (`fields.employeeCount`). A custom plan, a non-public package, a cycle the package does not enable, or a zero price is `400 NOT_PURCHASABLE`. A unit price that would make `net <= 0` is `400 VALIDATION`.
* A subscription's stored amount is the **net before GST**; GST appears on the order and receipt.
* The server prices the order itself. Never send a price.

### A9 `POST /orders`
Headers: `Idempotency-Key: <unique per checkout attempt>` (recommended; max 100).

| Field | Type | Rules |
| --- | --- | --- |
| `packageId` | int | required; must exist and be public, active and not custom |
| `billingCycle` | int | required: 0, 1 or 3 (see conventions) |
| `employeeCount` | int | required, 1-1,000,000 and inside a band |
| `couponCode` | string? | max 50; unknown/expired/exhausted -> `400 VALIDATION` (`fields.couponCode`) |
| `companyName` | string | required, max 300 |
| `contactName` | string | required, max 200 |
| `email` | string | required, valid, max 256. Becomes the admin's login. Stored lower-case |
| `phone` | string? | max 50 |
| `gstin` | string? | max 20; if present must match the 15-character GSTIN format (stored upper-case) |
| `industryId`, `countryId`, `stateId`, `cityId` | int? | must exist; state must belong to the country, city to the state |
| `password` | string | required. **8-128 characters with at least one letter and one digit.** Sent once, hashed immediately, never stored in clear, never returned, never logged |

Response `200`:

```json
{
  "orderId": "<guid>", "status": "Created",
  "gatewayOrderId": "order_Abc123", "gatewayKeyId": "rzp_test_xxxxxxxx",
  "gross": 14247, "discount": 0, "gst": 2564, "total": 16811,
  "amountPaise": 1681100, "currency": "INR",
  "expiresAt": "2026-12-04T15:30:00+05:30"
}
```

* Use `gatewayKeyId` (public key id only) and `gatewayOrderId` to open Razorpay Checkout; `amountPaise` is what the customer pays.
* An unpaid order expires after 24 hours. (The job that marks it `Expired` is **not scheduled yet**; until it is, an old unpaid order simply stays `Created`.)
* **Idempotency:** the same `Idempotency-Key` with the same body returns the **same order** (same `orderId`, `gatewayOrderId`), without creating another. The same key with a *different* body is `400 VALIDATION` (`fields["Idempotency-Key"]`). The password is not part of the comparison. A failed attempt releases the key. A request still in flight with that key gets `400 VALIDATION`; retry shortly.
* Without a key, calling again creates another order (harmless until one is paid).

Errors: `400 VALIDATION` (`fields.<name>`; includes weak password, half-yearly cycle, band, coupon, bad lookup), `400 NOT_PURCHASABLE`, `404 NOT_FOUND` (`fields.packageId`, unknown package),
`409 EMAIL_EXISTS` (a live company or portal user already uses the e-mail), `429 RATE_LIMIT`, `500 SERVER_ERROR` (the payment gateway could not create the order; the order is closed and nothing is charged).

### A10 `POST /orders/{orderId}/payment/verify`
Called by the gateway after Razorpay Checkout succeeds in the browser. Headers: `Idempotency-Key` optional.

Request (the three values Checkout returns to the browser):

```json
{ "razorpayOrderId": "order_Abc123", "razorpayPaymentId": "pay_Xyz789", "razorpaySignature": "<hex>" }
```

All three are required strings (max 100 / 100 / 200).

What the server does, in order, and refuses (400 `PAYMENT_INVALID`, order **unchanged**, event recorded) if any step fails:
1. `orderId` exists (else `404 NOT_FOUND`) and `razorpayOrderId` equals **our** gateway order for it.
2. `razorpaySignature` = hex HMAC-SHA256 of `razorpayOrderId + "|" + razorpayPaymentId` with the Razorpay key secret.
3. The server **fetches the payment from Razorpay** and requires: status `captured`; belongs to that gateway order; amount in paise equals our order's total; currency equals the order's.
4. Completes the order in one database transaction.

Response `200`:

```json
{
  "orderId": "<guid>", "status": "Paid", "alreadyProcessed": false,
  "companyId": "<guid>", "invoiceNumber": "GHL/26-27/000042",
  "invoiceUrl": "/api/WebsiteCustomerPortal/portal/invoices/<guid>/pdf",
  "session": {
    "accessToken": "<jwt>", "refreshToken": "<opaque>", "accessTokenExpiresAt": "2026-12-03T16:15:00+05:30", "expiresIn": 3600,
    "user": { "id": "<guid>", "companyId": "<guid>", "companyName": "Acme", "name": "A. Person", "email": "a@acme.example", "role": "company_admin" }
  }
}
```

* **`session` is returned only on the FIRST completion of a NEW registration.** It is `null` on a repeat call, on a renewal (the account already exists), and when the order was already completed by the webhook. Refresh tokens are stored only as hashes and cannot be re-issued, so a repeat cannot return one. If you lose it, the customer signs in with A13.
* **`alreadyProcessed: true`** means this order had already been paid (same invoice number is returned again).
* `status: "UnderReview"` (with no invoice, `alreadyProcessed: false`): the payment was received but **held for a person to check**, e.g. the e-mail was registered while paying, or the plan is no longer renewable. Do not retry and do not tell the customer it failed; show "payment received, we will contact you".
* Idempotent by design: calling A10 any number of times, or concurrently, or after the webhook already completed the order, creates **one** company, user, subscription and invoice. `Idempotency-Key`: same key + same payment is a safe repeat; same key + a different payment is `400 VALIDATION`.
* A payment that Razorpay reports as `authorized` only (manual-capture accounts) is refused until it is captured. Keep automatic capture on.
* If Razorpay cannot be reached the answer is a retryable `500 SERVER_ERROR` (the order is untouched); the webhook also completes real payments.

Errors: `400 PAYMENT_INVALID`, `400 VALIDATION`, `404 NOT_FOUND`, `500 SERVER_ERROR`.

### A11 `POST /webhooks/razorpay`
Called by Razorpay, **not** by the gateway. No API key. Authenticity = header `X-Razorpay-Signature`: hex HMAC-SHA256 of the **raw request body** with the Razorpay **webhook secret**. The body is read as raw bytes, never re-serialised. Max body 256 KB. `X-Razorpay-Event-Id` is recorded.

| Event | Effect |
| --- | --- |
| `payment.captured`, `order.paid` | Same completion as A10 (amount and currency from the payload are checked against the order). Idempotent with A10 |
| `payment.failed` | Marks a still-`Created` order `Failed` |
| anything else | Recorded as ignored |

Responses: `200 {"received":true}` for a correctly signed event, **including** events for unknown orders and repeats (so Razorpay stops retrying). `400 PAYMENT_INVALID` for a bad or missing signature (nothing is processed). A payment that completes an order this way creates the account but returns no session (there is no browser to give it to): the customer signs in with A13.

### A12 `GET /orders/{orderId}`
Response `200`:

```json
{ "orderId": "<guid>", "status": "Paid", "gross": 14247, "discount": 0, "gst": 2564, "total": 16811, "currency": "INR",
  "companyId": "<guid or null>", "invoiceNumber": "GHL/26-27/000042", "invoiceUrl": "/api/WebsiteCustomerPortal/portal/invoices/<guid>/pdf" }
```

`companyId`, `invoiceNumber`, `invoiceUrl` are `null` until paid. **No session is ever returned here.**

| `status` | Meaning |
| --- | --- |
| `Created` | Awaiting payment |
| `Paid` | Completed; company, subscription and invoice exist |
| `Failed` | The gateway reported `payment.failed`, or the gateway order could not be created. A later *successful* payment on the same order still completes it (money was taken) |
| `Expired` | Unpaid for 24 hours and swept by the expiry job (job not scheduled yet) |
| `UnderReview` | A payment was received but is held for a person to check (the spec lists four statuses; this is a fifth). Do not retry |

Errors: `404 NOT_FOUND`.

---

## 5. Customer portal

### A13 `POST /portal/login` (API key)
Request: `{ "email": "a@acme.example", "password": "<password>" }` (both required; e-mail is case-insensitive).
Response `200`:

```json
{ "accessToken": "<jwt>", "refreshToken": "<opaque>", "accessTokenExpiresAt": "2026-12-03T16:15:00+05:30", "expiresIn": 3600,
  "user": { "id": "<guid>", "companyId": "<guid>", "companyName": "Acme", "name": "A. Person", "email": "a@acme.example", "role": "company_admin" } }
```

* Access token lifetime 60 minutes. Claims: `portalUserId`, `companyId`, `role`.
* `401 AUTH_FAILED` with the **same generic message** for an unknown e-mail, a wrong password, an invited-but-not-activated user, a disabled user, and a user of a deleted company (no account enumeration).
* **Lockout:** 5 wrong passwords lock the account for 15 minutes; during the lockout even the correct password is refused (`401 AUTH_FAILED`, message says the account is temporarily locked). Lockout is per account.
* `429 RATE_LIMIT`: 20 attempts per 15 minutes per client IP. Note that this is per **IP as the API sees it**: behind your gateway that is the gateway's IP unless you forward client addresses (section 8).

### A13b `POST /portal/refresh-token` (API key)
Request: `{ "refreshToken": "<opaque>" }`. Response `200`: same shape as login (a **new** access and refresh token).
Refresh tokens last 7 days, are **single use**, and are rotated on every call. **Presenting an already-used token revokes every active refresh token of that user** (assume theft) and returns `401 AUTH_FAILED`. Also `401` for unknown, expired, revoked, disabled-user and deleted-company cases. `429 RATE_LIMIT`.

### A13b `POST /portal/logout` (API key)
Request: `{ "refreshToken": "<opaque>" }`. Response `200 {"ok":true}`. Revokes that refresh token (an unknown token is also `200`). The access token stays valid until it expires (up to 60 minutes); do not rely on logout to cut a session off instantly.

### Portal endpoints (header `Authorization: Bearer <accessToken>`; no API key)

| # | Method + path | Role | Response `200` |
| --- | --- | --- | --- |
| A14 | `GET /portal/me` | any | below |
| A15 | `GET /portal/invoices` | any | array, newest first, below |
| A15 | `GET /portal/invoices/{invoiceId}/pdf` | any | the receipt page (section 7) |
| A16 | `GET /portal/subscription` | any | below |
| A17 | `GET /portal/hrms-status` | any | `{ "hrmsSetupStatus": "Under Review", "hrmsPortalUrl": null }` |
| A18 | `POST /portal/subscription/renew` | company_admin | order, same shape as A9; pay it, then verify with A10 (no `session` on renewals) |
| A19 | `GET /portal/users` | company_admin | array of `{ "id", "name", "email", "role", "status" }` |
| A20 | `POST /portal/users/invite` | company_admin | one `{ "id", "name", "email", "role", "status": "Invited" }` |

All of these: `401 UNAUTHORIZED` without a valid token (also for a token signed by any other key, or expired); `403 FORBIDDEN` for the wrong role.
If Admin soft-deletes a company, its users can no longer sign in or refresh (A13/A13b answer `401 AUTH_FAILED`). An access token issued *before* the deletion keeps working until it expires (at most 60 minutes): A14 and A16 answer `404 NOT_FOUND` straight away, but the list endpoints (A15, A19) are not re-checked in that window.

**A14** `GET /portal/me`

```json
{ "user": { "id": "<guid>", "name": "A. Person", "email": "a@acme.example", "role": "company_admin", "status": "Active", "lastLoginAt": "2026-12-03T15:10:00+05:30" },
  "company": { "id": "<guid>", "name": "Acme", "industry": "IT Services",
    "location": { "city": "Bengaluru", "state": "Karnataka", "country": "India" }, "employeeCount": 10,
    "package": "Essential HR", "billingCycle": "quarterly", "startDate": "2026-12-03T05:30:00+05:30", "endDate": "2027-03-03T05:30:00+05:30",
    "status": "Active", "hrmsSetupStatus": "Under Review",
    "modulesTaken": [ { "id": 2, "name": "Settings" } ],
    "paymentDoneDate": "2026-12-03T15:12:00+05:30", "totalPayable": 14247 } }
```

`totalPayable` is the subscription amount **before GST** in whole rupees. `status` is derived from the subscription and its end date (for example `Active`, `Expiring Soon` when 15 days or fewer remain, `Expired`). Package/dates/status are `null` if the company has no subscription. Subscription start/end are calendar dates stored as UTC midnight, so the time part shows `05:30`; use the date part.

**A15** `GET /portal/invoices` -> `[ { "invoiceId": "<guid>", "invoiceNumber": "GHL/26-27/000042", "orderId": "<guid>", "gross": 14247, "discount": 0, "gst": 2564, "total": 16811, "status": "Paid", "issuedAt": "2026-12-03T15:12:00+05:30", "pdfUrl": "/api/WebsiteCustomerPortal/portal/invoices/<guid>/pdf" } ]`. Both roles. Company-scoped.

**A16** `GET /portal/subscription` -> `{ "subscriptionId": "<guid>", "package": "Essential HR", "billingCycle": "quarterly", "startDate": "...", "endDate": "...", "status": "Active", "hrmsSetupStatus": "Ready", "hrmsPortalUrl": "https://..." }`. `hrmsPortalUrl` is `null` unless `hrmsSetupStatus` is `Ready`.

**A17** `hrmsSetupStatus` is `Under Review` (set at the first paid registration), `In Progress` or `Ready`. The URL is returned only when `Ready`. HRMS provisioning itself stays a manual BD step; the status is set by the internal endpoint below.

**A18** renewal: the company's *current* plan, cycle and employee count; the new term starts at the current end date if the subscription is still running, otherwise today. Only paid subscriptions in status Active, Expired or Pending-renewal can be renewed. `400 VALIDATION` (`fields.subscription`) if not renewable, `404 NOT_FOUND` if the company has no subscription, `403 FORBIDDEN` for `billing_only`. Pay with Razorpay, then call **A10** with the returned `orderId` (a renewal's A10 response has `session: null`).

**A20** invite. Request `{ "name": "...", "email": "...", "role": "company_admin" | "billing_only" }` (name required max 200, email valid max 256). Creates a user with `status: "Invited"`. Errors: `400 VALIDATION` (bad role/e-mail), `409 EMAIL_EXISTS` (the address belongs to **any** portal user of any company). **Set-password is not built yet**: an invited user cannot sign in, and no e-mail is sent. This is a deliberate open item.

### Internal HRMS status setter (internal key)
`POST /internal/hrms-status`, header `X-API-Key: <internal key>`. Request:

```json
{ "clientId": "<company guid>", "hrmsSetupStatus": "Ready", "hrmsPortalUrl": "https://hrms.example.com/acme" }
```

`hrmsSetupStatus`: `Under Review`, `In Progress` or `Ready`. `hrmsPortalUrl` is **required and must start with `https://` when `Ready`**, ignored otherwise. Response `200`: `{ "hrmsSetupStatus": "Ready", "hrmsPortalUrl": "https://..." }`.
Errors: `400 VALIDATION` (`fields.hrmsSetupStatus` / `fields.hrmsPortalUrl`), `404 NOT_FOUND` (unknown company), `401` for the website key, a portal token, or no key.

---

## 6. Platform and the error catalogue

### A21 `POST /track/events` (API key)
Request: `sessionId` (required, max 100), `eventType` (required, max 60), optional `page` (300), `utmSource`/`utmMedium`/`utmCampaign` (200), `packageId` (int), `billingCycle` (string, max 20; free text for analytics, not validated against 0/1/3).
Response `202 {"accepted":true}`. The website should ignore failures.

### A22 `GET /healthz` (API key)
`200 {"status":"ok"}`; `500` with the error body if the database cannot be reached.

### Error codes

Body is always `{ "error": "...", "code": "...", "fields": { } }`.

| HTTP | `code` | When |
| --- | --- | --- |
| 400 | `VALIDATION` | Malformed JSON/body, a missing or out-of-range field (`fields.<camelCaseName>`), weak password, bad slot (`fields.preferredSlots`), band/coupon/lookup problem, idempotency-key reuse with a different body, renewal not allowed, invalid HRMS status. A missing body is `fields.<parameter>` |
| 400 | `NOT_PURCHASABLE` | Package is custom, not public, not active, the cycle is not enabled for it, or its price is 0 |
| 400 | `OTP_INVALID` | Wrong trial OTP |
| 400 | `OTP_EXPIRED` | Trial OTP expired / consumed / none |
| 400 | `PAYMENT_INVALID` | A10: signature, order, status, amount or currency check failed (order unchanged). A11: bad webhook signature |
| 401 | `UNAUTHORIZED` | Missing/invalid API key or portal token (also: token signed by another key, expired token). Also on A14 if the user is no longer an active member of the company |
| 401 | `AUTH_FAILED` | A13/A13b: bad credentials, locked account, bad/used/expired refresh token |
| 403 | `FORBIDDEN` | Portal token valid but the role is not allowed (`billing_only` on A18-A20) |
| 404 | `NOT_FOUND` | Unknown order, lead, trial request, package, company or invoice. **Another company's invoice is also `404`, never `403`** |
| 409 | `EMAIL_EXISTS` | A9, A20: the e-mail is already a live company or a portal user |
| 409 | `SLOT_TAKEN` | A6: the owner already has a scheduled demo at that time |
| 429 | `RATE_LIMIT` | Per-IP limit hit (below), per-mobile OTP limits, too many wrong OTPs. Has a `Retry-After` header when from the per-IP limit |
| 500 | `SERVER_ERROR` | Unexpected failure or the gateway was unreachable. Generic message only; details are in the server log, correlated by `X-Request-Id` |

Per-IP limits (fixed window, per client IP as seen by the API): login/refresh 20 per 15 min; trial OTP endpoints 20 per 10 min; coupon validation 60 per min; leads, demo requests and orders 60 per min.

---

## 7. Receipt URL behaviour (`pdfUrl` / `invoiceUrl`)

`GET /portal/invoices/{invoiceId}/pdf` returns a **printable HTML page** (`200 text/html; charset=utf-8`), titled **"Payment receipt"**
(it says it is a receipt, **not a tax invoice**; the GST invoice fields are still an open decision, so no tax invoice or PDF file is generated).
It shows: invoice number, date and time in IST, company, plan (cycle, employee count), type (new / renewal), order reference, payment reference, plan price, discount, amount before GST, GST, total paid, and the customer GSTIN if one was given.

* Needs the **portal Bearer token**, so a browser cannot open the link directly: the gateway fetches it with the customer's token and serves it. The page is self-contained (no scripts, no external requests), sent `Cache-Control: private, no-store`, with a locked-down Content-Security-Policy. To get a PDF the customer prints the page to PDF.
* Another company's invoice and an unknown id return the same `404 NOT_FOUND`.
* The URL is relative to the API host. The names `pdfUrl`/`invoiceUrl` are kept from the spec.

---

## 8. Gateway checklist (what the calling server must do)

1. **Keep keys server-side.** The website API key never reaches a browser. Send it as `X-API-Key` on every non-portal call. One key per environment; ask for a new key to rotate.
2. **Never forward or store the customer's password** beyond the single A9 call; never log request bodies of A9/A13 (the API itself does not log them).
3. **Send `Idempotency-Key`** (a fresh UUID per checkout attempt) on A9 and, optionally, A10; reuse the same key when retrying the *same* attempt after a timeout.
4. **Send `X-Request-Id`** and log the one returned; quote it in support requests.
5. **Billing cycle is an integer** (0, 1, 3). Never offer half-yearly. Never send a price; show the amounts the API returns.
6. **Use `employeeCount` to find the band** (A1 `pricingTiers`) before calling A9; show the same total the API will charge (section 4 formula).
7. **Open Razorpay Checkout with `gatewayKeyId` and `gatewayOrderId`** from A9 and the amount in `amountPaise`. Do not create Razorpay orders yourself.
8. **After Checkout succeeds, call A10 with the three values Checkout returns.** Do not mark anything paid yourself. Treat `status: "Paid"` as the only success; `UnderReview` means "received, we will contact you"; `PAYMENT_INVALID` means do not give access.
9. **Keep the `session`** from A10 (first registration only) and use `accessToken` as `Authorization: Bearer`; refresh with A13b before `accessTokenExpiresAt`. On a `401` from a portal call, refresh once; if that fails, sign in again.
10. **Refresh tokens are single use.** Store the *new* pair every time; never reuse an old refresh token (it revokes the whole session family). Serialise refresh calls per user (two tabs refreshing at once will log the user out).
11. **Poll A12** if the browser is closed mid-payment; the webhook may already have completed the order. It is safe to call A10 and A12 repeatedly.
12. **Do not cache** portal responses. Do not expose the internal key or the internal endpoint to browsers; it is for Genius staff tooling only.
13. **Slot times:** send ISO 8601 with an offset (`+05:30`); show A3's times as given. A6 needs 2 to 3 slots, taken from A3, from the same or different owners.
14. **Forward the real client IP** to Genius ops if per-IP limits must apply per customer rather than per gateway. Today the limiter keys on the connection address, i.e. all your traffic can share one bucket; the limits above are sized for per-IP use and may need raising for a single gateway IP (a configuration change on our side).
15. **Razorpay webhook** (configured in the Razorpay dashboard, not by you): URL `POST <host>/api/WebsiteCustomerPortal/webhooks/razorpay`, events `payment.captured`, `order.paid`, `payment.failed`, secret = the configured webhook secret. The host must be reachable from the internet.
16. **Expect `429`** and honour `Retry-After`.

---

## 9. Setup notes and what is NOT verified yet

Secrets (set on the API host; never in the repo). Key names, values redacted:

| Setting (user-secrets key or environment variable) | Purpose |
| --- | --- |
| `WebsiteCustomerPortal:Jwt:Key` / `WebsiteCustomerPortal__Jwt__Key` | Portal JWT signing key, **at least 32 characters**. Separate from the Admin key. Without it every portal token is refused |
| `WebsiteCustomerPortal:Razorpay:KeyId` | Razorpay key id (`rzp_test_...` in test) |
| `WebsiteCustomerPortal:Razorpay:KeySecret` | Razorpay key secret |
| `WebsiteCustomerPortal:Razorpay:WebhookSecret` | Razorpay webhook secret |
| `WebsiteCustomerPortal:Razorpay:BaseUrl` (optional) | defaults to `https://api.razorpay.com/v1/` |
| `ConnectionStrings:DefaultConnection` | the existing database connection (shared with Admin) |

API keys are stored **hashed** (SHA-256) in `WebsiteCustomerPortal_ApiKey`; the plain key is shown once at creation. Generate one, register only its hash:

```powershell
$k = 'wcp_' + [Convert]::ToBase64String((1..36 | % { Get-Random -Max 256 } | % { [byte]$_ })) -replace '[+/=]','x'   # keep this safe
# then, in SQL:  DECLARE @h varbinary(32) = HASHBYTES('SHA2_256', '<the key>');
#   EXEC dbo.WebsiteCustomerPortal_ApiKey_Register @Name=N'<name>', @Scope=N'website' /* or N'internal' */, @Environment=N'<local|uat|production>',
#        @KeyPrefix=N'<first 12 chars>', @KeyHash=@h;
# revoke:        EXEC dbo.WebsiteCustomerPortal_ApiKey_Revoke ...  (see 005)
```

Not verified or not built, so plan around them:

* **Real Razorpay payment path** (order creation, payment fetch, webhook delivery) has only been run against a fake gateway.
* **SMS is a mock**: trial OTPs are generated and stored but nothing is sent. No DeepCall sender yet.
* **No scheduled jobs**: stale orders are not yet marked `Expired`; no expiry reminders; no notification delivery.
* **Invited users cannot activate** (set-password endpoint deferred). No e-mail is sent anywhere.
* **GST tax invoice / PDF** deferred: receipts only.
* **Staff tokens**: tested with a token signed by another key and with the portal token on Admin routes; a real staff login was not available to the test.
