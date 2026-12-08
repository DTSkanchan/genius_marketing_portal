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
| Billing cycle | **Integers only**: `0` monthly, `1` quarterly, `2` half-yearly, `3` annual. A cycle is accepted only when the package **offers** it (rule under A1); any other value, including `2` for a package that does not offer half-yearly, is rejected with `400 VALIDATION` (`fields.billingCycle`). Names such as `"quarterly"` are **not accepted** on requests (the property would fail to bind: `400 VALIDATION`). Responses that *describe* a cycle (portal reads) use the names `monthly`, `quarterly`, `halfyearly`, `annual`. |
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
  "prices": { "monthly": 4999, "quarterly": 14247, "annual": 50990, "halfYearly": 26995 },
  "pricingTiers": [
    { "tierId": 20, "minUsers": 1,   "maxUsers": 50,  "prices": { "monthly": 4999,  "quarterly": 14247, "annual": 50990,  "halfYearly": 26995 } },
    { "tierId": 21, "minUsers": 51,  "maxUsers": 100, "prices": { "monthly": 8999,  "quarterly": 25647, "annual": 91790,  "halfYearly": 48595 } },
    { "tierId": 22, "minUsers": 101, "maxUsers": 250, "prices": { "monthly": 17999, "quarterly": 51297, "annual": 183590, "halfYearly": 97195 } },
    { "tierId": 23, "minUsers": 251, "maxUsers": 500, "prices": { "monthly": 32999, "quarterly": 94047, "annual": 336590, "halfYearly": 178195 } }
  ],
  "features": [ { "id": 29, "name": "Home", "moduleId": 2 } ]
}
```

* `prices` and each tier's `prices` are **before GST** and always have the four keys `monthly`, `quarterly`, `annual`, `halfYearly` (`halfYearly` is new and last; existing readers are unaffected). The example amounts are the seed prices of Essential HR; the real ones are whatever Admin holds.
* **When is a cycle offered?** Only when BOTH are true: Admin has switched the cycle on for the package (Packages.EnabledCycles; an empty setting means monthly, quarterly and annual only, so half-yearly is off by default), AND its price is above 0 on the package (a plan without pricing bands) or on **every** pricing band of the package. Otherwise that cycle is `null` in `prices` and in **every** tier's `prices` (never `0`, never worked out from another cycle). Show a cycle only when it is not `null`; A4 and A9 reject the others with `400 VALIDATION` (`fields.billingCycle`).
* `halfYearly` is the price for **one 6-month term** (not per month). `isCustom: true` plans have all four prices `null`.
* Behaviour change with script 016: the "every band" rule now applies to all four cycles. A cycle that is missing a price on even one band of a package is `null` for the whole package (it used to be hidden only when switched off).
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
| `billingCycle` | int | required: 0, 1, 2 or 3 (see conventions); a cycle that is not offered for the package is `400 VALIDATION` (`fields.billingCycle`) |

Response **`200`** for a well-formed request; an invalid, expired, exhausted or non-matching code is not an error:
`{ "valid": true, "discountPercent": 10.00, "message": "Coupon applied" }` or `{ "valid": false, "discountPercent": 0.00, "message": "Coupon is not valid" }`.
`discountPercent` is a decimal. Percent only; applied to the gross price.
Errors: `400 VALIDATION` (malformed body, empty code, `fields.billingCycle` for a cycle that is not 0-3 or that a public, active package does not offer), `429 RATE_LIMIT`.

### A23 Lookups for forms
| Path | Response `200` |
| --- | --- |
| `GET /public/lookups` | `{ "industries": [ { "id": 1, "name": "IT Services" } ], "countries": [ { "id": 1, "name": "India", "code": "IN", "phoneCode": "+91" } ] }` |
| `GET /public/lookups/states?countryId=<int>` | `[ { "id": 12, "name": "Karnataka" } ]` states of that country |
| `GET /public/lookups/cities?stateId=<int>` | `[ { "id": 340, "name": "Bengaluru" } ]` cities of that state |

**Countries (changed with script 012).** `countries` now lists only countries that can be used for a phone number:
* active, not deleted, and with a usable `phoneCode` (not null, not blank, 1 to 4 digits, e.g. `+91`). **`phoneCode` is therefore never null in this list.**
* rows that share the same name (trimmed, case-insensitive) are collapsed to one: the first by sort order, then id, among the rows that have a code.
* **The two countries that have no codes, id 65 (United Arab Emirates) and id 66 (United States), are hidden** by that rule. A duplicate that does have a code (reported: UAE id 4, USA id 2; not yet verified in the data) stays. Nothing in `Countries` was changed; if Admin later gives 65/66 a code they appear automatically.
* `id`, `name`, `code`, `phoneCode` are still returned. `code` (the ISO code) can still be `null` for a country that has a phone code; do not assume it is present. `industries[].name`, `countries[].id`/`name` and the states and cities items (`id`, `name`) are never null.
* An id from this list is always accepted as `phoneCountryId` (below). `GET /public/lookups/states` and `/cities` still answer for any country id, including 65/66.
* The list is also what the location `countryId` fields use; hiding 65/66 there means a UAE/USA visitor picks the coded duplicate (4 / 2).

Only active, non-deleted rows are returned, ordered by sort order then name. An unknown parent id gives `[]`. These ids are what A5/A9 accept
(`industryId`, `countryId`, `stateId`, `cityId`); A9 rejects an id that does not exist, a state that is not in the given country, or a city that is not in the given state.

---

## 3. Leads, demo and trial (API key)

### Phone numbers (A5, A7, A9): `phoneCountryId` + the national number
Applies to `phone` on A5 and A9 and `mobile` on A7. The old free-text field is replaced by a **country id plus the national number only**; the server reads the dial code from `Countries.PhoneCode` and stores it the way Admin does (`Leads.PhoneCountryCode` = `+91`, `Leads.Phone` = the national number; checkout also fills `Clients.PhoneCountryCode`).

| Field | Rules |
| --- | --- |
| `phoneCountryId` | int, a `countries[].id` from A23. The country must exist, be active and have a phone code (else `400`, `fields.phoneCountryId`) |
| `phone` / `mobile` | the national number, **without the country code and without `+`**: digits, spaces, `-` and brackets only. Max 30 characters. One leading `0` (trunk prefix) is accepted and ignored, except for the few countries where the 0 is part of the number (Italy +39, San Marino +378, Vatican +379, Cote d'Ivoire +225) |
| total length | dial code digits + national digits must be **7 to 15** |
| India (`+91`) | exactly **10 digits starting with 6, 7, 8 or 9** (after the optional leading 0) |

* **Legacy fallback:** if `phoneCountryId` is omitted, a number that starts with `+<country code>` (e.g. `+91 98765 43210`) is still accepted: the longest matching dial code in A23 is used and the rest must pass the same rules. Anything else (no `phoneCountryId` and no leading `+`) is `400 VALIDATION` with `fields.phone` (`fields.mobile` on A7): *"Send phoneCountryId with the number ..., or start the number with + and the country code"*. New clients should always send `phoneCountryId`.
* A `+` inside the national number when `phoneCountryId` is sent, a letter, a too short/long number, or the India rule failing is `400 VALIDATION` on the same field with a message that says what is wrong.
* **Checkout (A9):** `phone` is optional; if it is sent it follows this contract. `phoneCountryId` here is the **phone's** country, not the company location `countryId`.
* All of A5/A6/A7 compare people with one rule (below), so `98765 43210`, `9876543210`, `09876543210` and `+919876543210` are the same phone.

### A5 `POST /leads`
Request:

| Field | Type | Rules |
| --- | --- | --- |
| `company` | string | required, max 200 |
| `contactName` | string | required, max 100 |
| `email` | string | required, valid e-mail, max 100 |
| `phone` | string | required, the **national** number, max 30 (see *Phone numbers* above) |
| `phoneCountryId` | int? | `countries[].id` from A23; required unless `phone` starts with `+<code>` |
| `entryPoint` | string? | max 100 (which page/button) |
| `countryId`, `stateId`, `cityId`, `industryId` | int? | optional; an id that does not exist is ignored (stored as null) |
| `employeeCount` | int? | 1-1,000,000 |
| `interest` | string? | max 300 |
| `notes` | string? | max 4000 |
| `utmSource`, `utmMedium`, `utmCampaign`, `utmTerm`, `utmContent` | string? | max 200 each |
| `referrer` | string? | max 500 |
| `packageInterest` | string? | max 100 |

Response `200`: `{ "leadId": "<guid>", "status": "New", "createdAt": "2026-12-03T10:15:00+05:30", "isExisting": false }`

* **One lead per person (changed with script 011).** The person is identified by the **e-mail, trimmed and lower-cased**. The same e-mail (any live lead) returns the **existing** lead: same `leadId`, `isExisting: true`, no lead is created and no other field of the lead is changed, whatever phone is sent. The one thing that does happen (script 015): a **message** is not lost, see the next bullet.
* **A message on a repeat e-mail is appended (script 015).** The Contact form sends its message in `notes`. When the e-mail matches an existing lead **and `notes` has text**, one line is appended to that lead's Notes (after a line break), and nothing else about the lead changes:
  `Website contact | <entryPoint> | <IST yyyy-mm-dd hh:mi> IST: <message>` e.g. `Website contact | contact-page | 2026-12-08 14:05 IST: Please call me about the payroll module`.
  The message is turned into **one line** (line breaks and tabs become spaces) and **cut to 1000 characters** (a cut ends in `...`); `entryPoint` is `unknown` when none was sent. A missing or blank `notes` appends nothing. This also applies when the matched lead was **not created by the website** (e.g. made in Admin by BD), because the e-mail identifies the same person. The setting `Lead.AppendRequestNotes` (`WebsiteCustomerPortal_Setting`, default `1`) governs it: `0` = Notes that already contain text are left untouched (empty Notes are still filled). A **new** lead keeps the message as its Notes exactly as before (no prefix). The response is the same in every case: the website cannot tell whether a line was appended, and must still send `notes` on every submit.
* **A phone-only match does not return another person's lead.** If the phone (dial code + national number, trunk 0 stripped; for old leads that have no country code, the last 10 digits) belongs to a lead with a **different** e-mail, a **new** lead is created (`isExisting: false`). Nothing about the other lead is returned; the server records a `LEAD_SHARED_PHONE` audit note (no data of the other lead) and a warning log.
* **Simultaneous calls:** check and insert run in one transaction under locks on the normalised e-mail and phone, so two calls arriving together create one lead (the other gets that lead with `isExisting: true`). If the lock cannot be obtained within 15 s the call fails with `429 RATE_LIMIT` ("Another request for this contact is in progress"): retry.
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

**No second lead (changed with script 011).** The request works on the lead from A5; it does **not** create another lead, so BD sees one lead per person. For a lead the website created, the line `Website demo request | Mode: ... | Preferred slots (IST): ...` is **appended** to the lead's Notes (set when empty, appended below existing text otherwise; setting `Lead.AppendRequestNotes = 0` writes only when Notes are empty). A lead the website did not create (for example an Admin lead matched by e-mail) is never edited; the mode and slots stay on the request. BD confirms in Admin. Nothing is confirmed automatically.

**Resubmit rule (exact).** If a request already exists with **all** of:
1. the same person (the lead's e-mail, trimmed and lower-cased, equals the e-mail of the new request's lead),
2. status still `Pending Confirmation`,
3. created within the **last 24 hours**,
4. the same `mode` (case-insensitive),
5. the same **set** of slot start times (order does not matter; the owner a slot names is not compared),

then that request is returned (`200`, the same response shape, the original `demoRequestId` and slots) and nothing new is created. Anything else (another mode, another set of slots, an older or already confirmed request) creates a new request as before. Two identical submits arriving together are serialised, so they also return one request. An unchanged resubmit is not re-checked against availability, so it never fails with `SLOT_TAKEN`.
Errors: `400 VALIDATION`, `404 NOT_FOUND`, `409 SLOT_TAKEN`, `429 RATE_LIMIT`.

### A7 `POST /trial-requests`
Request:

| Field | Type | Rules |
| --- | --- | --- |
| `leadId` | guid | required, existing lead (else `404 NOT_FOUND`) |
| `email` | string | required, valid, max 100 |
| `mobile` | string | required, the **national** mobile number, max 30 (see *Phone numbers* above; errors name the field `mobile`) |
| `phoneCountryId` | int? | `countries[].id` from A23; required unless `mobile` starts with `+<code>` |
| `companyName` | string | required, max 200 |
| `companySize` | int? | 1-1,000,000 |
| `industryId` | int? | optional |
| `modulesRequested` | string? | max 1000 |
| `trialDays` | int | required, **1-90** |

Response `200`: `{ "trialRequestId": "<guid>", "otpVerified": false, "provisioningStatus": "OTP Sent" }`.
A 6-digit OTP is sent by SMS to the **international number** `+<dial code><national number>` (e.g. `+919876543210`), valid 5 minutes; **today the SMS sender is a mock and sends nothing**, see section 9. The OTP rate limit (5 sends per hour) counts that international number, so different spellings of one number share one limit.
Errors: `400 VALIDATION`, `404 NOT_FOUND`, `429 RATE_LIMIT` (more than 5 OTP sends per mobile per hour, or the per-IP limit).

### A8 `POST /trial-requests/verify-otp`
Request: `{ "trialRequestId": "<guid>", "otp": "123456" }` (`otp` 4-10 chars).
Response `200`: `{ "trialRequestId": "<guid>", "verified": true, "provisioningStatus": "Pending BD Review" }`.
Verifying an already verified request returns the same `200` (idempotent). On success **no new lead is created** (changed with script 011): the trial request is linked to the lead it was started from, and for a lead the website created the line `Website free trial | Pending BD Review | ...` (with the OTP-verified mobile, and the trial e-mail when it differs from the lead's) is appended to that lead's Notes (same rule as A6). A trial is **never provisioned automatically**.

| Situation | Response |
| --- | --- |
| Wrong OTP | `400 OTP_INVALID` (the request is **not** cancelled; try again). After 5 wrong attempts: `429 RATE_LIMIT` until a new OTP is requested |
| OTP expired, already used or none outstanding | `400 OTP_EXPIRED` |
| Unknown `trialRequestId` | `404 NOT_FOUND` |

### A8 `POST /trial-requests/{trialRequestId}/resend-otp`
No body. Response `200`: `{ "trialRequestId": "<guid>", "otpVerified": false, "provisioningStatus": "OTP Sent" }`; the previous OTP stops working.
Errors: `404 NOT_FOUND`, `400 VALIDATION` (already verified), `429 RATE_LIMIT` (3 resends per mobile per hour).

### A24 `POST /public/newsletter-subscribe` (API key; script 015)
Request: `{ "email": "visitor@example.com", "entryPoint": "footer" }`

| Field | Type | Rules |
| --- | --- | --- |
| `email` | string | required, valid e-mail, max 100. Trimmed and lower-cased to find the subscriber |
| `entryPoint` | string? | max 100 (which page / button) |

Response `200` (always this exact body for a valid address): `{ "subscribed": true }`

* **Idempotent and generic.** A new address, an address that is already subscribed and an address that had unsubscribed (it is **re-subscribed**) all get the identical response; the body, status and timing class never reveal whether the address was known. One row per normalised address exists; two simultaneous calls create one.
* Nothing is e-mailed yet (no welcome e-mail is sent by this release). When it is built, only a new or re-subscribed address will be mailed, never a repeat.
* Errors: `400 VALIDATION` with `fields.email` (missing, not an e-mail, over 100), `401 UNAUTHORIZED`, `429 RATE_LIMIT` (30 per minute per client IP, shared with A25).

### A25 `POST /public/newsletter-unsubscribe` (API key; script 015)
Request: `{ "token": "<value of the token query parameter of the link>" }` (required, max 200 characters; send it exactly as received)

Response `200` (always this exact body for a valid token): `{ "unsubscribed": true }`

* No login. The token is `<subscriber id as 32 hex digits>.<base64url HMAC-SHA256 signature>`, signed by this API with a secret that only the API knows; it does not expire (an e-mailed unsubscribe link must keep working). The website **never builds, parses or stores** a token: it only forwards the one from the link.
* **Idempotent:** unsubscribing twice, or with a validly signed token whose subscriber is already unsubscribed or no longer exists, returns the same `200`. The subscriber row is kept with `Status = Unsubscribed` (the opt-out record); the same address can subscribe again through A24.
* A missing, malformed, tampered or wrongly signed token is `400 VALIDATION` with `fields.token` ("The unsubscribe link is not valid"). Errors: `401 UNAUTHORIZED`, `429 RATE_LIMIT`.
* **Link shape the website must serve:** `<website base URL>/newsletter/unsubscribe?token=<token>` (the base URL is the API's `WebsiteCustomerPortal:Website:BaseUrl`, the path its `WebsiteCustomerPortal:Newsletter:UnsubscribePath`, default `/newsletter/unsubscribe`). That page reads `token` from the query string and POSTs it to A25 through the gateway.
* Server-side helper for the later e-mails: `IWebsiteCustomerPortalNewsletterTokens.BuildUnsubscribeUrl(subscriberId)` (`Services/WebsiteCustomerPortalNewsletter.cs`).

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

* `employeeCount` outside every band is `400 VALIDATION` (`fields.employeeCount`). A custom plan or a non-public / inactive package is `400 NOT_PURCHASABLE`. A cycle the package does not offer (not enabled, or no price above 0 on the package / on every band; rule under A1) is `400 VALIDATION` with `fields.billingCycle` (before script 016 it was `NOT_PURCHASABLE`). A unit price that would make `net <= 0` is `400 VALIDATION`.
* A subscription's stored amount is the **net before GST**; GST appears on the order and receipt.
* The server prices the order itself. Never send a price.

### A9 `POST /orders`
Headers: `Idempotency-Key: <unique per checkout attempt>` (recommended; max 100).

| Field | Type | Rules |
| --- | --- | --- |
| `packageId` | int | required; must exist and be public, active and not custom |
| `billingCycle` | int | required: 0, 1, 2 or 3 and offered for the package (see conventions and A1) |
| `employeeCount` | int | required, 1-1,000,000 and inside a band |
| `couponCode` | string? | max 50; unknown/expired/exhausted -> `400 VALIDATION` (`fields.couponCode`) |
| `companyName` | string | required, max 300 |
| `contactName` | string | required, max 200 |
| `email` | string | required, valid, max 256. Becomes the admin's login. Stored lower-case |
| `phone` | string? | optional; when sent, the **national** number, max 30 (see *Phone numbers* in section 3). Stored in `Clients.Phone` with the dial code in `Clients.PhoneCountryCode` |
| `phoneCountryId` | int? | `countries[].id` from A23, the **phone's** country (not the location `countryId`); required when `phone` is sent unless `phone` starts with `+<code>`. Ignored when `phone` is absent |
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

Errors: `400 VALIDATION` (`fields.<name>`; includes weak password, a billing cycle the package does not offer (`fields.billingCycle`), band, coupon, bad lookup), `400 NOT_PURCHASABLE`, `404 NOT_FOUND` (`fields.packageId`, unknown package),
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
4. Completes the order in one database transaction. For a **new** registration this now also creates the company's **tenant** (script 014, see below) before the company; the response is unchanged (no tenant id is returned).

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
* Idempotent by design: calling A10 any number of times, or concurrently, or after the webhook already completed the order, creates **one** company, **one tenant** (014), user, subscription and invoice. `Idempotency-Key`: same key + same payment is a safe repeat; same key + a different payment is `400 VALIDATION`.
* **Capture is requested per order.** A9 creates the Razorpay order with `payment.capture = "automatic"` and `capture_options` (`automatic_expiry_period`, `manual_expiry_period`, `refund_speed`; configurable, see section 9), which overrides the account's default capture setting. Verified with Razorpay test keys only: **the live Razorpay account must still be confirmed with Genius** (that automatic capture is allowed and not overridden there).
* **A10 refuses any payment that is not captured.** A payment Razorpay reports as `authorized` only is rejected (`400 PAYMENT_INVALID`, order untouched) until it is captured; the same check requires the matching gateway order, the amount in paise and INR. This is unchanged by automatic capture.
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

**A18** renewal: the company's *current* plan, cycle and employee count; the new term starts at the current end date if the subscription is still running, otherwise today. Only paid subscriptions in status Active, Expired or Pending-renewal can be renewed. A subscription Admin created as **half-yearly** can be renewed here too (6-month term at the current half-yearly price for the company's employee band, GST as in A9); a renewal does not require the cycle to be switched on any more. If that price is 0 the answer is `400 VALIDATION` (`fields.billingCycle`, reason "No half-yearly price is set for this plan. Please contact support"). `400 VALIDATION` (`fields.subscription`) if not renewable, `404 NOT_FOUND` if the company has no subscription, `403 FORBIDDEN` for `billing_only`. Pay with Razorpay, then call **A10** with the returned `orderId` (a renewal's A10 response has `session: null`).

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
| 400 | `VALIDATION` | Malformed JSON/body, a missing or out-of-range field (`fields.<camelCaseName>`), weak password, bad slot (`fields.preferredSlots`), a bad phone (`fields.phone` / `fields.mobile`: no country and no leading +, a + or letter in the national part, outside 7-15 digits, India not 10 digits starting 6-9) or phone country (`fields.phoneCountryId`: unknown, inactive or without a phone code), band/coupon/lookup problem, idempotency-key reuse with a different body, renewal not allowed, invalid HRMS status. A missing body is `fields.<parameter>` |
| 400 | `NOT_PURCHASABLE` | Package is custom, not public or not active (a cycle that is not offered is `VALIDATION` with `fields.billingCycle`, see A1) |
| 400 | `OTP_INVALID` | Wrong trial OTP |
| 400 | `OTP_EXPIRED` | Trial OTP expired / consumed / none |
| 400 | `PAYMENT_INVALID` | A10: signature, order, status, amount or currency check failed (order unchanged). A11: bad webhook signature |
| 401 | `UNAUTHORIZED` | Missing/invalid API key or portal token (also: token signed by another key, expired token). Also on A14 if the user is no longer an active member of the company |
| 401 | `AUTH_FAILED` | A13/A13b: bad credentials, locked account, bad/used/expired refresh token |
| 403 | `FORBIDDEN` | Portal token valid but the role is not allowed (`billing_only` on A18-A20) |
| 404 | `NOT_FOUND` | Unknown order, lead, trial request, package, company or invoice. **Another company's invoice is also `404`, never `403`** |
| 409 | `EMAIL_EXISTS` | A9, A20: the e-mail is already a live company or a portal user |
| 409 | `SLOT_TAKEN` | A6: the owner already has a scheduled demo at that time |
| 429 | `RATE_LIMIT` | Per-IP limit hit (below), per-mobile OTP limits, too many wrong OTPs, or A5/A6 could not get the per-contact lock within 15 s ("Another request for this contact is in progress": retry). `Retry-After` is present only for the per-IP limit |
| 500 | `SERVER_ERROR` | Unexpected failure or the gateway was unreachable. Generic message only; details are in the server log, correlated by `X-Request-Id` |

Per-IP limits (fixed window, per client IP as seen by the API): login/refresh 20 per 15 min; trial OTP endpoints 20 per 10 min; coupon validation 60 per min; leads, demo requests and orders 60 per min; newsletter subscribe + unsubscribe 30 per min (one shared bucket). Note: the limit is per IP **as seen by the API**; when the website gateway is the only caller, all visitors share one bucket, so the gateway should add its own per-visitor limit.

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
5. **Billing cycle is an integer** (0 monthly, 1 quarterly, 2 half-yearly, 3 annual). Offer a cycle only when its price in A1 is not `null`. Never send a price; show the amounts the API returns.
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
17. **Phones: send `phoneCountryId` + the national number** (A5 `phone`, A7 `mobile`, A9 `phone`). Fill the country picker from A23 only; do not let the visitor type the country code into the number field. Do not send `+`. A6 needs no phone. A5 returns the same lead for the same e-mail, so call A6 with that `leadId` and treat a repeated A6 with the same slots as the same request (it returns the original `demoRequestId`).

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
| `WebsiteCustomerPortal:Razorpay:CaptureAutomaticExpiryMinutes` (optional) | order-level automatic capture `automatic_expiry_period`, minutes; default `12` |
| `WebsiteCustomerPortal:Razorpay:CaptureManualExpiryMinutes` (optional) | `manual_expiry_period`, minutes; default `7200` |
| `WebsiteCustomerPortal:Razorpay:CaptureRefundSpeed` (optional) | `refund_speed`, `normal` or `optimum`; default `normal` |
| `WebsiteCustomerPortal:Newsletter:UnsubscribeSecret` / `WebsiteCustomerPortal__Newsletter__UnsubscribeSecret` | HMAC secret for newsletter unsubscribe tokens, **at least 32 characters** (the API refuses to start with a shorter non-empty value). Empty = unsubscribe links cannot be built and every token is refused (A25 returns `400`). Generate and set with user-secrets, see below. Changing it invalidates every link already e-mailed |
| `WebsiteCustomerPortal:Newsletter:UnsubscribePath` (optional) | path of the website's unsubscribe page; default `/newsletter/unsubscribe` |
| `WebsiteCustomerPortal:Website:BaseUrl` / `WebsiteCustomerPortal__Website__BaseUrl` | base URL of the **public website**, absolute `http(s)`, e.g. `https://www.example.com`; used to build links placed in e-mails (not needed by the HTTP endpoints themselves) |
| `ConnectionStrings:DefaultConnection` | the existing database connection (shared with Admin) |

