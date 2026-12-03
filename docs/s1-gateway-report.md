# S1 gateway implementation report

Overall: implemented with compatibility limitations; real-API acceptance is Blocked.

## Verification

- **Contract and regeneration: Pass.** Exact upstream Admin operations are referenced from openapi.yaml via admin-contract.yaml. Existing browser operation ids and required fields remain. All generated outputs were regenerated; a second generation produced identical output hashes.

- **Real and mock adapters: Pass (implementation).** Same typed request interface, mode selection, generated input/output validation, integer enforcement. Mock is the default only when ADMIN_MODE is unset; there is no silent fallback from real mode.

- **Browser compatibility: Partial.** Existing route paths and required fields are retained. API-level login/payment/trial journeys pass. Custom or partially disabled plans are temporarily excluded from the legacy numeric-only catalogue rather than given invented zero prices. See limitations below.

- **Band pricing: Pass (mock/API).** 10 employees, Essential HR, quarterly: gross 14,247 + GST 2,564 = total 16,811. WELCOME10: discount 1,425, net 12,822, GST 2,308, total 15,130. Boundaries 1/10/50/51/100/101/250/251/500, cycles 0/1/3 and invalid 501/fractional values covered.

- **Payment safety: Pass (mock and transport tests).** Create-order idempotency, changed-body rejection, repeat verify, first-completion-only session, UnderReview collision, renewal session null, invalid payment refusal. Real-mode legacy pay never simulates a successful payment.

- **Server-side sessions: Pass (application); preview cookie caveat.** Admin credentials stay in a process-local server store. Gateway emits a Secure, HttpOnly, SameSite=Lax host-only cookie. The public preview returns SameSite=None instead; HttpOnly/Secure remain. Production cookie attributes are not verified. Legacy token fields contain only cookie-session, which cannot authenticate a request. Eight concurrent portal 401 responses cause one refresh.

- **Browser sign-in journey: Pass (mock).** One testing pass through the public preview verified sign-in, dashboard rendering, reload persistence, browser-safe JSON, HttpOnly cookie invisibility to JS, 375px dashboard without horizontal overflow, local UI logout and signed-out deep-link redirect. No console/runtime errors observed. Not a full page-by-page regression pass.

- **Errors, tracing, retries: Pass (targeted tests).** Fresh call UUIDs, response request-id echo, generated validation, safe error envelopes, 429 Retry-After propagation, secret redaction, 10-second timeout. Only create/verify POSTs with a stable idempotency key can be retried once.

- **Mock parity: Pass (tested rules).** Two band-priced fixture packages; custom prices null; integer totals; leads deduplicate by email/phone; working-hours slots; OTP invalid/expired/resend; lockout; invitation activation disabled; company-scoped receipts and role checks.

- **Configured real Admin acceptance: Blocked.** Read-only forced-real checks stopped at configuration validation (503). ADMIN_BASE_URL is not an HTTPS URL ending in /api/WebsiteCustomerPortal; the configured API key also looks placeholder-like. No API key was sent to that address. Real health=true and real package ids 25/26 have NOT been verified.

- **Secret isolation: Pass (code/canary tests); real credentials unverified.** No credentials were copied into source, logs or browser JSON by the new code. Canary-key/password error redaction and no-token browser responses were tested. A literal scan of the configured placeholder-like key matched pre-existing generic source text, so it is not evidence of a newly introduced secret leak and cannot validate a real private key.

- **Typecheck and build: Pass.** pnpm typecheck passes. Full build passes with workflow-equivalent PORT=24488 BASE_PATH=/ environment. Existing source-map diagnostics, use-client warnings and large-bundle warnings remain non-fatal. No deployment performed.

- **UI/design scope: Pass (source scope).** No files under artifacts/selling-website or design-reference changed. All 12 checked public routes return HTTP 200; a fresh Home screenshot has no runtime/console error. This is not a full visual parity audit.

## Current preview

Health: `{"mode":"mock","adminReachable":null}`. Package response HTTP 200; browser ids: 25, 26. These are MOCK results, not evidence of a real Admin connection.

## Files by responsibility

