# S2 — Pricing, lookups and checkout

## Status

S2 implementation, automated checks and the mock browser journey pass. Live Admin/Razorpay verification is **Blocked**, not passed: read-only requests through the real adapter returned `503 SERVER_ERROR`, “The Admin connection is not configured correctly.” The configured Admin base URL still fails the connection requirements. No real order or charge was created. The running preview remains in mock mode.

## Acceptance evidence

Short file names in this table are expanded in “Files changed” below.

| Item | Result | Files | Tested / not tested |
| --- | --- | --- | --- |
| Contract, typecheck and build | Pass | openapi.yaml; generated client/Zod | OpenAPI updated first; client and Zod regenerated. Full `pnpm typecheck` and `PORT=24488 BASE_PATH=/ pnpm build` pass. Frontend typecheck/build also pass after the browser fixes. Existing non-fatal Vite source-map and large-bundle warnings remain. |
| Codegen drift | Pass | generated client/Zod | Two generated-output hashes matched: `f35881998a2d9c4f7a0c96cacd612993c4f6ce9c27a61b72d79867b1f02c76da`. |
| Band pricing | Pass — automated / browser | pricing.ts; PricingCards.tsx; Checkout.tsx | Essential HR, 10 employees, quarterly: gross ₹14,247, discount ₹0, GST ₹2,564, total ₹16,811. Pricing and checkout show the breakdown and Estimate label. No multiplication by employees or months. |
| WELCOME10 | Pass — automated / browser | PricingCards.tsx; Checkout.tsx; gateway.ts | Discount ₹1,425, net ₹12,822, GST ₹2,308, total ₹15,130. Coupon Apply calls validation. Invalid coupons remain a neutral message, not a failed-order state. |
| Counts and cycles | Pass — automated / browser | pricing.ts; PricingCards.tsx; CheckoutFields.tsx | Browser checked 1, 50, 51, 250, 500, 501 and all three cycles. Automated checks also reject zero, fractions and NaN and cover the mock 51–100 / 101–250 split. |
| Custom / partial plans | Pass — API / automated; custom browser | compat.ts; gateway.ts; PricingCards.tsx; pricing.ts | Custom appears as Contact Sales with no price. Custom/partial packages are no longer filtered. Disabled cycle is unpurchasable; partial fixture works on an enabled cycle in automated tests. Partial plans were not browser-tested because the running mock catalogue has no partial fixture. |
| Checkout fields and lookups | Pass — API / browser | CheckoutFields.tsx; gateway.ts | Native dependent dropdowns use numeric lookup IDs. India → Karnataka → Bengaluru works; West Bengal clears the city and offers only Kolkata. Parent changes clear dependent values. Real mode does not use static labels. |
| Validation | Pass — automated / browser | CheckoutFields.tsx; Checkout.tsx; gateway.ts | Weak password and bad GSTIN show field errors; show/hide toggles both password fields. Duplicate email produces the exact requested sign-in message and no order. Upstream field errors map to form fields. |
| Order creation | Pass — HTTP / browser | Checkout.tsx; gateway.ts; openapi.yaml | Browser POST contained numeric package/cycle/lookup IDs, coupon, required company/contact fields and a 36-character Idempotency-Key, but no client amounts. HTTP tests confirm same-key replay returns the same order. Returned totals replace Estimate. Password and its in-memory retry snapshot are discarded on success. |
| Mock mode | Pass — HTTP / browser | Checkout.tsx; gateway.ts; openapi.yaml | Label is exactly Mock payment (test mode). Browser loaded no Razorpay script. Payment reached dashboard and `/api/portal/me` returned 200. Real-adapter mock endpoint rejection returns 403 in HTTP tests. |
| Razorpay wiring | Pass — SDK boundary test; live Blocked | razorpay.ts; Checkout.tsx; gateway.ts | SDK receives returned public key/order ID/exact paise/INR/prefill. Callback identifiers map to the Admin verify body. No private Razorpay key reaches the browser. No live SDK transaction was attempted. |
| Modal close / same order | Pass — boundary test / browser reload; live modal untested | razorpay.ts; Checkout.tsx | SDK stub closes/reopens the same order. Browser reload preserved the actual created order with no second creation. Controller permits a new registration order only after expiry. Password is not persisted. |
| Payment outcomes | Pass — automated; Paid-session browser | Checkout.tsx; gateway.ts; recovery.ts | Only Paid can establish a session. Browser proved Paid → authenticated dashboard. Repeat/session-null, UnderReview and PAYMENT_INVALID are covered by HTTP/helper checks, not full browser scenarios. Status polling never supplies a session. |
| Verification recovery | Pass — automated, not browser | recovery.ts; Checkout.tsx; protocol.ts; real.ts | One retry with the same key; gateway retries disabled for this call. Poll every 3 seconds up to 60 seconds; Paid/UnderReview stop. PAYMENT_INVALID is not retried automatically. Unknown outcome prevents another charge and offers status/support. |
| Success page | Pass — implementation / result contracts | Checkout.tsx | Invoice number and final total shown when supplied, with sign-in/portal links. Paid with session navigated to dashboard in browser. Session-null success page was not separately browser-driven. UnderReview invents no invoice. |
| Dev cleanup | Pass — HTTP / source | gateway.ts; conversions.ts; portal.ts; openapi.yaml; Checkout.tsx | Dev HRMS and old `/pay` paths return 404. No `?dev=1` control or Prototype checkout text remains. |
| Public formula cleanup | Pass — source; agreed S3 exception | PricingCards.tsx; pricing.ts; Checkout.tsx | No per-employee or ×-months calculation remains in public pricing/checkout. Portal’s old calculation is intentionally unchanged for S3. |
| Responsive browser journey | Pass | PricingCards.tsx; Checkout.tsx; CheckoutFields.tsx | Pricing and checkout Payment at 375/768/1280: scrollWidth equals clientWidth, no right-edge overflow, controls usable. Full-page 375 checkout Details screenshot also renders correctly. Initial dropdown crash and CTA hit interception were fixed and retested. |
| Console/runtime | Pass — observed checks; no full console archive | CheckoutFields.tsx; PricingCards.tsx | Final screenshot and checkout checks showed only Vite/React DevTools messages, no runtime overlay/error. Final workflows run cleanly. A complete console archive of every browser action was not captured. |
| Real payment end to end | Blocked | real.ts; razorpay.ts; Checkout.tsx | Real health/packages fail configuration validation with 503 before sending a key upstream. No test Razorpay payment, capture, webhook or live account creation was performed. |