Setting the newsletter secret (do this on every machine that runs the API; the value never goes into the repo, a screenshot or a chat):

```powershell
cd src\GeniusAdmin.API
# generate a 48-byte random secret and store it without echoing it (user-secrets must already be initialised for this project)
$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); $s = [Convert]::ToBase64String($b)
dotnet user-secrets set "WebsiteCustomerPortal:Newsletter:UnsubscribeSecret" $s | Out-Null
dotnet user-secrets set "WebsiteCustomerPortal:Website:BaseUrl" "https://<public website host>"
Remove-Variable s, b
# production / UAT: set the environment variables WebsiteCustomerPortal__Newsletter__UnsubscribeSecret and WebsiteCustomerPortal__Website__BaseUrl instead
```

API keys are stored **hashed** (SHA-256) in `WebsiteCustomerPortal_ApiKey`; the plain key is shown once at creation. Generate one, register only its hash:

```powershell
$k = 'wcp_' + [Convert]::ToBase64String((1..36 | % { Get-Random -Max 256 } | % { [byte]$_ })) -replace '[+/=]','x'   # keep this safe
# then, in SQL:  DECLARE @h varbinary(32) = HASHBYTES('SHA2_256', '<the key>');
#   EXEC dbo.WebsiteCustomerPortal_ApiKey_Register @Name=N'<name>', @Scope=N'website' /* or N'internal' */, @Environment=N'<local|uat|production>',
#        @KeyPrefix=N'<first 12 chars>', @KeyHash=@h;
# revoke:        EXEC dbo.WebsiteCustomerPortal_ApiKey_Revoke ...  (see 005)
```