- `lib/api-spec/openapi.yaml; lib/api-spec/admin-contract.yaml`: Contract-first browser/upstream split, Admin schemas, errors and added gateway endpoints.
- `lib/api-spec/orval.config.ts`: Pin Zod 3 output to match the installed validation runtime.
- `lib/api-client-react/src/generated/*; lib/api-zod/src/generated/*`: Regenerated client hooks/types and validators; not hand-edited.
- `artifacts/api-server/src/admin/{protocol,real,mock,catalogue,index}.ts`: Adapter interface, transport, validation, mock rules and fixtures, mode selection.
- `artifacts/api-server/src/admin/{session,compat}.ts`: Server-only credentials, refresh mutex and marked browser translations.
- `artifacts/api-server/src/routes/gateway.ts; routes/index.ts; app.ts`: Preserved browser routes, added endpoints, cookie handling, origin checks and normalized errors. Former mock route modules remain unmounted.
- `artifacts/api-server/src/admin/s1.test.ts`: Ten targeted adapter/session/gateway test groups.
- `scripts/write-s1-report.mjs; docs/s1-gateway-report.md`: Report and full extracted shim inventory. Generated evidence is kept out of Git.
- `.agents/memory/*`: Preserved migration boundaries and the user-supplied band-pricing correction for later steps.

## Limitations and untested items

- The legacy PackagePrices TypeScript contract requires numbers for every cycle. Changing it to nullable would break existing page code, which S1 forbids. The legacy catalogue therefore exposes only non-custom packages with all three cycles enabled. Raw Admin/mock custom plans retain null prices and cannot be purchased. Restoring custom/partially enabled cards using the new contract belongs in S2; this is an explicit S1 compatibility limitation, not a claim of full catalogue parity.

- The unchanged checkout estimate and dashboard display still multiply prices by employees/months. Gateway monetary responses are authoritative band totals as requested. These visible client calculations must be replaced in S2/S3; S1 does not claim their displayed estimates are correct.

- Razorpay browser Checkout is not added in S1. The old mock pay button works only in mock mode. In real mode, pay/verify requires actual Razorpay success values and never grants access based on a simulated click. No real order, payment, lead or customer was created during verification.

- The current UI logout clears browser sessionStorage only. A server logout/revocation endpoint is implemented and API-tested; wiring the existing button to it is deferred to S3. Do not interpret client-only logout as server-side revocation.

- Sessions and compatibility order/trial metadata are process-local, not persistent or shared across replicas. Restarting signs customers out. Use a shared secure session store before multi-instance production operation. Upstream order data remains in Admin; some legacy-only metadata cannot be reconstructed from its limited order-status response after restart.

- Cookie evidence: local proxy response emits SameSite=Lax; the same login over the public preview returns SameSite=None. Both preserve HttpOnly and Secure. Origin/Fetch-Metadata checks protect mutating routes. Production cookie behavior has not been tested; an end-to-end SameSite=Lax acceptance cannot be claimed from this preview.

- The reference supplies exact prices for package 25 only. Mock package 26 is labelled Mock HR Plus and uses the same example tiers as a synthetic contract fixture; its prices/name are NOT asserted to match the real package 26.

- Legacy trial signup does not collect a contact name or create a lead. Its S4 shim creates/deduplicates the lead first and uses the submitted company name as the legacy contact label. Unknown optional lead/trial lookup labels are omitted, not mapped to invented ids. Checkout lookup names remain strict.

- OTP verification now truthfully returns Pending BD Review and a null sandboxUrl. Existing trial success copy/UI is untouched until S4. Invited users cannot sign in, in line with the real contract.

- The existing dev HRMS route remains mock-only in S1 for backward compatibility and returns 403 in real mode; it never calls the internal-key endpoint. It is marked for removal in S2.

- No real customer login, upstream refresh, live receipt, real Razorpay payment/webhook, SMS delivery or production deployment was verified. The Admin reference itself says several of those upstream integrations remain unverified/deferred.

- The upstream-only /WebsiteCustomerPortal operation namespace in the OpenAPI document describes the Admin boundary, not public browser proxy routes. Frontend migrations must use safe gateway routes, never expose raw Admin login/refresh/session responses, and retain server-held credentials after removing compatibility shims.

## Full COMPAT inventory (31 marked locations)