## Browser evidence

The first browser pass verified pricing and found a client-side dropdown removal crash plus an animated card intercepting the previous plan’s CTA. Checkout’s async selectors were changed to stable native options; existing input treatment was retained. Card stacking was corrected without changing the original animations/stylesheets. The same tester then retried only the previously blocked checkout journey, which passed.

- Pricing: 10 quarterly ₹16,811; 51 quarterly ₹30,263; 500 quarterly ₹1,10,975; 501 validation/unavailable. Monthly and Annual were also checked.
- Coupon: ₹1,425 discount and ₹15,130 total; correct numeric plan/cycle/count/coupon URL reached checkout.
- Form: dependent city reset, weak password, GSTIN, show/hide and duplicate-email handling passed.
- Order: POST returned 200 with gross 14,247, discount 1,425, GST 2,308, total 15,130 and amountPaise 1,513,000. The Payment panel showed those final amounts.
- Reload: same order ID, no second order. Mock button correctly labelled; Razorpay absent from the page.
- Payment: mock payment returned 200, navigation reached dashboard, and `/api/portal/me` returned 200 with only user/company keys and no accessToken/refreshToken.
- The browser’s 14-character portal marker is the intentionally retained S3 `cookie-session` marker, not an Admin access/refresh token. Actual credentials remain server-side.
- The dashboard’s ₹4,27,410 display was observed. It is the explicitly deferred S3 calculation (14,247 × 10 × 3), not the S2 order/paid amount, which is ₹15,130.
- Reused the same tester for the targeted fix; no second full browser matrix was run.

## Removed S2 compatibility translations

All **10 S2-marked locations** were removed; no `COMPAT: remove in S2` marker remains in the active adapter or gateway.

1. `admin/compat.ts`: legacy package-ID aliases and string billing cycles.
2. `admin/compat.ts`: Admin packages translated to legacy marketing/package fields.
3. `admin/compat.ts`: non-null price restriction that omitted custom and partially enabled plans.
4. `admin/compat.ts`: checkout’s name-to-ID location translation. The separate S4 lookup-name helper remains for the unchanged lead/trial forms.
5. `admin/compat.ts`: legacy order field/status translation and `portalSession` envelope.
6. `routes/gateway.ts`: legacy renewal-checkout guard marker. Tenant/admin ownership checks remain as a normal security requirement, not a data translation.
7. `routes/gateway.ts`: coupon string-ID/cycle translation.
8. `routes/gateway.ts`: registration company/location-name translation and legacy 201/order response.
9. `routes/gateway.ts`: legacy `/pay` simulation. Replaced by an explicitly named, mock-mode-only payment endpoint.
10. `routes/gateway.ts`: mock HRMS development route.