Not verified or not built, so plan around them:

* **Real Razorpay payment path**: order creation with automatic capture, payment fetch and A10 verify were exercised against Razorpay **test** mode with a real test-card payment. Webhook delivery has only been run against a fake gateway, and the **live** account's capture setting must be confirmed with Genius.
* **SMS is a mock**: trial OTPs are generated and stored but nothing is sent. No DeepCall sender yet.
* **No scheduled jobs**: stale orders are not yet marked `Expired`; no expiry reminders; no notification delivery.
* **Invited users cannot activate** (set-password endpoint deferred). No e-mail is sent anywhere.
* **GST tax invoice / PDF** deferred: receipts only.
* **Staff tokens**: tested with a token signed by another key and with the portal token on Admin routes; a real staff login was not available to the test.

### Scripts 010 to 013 (phone country code, one lead per person): status
Written and parsed offline, **not run on any database yet** (each needs approval). Order: `010_Phone_Normalisation.sql`, `011_Leads_DemoRequest_Trial.sql`, `012_Lookups_PhoneCodes.sql`, `013_Checkout_PhoneCountryCode.sql`; `098_Rollback_010_to_013.sql` undoes them. The API build and these scripts go together: the new API calls procedures/parameters that exist only after the scripts, and the old API with the new scripts keeps working only for legacy "+code" phones.
Existing leads are not changed. Leads created before the scripts have no `PhoneCountryCode`; they are matched by the last 10 digits of `Phone`.