### 1. S2 — artifacts/api-server/src/admin/compat.ts:9

```ts
// COMPAT: remove in S2 (pricing, checkout). Legacy package ids and cycle names
// remain accepted; every outgoing Admin request uses integer ids/cycles.
```

### 2. S2 — artifacts/api-server/src/admin/compat.ts:22

```ts
// COMPAT: remove in S2 (pricing, checkout). Retain every legacy marketing field;
// source all monetary values from Admin, never convert band totals to unit rates.
```

### 3. S2 — artifacts/api-server/src/admin/compat.ts:25

```ts
// COMPAT: remove in S2 (pricing, checkout). The legacy TypeScript contract
// requires numeric prices. Return only enabled purchasable catalogue entries
// in S1 rather than inventing a zero price for a custom/unavailable plan.
```

### 4. S4 — artifacts/api-server/src/admin/compat.ts:39

```ts
// COMPAT: remove in S4 (leads, demo, trial, tracking). Supply the old module
// presentation fields without fabricating Admin functionality.
```

### 5. S2 — artifacts/api-server/src/admin/compat.ts:45

```ts
// COMPAT: remove in S2 (pricing, checkout). Legacy location names are resolved
// against real lookups; unknown names are rejected, not mapped to invented ids.
```

### 6. S4 — artifacts/api-server/src/admin/compat.ts:47

```ts
// COMPAT: remove in S4 (leads, demo, trial, tracking). Reuse name lookup for lead/trial inputs.
```

### 7. S4 — artifacts/api-server/src/admin/compat.ts:54

```ts
// COMPAT: remove in S4 (leads, demo, trial, tracking). The trial form uses
// "IT"; resolve that known label to the actual lookup, never invent an id.
```

### 8. S3 — artifacts/api-server/src/admin/compat.ts:69

```ts
// COMPAT: remove in S3 (portal). Old pages expect userId/companyId and a flat
// company, whereas Admin returns user.id, company.id and nested location.
```

### 9. S3 — artifacts/api-server/src/admin/compat.ts:74

```ts
// COMPAT: remove in S3 (portal). Keep the flat Company envelope and old field names.
```

### 10. S3 — artifacts/api-server/src/admin/compat.ts:87

```ts
// COMPAT: remove in S3 (portal). Preserve companyId on invoices and rewrite
// receipt URLs to the authenticated gateway, never expose upstream URLs.
```

### 11. S2 — artifacts/api-server/src/admin/compat.ts:93

```ts
// COMPAT: remove in S2 (pricing, checkout). Preserve old order names/status and
// nullable portalSession; add Razorpay metadata without leaking credentials.
```

### 12. S3 — artifacts/api-server/src/routes/gateway.ts:18

```ts
// COMPAT: remove in S3 (portal). The old JS guard requires a truthy token field.
// This constant is NOT an authentication credential. Only the HttpOnly cookie
// authenticates browser requests; Admin tokens are never serialised.
```

### 13. S2 — artifacts/api-server/src/routes/gateway.ts:42

```ts
// COMPAT: remove in S2 (pricing, checkout). Preserve the old renewal-order
// ownership/admin guard while checkout still uses the legacy order routes.
```

### 14. S4 — artifacts/api-server/src/routes/gateway.ts:92

```ts
// COMPAT: remove in S4 (leads, demo, trial, tracking). Retain the old owner
// and slot names alongside the exact offset-bearing Admin slot strings.
```

### 15. S2 — artifacts/api-server/src/routes/gateway.ts:109

```ts
// COMPAT: remove in S2 (pricing, checkout). Old coupon requests use string ids/cycles.
```

### 16. S4 — artifacts/api-server/src/routes/gateway.ts:118

```ts
// COMPAT: remove in S4 (leads, demo, trial, tracking). Newsletter remains
// explicitly mock-only: there is no email-only Admin newsletter endpoint.
```

### 17. S4 — artifacts/api-server/src/routes/gateway.ts:124

```ts
// COMPAT: remove in S4 (leads, demo, trial, tracking). Rename interestModule,
// resolve legacy location names, and retain the browser's 201 success status.
```

### 18. S4 — artifacts/api-server/src/routes/gateway.ts:136