All **21 S3/S4 marker locations** remain. Login/user/company/invoice/renewal envelopes, lead/demo/trial forms and tracking behavior are not migrated here. The S3 first-payment account projection is retained inside S2’s new safe `session` field; it never exposes Admin access/refresh credentials.

## Files changed by responsibility

- `lib/api-spec/openapi.yaml`: exact Admin packages/coupon/order contracts, safe payment response, explicit mock endpoint and own-renewal checkout context; removed old pay/dev endpoints.
- `lib/api-client-react/src/generated/*`, `lib/api-zod/src/generated/*`: regenerated hooks, models and validators; no hand edits.
- `artifacts/api-server/src/admin/compat.ts`: removed S2 translations; retained S3/S4 helpers.
- `artifacts/api-server/src/admin/{protocol,real}.ts`: explicit transport retry control for browser-owned verification recovery.
- `artifacts/api-server/src/routes/gateway.ts`: contract-preserving requests, field errors, required idempotency keys, safe session handling, mock-only payment, order status and protected renewal context.
- `artifacts/api-server/src/routes/conversions.ts`: removed obsolete order/pay/read handlers from the retired, unmounted prototype router, which no longer match the generated S2 contract. Its legacy helper and S4 handlers are otherwise retained.
- `artifacts/api-server/src/routes/portal.ts`: removed only the obsolete HRMS dev handler/import from the retired router.
- `artifacts/selling-website/src/components/v3/PricingCards.tsx`: real package features and band prices, count/cycle/coupon controls, honest custom/disabled states. Existing card classes remain.
- `artifacts/selling-website/src/components/checkout/CheckoutFields.tsx`: typed fields, dependent lookups, validation and password visibility.
- `artifacts/selling-website/src/pages/Checkout.tsx`: order/payment state, server totals, mode gating, Razorpay and mock flow, recovery and results within the existing AppLayout/card structure.
- `artifacts/selling-website/src/lib/checkout/{pricing,razorpay,recovery}.ts`: focused pure pricing, SDK loading and verification recovery.
- `artifacts/selling-website/src/components/pricing/websitePackages.ts`, `pages/Compare.tsx`: approved binding-only mappings for the existing comparison view. Null prices remain null; no comparison redesign.
- `artifacts/selling-website/src/lib/v3/portal-bindings.tsx`: approved numeric-ID, feature-name and nullable-price access updates only. Existing portal formula/behavior remains for S3.
- `artifacts/api-server/src/admin/s1.test.ts`, `artifacts/selling-website/src/lib/checkout/s2.test.ts`: 15 targeted test groups.
- `.agents/memory/admin-api-transition.md`: recorded the user-approved binding-only scope exception.
- `.agents/memory/api-codegen-esm-paths.md`: recorded why codegen should finish before browser verification rather than run during it.

No header, footer, stylesheet, V3 reference, generated V3 page markup, portal layout, portal sign-in/logout UI, or lead/demo/trial form was edited. Added fields/controls and payment result messages are the functional changes requested by S2, not a new visual direction.

## Commands / evidence

```text
pnpm --filter @workspace/api-spec run codegen
pnpm typecheck
PORT=24488 BASE_PATH=/ pnpm build
pnpm --filter @workspace/scripts exec tsx --test \
  ../artifacts/api-server/src/admin/s1.test.ts \
  ../artifacts/selling-website/src/lib/checkout/s2.test.ts

15 tests, 15 passed, 0 failed
GET /api/health -> 200 {"mode":"mock","adminReachable":null}
GET /api/public/packages -> 200; IDs 25, 26, 27; tiers retained; custom prices null
GET /api/public/lookups -> 200
GET /api/public/lookups/states?countryId=1 -> 200
GET /api/public/lookups/cities?stateId=12 -> 200
Forced-real GET /healthz -> 503 SERVER_ERROR (configuration validation)
Forced-real GET /public/packages -> 503 SERVER_ERROR (configuration validation)
```

## Remaining boundaries

- Real Admin and Razorpay behavior is not proved by mock fixtures or the SDK stub. It stays Blocked until usable connection settings and upstream test-payment support exist.
- The portal amount formula remains historical until S3, as explicitly agreed. S2 does not claim that its total display is correct.
- S1’s process-local session store and renewal-checkout metadata remain process-local. An API restart signs users out and can lose an unvisited renewal checkout’s gateway context; no database/storage migration was requested or added.
- Mock package 26 remains a labelled synthetic fixture. Its name/prices are not a claim about real Admin package 26.
- Cookie security remains server-held, Secure and HttpOnly; application SameSite=Lax is still subject to the preview’s observed SameSite=None rewriting. Production cookie attributes remain unverified.
- No deployment or GitHub push was performed.