### Script 015 (contact message on a repeat e-mail, newsletter): status
Written and checked by static and unit tests only, **not run on any database** (needs approval; needs 010 and 011 in place). `015_Newsletter_And_ContactNotes.sql` recreates `WebsiteCustomerPortal_CreateLead` (A5; diff against 011: `docs/WebsiteCustomerPortal/015_vs_011_A5.diff`; only the "lead already exists" branch changes) and `WebsiteCustomerPortal_AppendLeadNote` (one new optional parameter, `@AnyLead`, default = the 011 behaviour so A6 and A8 are unchanged), creates the table `WebsiteCustomerPortal_NewsletterSubscriber` and the procedures `WebsiteCustomerPortal_NewsletterSubscribe` / `_NewsletterUnsubscribe`. `098c_Rollback_015.sql` restores the 011 text and drops the two procedures; it **keeps the subscriber table** (consent records) and does not remove Notes lines already written.
The API build and the script go together: the new endpoints call procedures that exist only after 015; with the old API and the new script nothing breaks (the `@AnyLead` default keeps the old callers working).

### Script 014 (tenant on a paid new order): status
Written and checked by static tests only, **not run on any database** (needs approval and the 013 procedure in place). `014_Tenant_On_Order.sql` recreates only `WebsiteCustomerPortal_CompleteOrderPayment` (diff against 013: `docs/WebsiteCustomerPortal/014_vs_013.diff`); `098b_Rollback_014.sql` restores the 013 version.