```ts
// COMPAT: remove in S4 (leads, demo, trial, tracking). Restore leadId,
// preferredSlots, createdAt and 201; do not change returned Admin times.
```

### 19. S4 — artifacts/api-server/src/routes/gateway.ts:145

```ts
// COMPAT: remove in S4 (leads, demo, trial, tracking). Legacy forms send
// size text and module arrays; Admin requires a numeric size and module text.
```

### 20. S4 — artifacts/api-server/src/routes/gateway.ts:149

```ts
// COMPAT: remove in S4 (leads, demo, trial, tracking). The old trial form
// never creates a lead or asks a contact name. Use the submitted company
// name for that legacy contact label, and create/deduplicate the lead first.
```

### 21. S4 — artifacts/api-server/src/routes/gateway.ts:162

```ts
// COMPAT: remove in S4 (leads, demo, trial, tracking). Keep old trial fields
// and 201; a trial stays pending BD review, never fabricate a sandbox URL.
```

### 22. S4 — artifacts/api-server/src/routes/gateway.ts:170

```ts
// COMPAT: remove in S4 (leads, demo, trial, tracking). Preserve sandboxUrl
// as null; Admin errors retain OTP_INVALID / OTP_EXPIRED rather than faking success.
```

### 23. S2 — artifacts/api-server/src/routes/gateway.ts:181

```ts
// COMPAT: remove in S2 (pricing, checkout). Translate company and legacy
// lookup names; keep passwords only for this one outbound registration call.
```

### 24. S2 — artifacts/api-server/src/routes/gateway.ts:200

```ts
// COMPAT: remove in S2 (pricing, checkout). Keep the old mock pay button.
// This branch cannot run against the real Admin adapter.
```

### 25. S3 — artifacts/api-server/src/routes/gateway.ts:220

```ts
// COMPAT: remove in S3 (portal). First-payment session keeps the old
// user/company/token fields, but token is only a non-secret UI marker.
```

### 26. S3 — artifacts/api-server/src/routes/gateway.ts:244

```ts
// COMPAT: remove in S3 (portal). Preserve the old login response envelope.
```

### 27. S3 — artifacts/api-server/src/routes/gateway.ts:269

```ts
// COMPAT: remove in S3 (portal). Old subscription reads return a Company.
```

### 28. S3 — artifacts/api-server/src/routes/gateway.ts:278

```ts
// COMPAT: remove in S3 (portal). Preserve the 201/orderId renewal response
// and checkout metadata required by the existing renewal link.
```

### 29. S2 — artifacts/api-server/src/routes/gateway.ts:290

```ts
// COMPAT: remove in S2 (pricing, checkout). Retain the existing dev route
// only for the mock; never forward it to the Admin internal-key endpoint.
```

### 30. S3 — artifacts/api-server/src/routes/gateway.ts:306

```ts
// COMPAT: remove in S3 (portal). Preserve the invitation's 201 response.
```

### 31. S4 — artifacts/api-server/src/routes/gateway.ts:313

```ts
// COMPAT: remove in S4 (leads, demo, trial, tracking). Strip browser-only
// analytics fields and translate packageId to the Admin integer.
```

## Changed-file manifest

- `.agents/memory/admin-api-transition.md`
- `.agents/memory/api-codegen-esm-paths.md`
- `.agents/memory/customer-portal-scope.md`
- `artifacts/api-server/src/admin/catalogue.ts`
- `artifacts/api-server/src/admin/compat.ts`
- `artifacts/api-server/src/admin/index.ts`
- `artifacts/api-server/src/admin/mock.ts`
- `artifacts/api-server/src/admin/protocol.ts`
- `artifacts/api-server/src/admin/real.ts`
- `artifacts/api-server/src/admin/s1.test.ts`
- `artifacts/api-server/src/admin/session.ts`
- `artifacts/api-server/src/app.ts`
- `artifacts/api-server/src/routes/gateway.ts`
- `artifacts/api-server/src/routes/index.ts`
- `docs/s1-gateway-report.md`
- `lib/api-client-react/src/generated/api.schemas.ts`
- `lib/api-client-react/src/generated/api.ts`
- `lib/api-spec/admin-contract.yaml`
- `lib/api-spec/openapi.yaml`
- `lib/api-spec/orval.config.ts`
- `lib/api-zod/src/generated/api.ts`
- `lib/api-zod/src/generated/types/adminAccount.ts`
- `lib/api-zod/src/generated/types/adminAvailability.ts`
- `lib/api-zod/src/generated/types/adminCitiesParams.ts`
- `lib/api-zod/src/generated/types/adminCompany.ts`
- `lib/api-zod/src/generated/types/adminCompanyHrmsSetupStatus.ts`
- `lib/api-zod/src/generated/types/adminCountry.ts`
- `lib/api-zod/src/generated/types/adminCouponInput.ts`
- `lib/api-zod/src/generated/types/adminCouponResult.ts`
- `lib/api-zod/src/generated/types/adminCreatedOrder.ts`
- `lib/api-zod/src/generated/types/adminCreatedOrderCurrency.ts`
- `lib/api-zod/src/generated/types/adminCreatedOrderStatus.ts`
- `lib/api-zod/src/generated/types/adminCycle.ts`
- `lib/api-zod/src/generated/types/adminCycleName.ts`
- `lib/api-zod/src/generated/types/adminDemoAvailabilityParams.ts`
- `lib/api-zod/src/generated/types/adminDemoInput.ts`
- `lib/api-zod/src/generated/types/adminDemoResult.ts`
- `lib/api-zod/src/generated/types/adminDemoResultStatus.ts`
- `lib/api-zod/src/generated/types/adminError.ts`
- `lib/api-zod/src/generated/types/adminErrorCode.ts`
- `lib/api-zod/src/generated/types/adminErrorFields.ts`
- `lib/api-zod/src/generated/types/adminFeature.ts`
- `lib/api-zod/src/generated/types/adminHrms.ts`
- `lib/api-zod/src/generated/types/adminHrmsHrmsSetupStatus.ts`
- `lib/api-zod/src/generated/types/adminInviteInput.ts`
- `lib/api-zod/src/generated/types/adminInviteInputRole.ts`
- `lib/api-zod/src/generated/types/adminInvoice.ts`
- `lib/api-zod/src/generated/types/adminLeadInput.ts`
- `lib/api-zod/src/generated/types/adminLeadResult.ts`
- `lib/api-zod/src/generated/types/adminLeadResultStatus.ts`
- `lib/api-zod/src/generated/types/adminLocation.ts`
- `lib/api-zod/src/generated/types/adminLoginInput.ts`
- `lib/api-zod/src/generated/types/adminLookups.ts`
- `lib/api-zod/src/generated/types/adminModule.ts`
- `lib/api-zod/src/generated/types/adminNamedId.ts`
- `lib/api-zod/src/generated/types/adminOk.ts`
- `lib/api-zod/src/generated/types/adminOrderInput.ts`
- `lib/api-zod/src/generated/types/adminOrderStatus.ts`
- `lib/api-zod/src/generated/types/adminOrderStatusCurrency.ts`
- `lib/api-zod/src/generated/types/adminOrderStatusStatus.ts`
- `lib/api-zod/src/generated/types/adminOtpInput.ts`
- `lib/api-zod/src/generated/types/adminOtpResult.ts`
- `lib/api-zod/src/generated/types/adminPackage.ts`
- `lib/api-zod/src/generated/types/adminPaymentInput.ts`
- `lib/api-zod/src/generated/types/adminPaymentResult.ts`
- `lib/api-zod/src/generated/types/adminPaymentResultStatus.ts`
- `lib/api-zod/src/generated/types/adminPortalUser.ts`
- `lib/api-zod/src/generated/types/adminPortalUserRole.ts`
- `lib/api-zod/src/generated/types/adminPrices.ts`
- `lib/api-zod/src/generated/types/adminPricingTier.ts`
- `lib/api-zod/src/generated/types/adminRefreshInput.ts`
- `lib/api-zod/src/generated/types/adminSession.ts`
- `lib/api-zod/src/generated/types/adminSessionUser.ts`
- `lib/api-zod/src/generated/types/adminSessionUserRole.ts`
- `lib/api-zod/src/generated/types/adminSlot.ts`
- `lib/api-zod/src/generated/types/adminSlotInput.ts`
- `lib/api-zod/src/generated/types/adminStatesParams.ts`
- `lib/api-zod/src/generated/types/adminSubscription.ts`
- `lib/api-zod/src/generated/types/adminSubscriptionHrmsSetupStatus.ts`
- `lib/api-zod/src/generated/types/adminTrackInput.ts`
- `lib/api-zod/src/generated/types/adminTrackResult.ts`
- `lib/api-zod/src/generated/types/adminTrialInput.ts`
- `lib/api-zod/src/generated/types/adminTrialResult.ts`
- `lib/api-zod/src/generated/types/bdAvailability.ts`
- `lib/api-zod/src/generated/types/company.ts`
- `lib/api-zod/src/generated/types/companyBillingCycle.ts`
- `lib/api-zod/src/generated/types/companyHrmsSetupStatus.ts`
- `lib/api-zod/src/generated/types/companyStatus.ts`
- `lib/api-zod/src/generated/types/couponValidationInput.ts`
- `lib/api-zod/src/generated/types/couponValidationInputBillingCycle.ts`
- `lib/api-zod/src/generated/types/couponValidationResult.ts`
- `lib/api-zod/src/generated/types/demoRequest.ts`
- `lib/api-zod/src/generated/types/demoRequestInput.ts`
- `lib/api-zod/src/generated/types/demoRequestInputMode.ts`
- `lib/api-zod/src/generated/types/demoSlot.ts`
- `lib/api-zod/src/generated/types/gatewayHealth200.ts`
- `lib/api-zod/src/generated/types/gatewayHealth200Mode.ts`
- `lib/api-zod/src/generated/types/getFormCitiesParams.ts`
- `lib/api-zod/src/generated/types/getFormStatesParams.ts`
- `lib/api-zod/src/generated/types/healthStatus.ts`
- `lib/api-zod/src/generated/types/healthStatus8c14f5a.ts`
- `lib/api-zod/src/generated/types/index.ts`
- `lib/api-zod/src/generated/types/inviteUserInput.ts`
- `lib/api-zod/src/generated/types/invoice.ts`
- `lib/api-zod/src/generated/types/lead.ts`
- `lib/api-zod/src/generated/types/leadInput.ts`
- `lib/api-zod/src/generated/types/moduleContent.ts`
- `lib/api-zod/src/generated/types/moduleFeature.ts`
- `lib/api-zod/src/generated/types/onlineOrder.ts`
- `lib/api-zod/src/generated/types/onlineOrderGateway.ts`
- `lib/api-zod/src/generated/types/orderInput.ts`
- `lib/api-zod/src/generated/types/orderInputBillingCycle.ts`
- `lib/api-zod/src/generated/types/orderInputGateway.ts`
- `lib/api-zod/src/generated/types/otpVerificationInput.ts`
- `lib/api-zod/src/generated/types/otpVerificationResult.ts`
- `lib/api-zod/src/generated/types/package.ts`
- `lib/api-zod/src/generated/types/packagePrices.ts`
- `lib/api-zod/src/generated/types/portalAccount.ts`
- `lib/api-zod/src/generated/types/portalLoginInput.ts`
- `lib/api-zod/src/generated/types/portalLoginResponse.ts`
- `lib/api-zod/src/generated/types/portalRenewal.ts`
- `lib/api-zod/src/generated/types/portalSession.ts`
- `lib/api-zod/src/generated/types/portalUser.ts`
- `lib/api-zod/src/generated/types/portalUserRole.ts`
- `lib/api-zod/src/generated/types/portalUserStatus.ts`
- `lib/api-zod/src/generated/types/trackAck.ts`
- `lib/api-zod/src/generated/types/trackEventInput.ts`
- `lib/api-zod/src/generated/types/trackEventInputPreviousVariant.ts`
- `lib/api-zod/src/generated/types/trackEventInputTheme.ts`
- `lib/api-zod/src/generated/types/trackEventInputVariant.ts`
- `lib/api-zod/src/generated/types/trialRequest.ts`
- `lib/api-zod/src/generated/types/trialRequestInput.ts`
- `scripts/write-s1-report.mjs`