Behaviour change: when a **new** order is paid, the company creation now **also inserts one `dbo.Tenants` row** and sets `Clients.FKTenantID` to it (the `ClientChangeLog` 'Insert' snapshot carries that id). Before 014 the company was created with `FKTenantID` NULL.
* Tenant row: `CompanyName` (trimmed), `ContactPerson`, `Email`, `Industry`, `Country` (names, as on the client), `EmployeeCount`, `Phone` as `"<code> <national>"` (e.g. `+91 9876543210`; the national number alone when the order has no code), `Notes` = `Auto-created from website order <OrderId> - BD to set endpoint domain, logo and notes`, `IsActive` 1, `IsDeleted` 0, `CreatedBy`, `EndpointDomain`, `LogoPath` and every `Hrms*` column NULL. BD completes the endpoint domain and logo in Admin; HRMS sync still refuses the client until the tenant has an endpoint domain.
* Same company name as another active, non-deleted tenant (trimmed, case-insensitive): the new tenant is **still created** and an `AuditLog` row `TENANT_NAME_DUPLICATE` names the order and the existing tenant id(s).
* No tenant is created for a renewal, for an order that is already paid, for an order held for review, or when the payment transaction rolls back. A repeated or concurrent completion of one order creates one tenant.
* Kill switch: `WebsiteCustomerPortal_Setting` `Order.CreateTenant` (seeded 1 by 014 when missing; `0` turns it off, anything else or a missing row means on). Off = the company is created exactly as before (`FKTenantID` NULL).
* No backfill: companies created before 014 keep `FKTenantID` NULL. Rolling back 014 does **not** delete tenants already created; find them with `Notes LIKE 'Auto-created from website order %'`.
* No API contract change: A10, A11 and the portal endpoints return the same bodies.
