# S4 — Leads, demo, trial and tracking

## Status

**Automated contract/regression checks: Pass. Mock public-conversion browser checks: Pass after fixing the trial dropdown. Real Admin: Blocked by authentication.**

Preview remains in mock mode. Real reads used an isolated process with configured secrets; no persistent settings were changed and no real orders, leads, demos or trial requests were created for verification.

## Per-item verification

| Item | Result | Files | Tested versus not tested |
| --- | --- | --- | --- |
| Contract-first migration | Pass | lib/api-spec/openapi.yaml; generated client/Zod | Browser operations reference raw Admin lead/demo/trial/OTP/tracking/module/availability contracts. Generated outputs regenerate without changes. |
| Required lead details | Pass — automated/demo/trial/Home browser | public-forms.ts; home-handlers.ts; Contact.tsx; Resources.tsx; Chatbot.tsx; demo-runtime.ts; useTrialRequest.ts; gateway.ts | All lead callers supply company/contact/email/phone. Browser verified demo/trial fields and blocked Home blank Company without a POST. Gateway rejects empty/whitespace fields. Dedicated Contact/Resources/Chat submissions were code-reviewed, not individually browser-tested. |
| Attribution | Pass — helpers/demo browser | public-forms.ts; every lead caller | Demo lead payload verified with all five URL UTM fields, referrer:null on direct navigation and packageInterest:"25". Helpers cover non-null document referrer and fallback interest. No guessed location IDs. |
| Lead-first sequencing | Pass — source/HTTP/browser | demo-runtime.ts; useTrialRequest.ts | Browser saw leads before demo and leads before trial, with the returned raw leadId. Other lead forms submit leads directly. Payment/customer registration remains the existing order flow, not converted to a lead form. |
| Duplicate leads | Pass — HTTP/browser | gateway.ts; mock.ts | Email-only and phone-only duplicate matching tested by HTTP. Browser resubmitted the same email/phone: 200, isExisting:true, same leadId, calendar continued. |
| Availability and offsets | Pass — HTTP/browser | gateway.ts; demo-runtime.ts | Browser compared outgoing slots/owner with A3 and retained +05:30 exactly. Rendered 10 days/80 offered slots; no outside-hours picker. No toISOString conversion on submitted dates. |
| Demo cardinality / mode | Pass — HTTP/browser | demo-runtime.ts; s4.test.ts | Browser: 1 slot blocked with no POST; fourth choice refused; actual 3-slot online and 2-slot onsite submissions accepted. HTTP also rejects duplicate/outside-hours/unsupported-mode requests. |
| Slot conflict / validation | Pass — HTTP/helpers/browser fault injection | public-forms.ts; demo-runtime.ts | Browser injected one 409 and saw exact SLOT_TAKEN message, then retried a different offered slot successfully. Actual backend fixture reserves a slot and gets real 409. Helpers preserve validation fields; no live Admin conflict was created. |
| Demo confirmation | Pass — browser | demo-runtime.ts | Exact text: “Request received. Our team will confirm one of your slots.” No automatic booking/calendar-invite claim. |
| Trial signup and result | Pass — HTTP/browser | Trial.tsx; useTrialRequest.ts; gateway.ts | Browser submitted size 10, industryId 1 and raw leadId after lead success. Returned verification reached exact Pending BD Review / “Thanks. Our team will set up your trial shortly.” No synthesized URL, launch or credentials-email claim. |
| OTP wrong / expired / resent | Pass — HTTP/helpers/browser with labelled expiry injection | Trial.tsx; useTrialRequest.ts; mock.ts; s4.test.ts | Browser blocked 3-digit input, actual wrong code returned OTP_INVALID without leaving form. Injected OTP_EXPIRED showed resend; actual expiry tested in HTTP fixture. Actual resend changed code; latest matching mock dev-log code verified successfully. Old-code rejection also HTTP-tested. |
| Resend cooldown and budget | Pass — HTTP/helpers/browser cooldown | Trial.tsx; useTrialRequest.ts; mock.ts | Browser observed disabled initial guard, actual successful resend, restarted guard and remaining count 3→2. HTTP checks enforce 30s and 3/hour with Retry-After; browser did not exhaust all three or wait an hour. Real Admin enforcement remains blocked. |
| Mock SMS | Pass — code/HTTP | mock.ts | Initial and resent codes available in non-production mock API console only, matched by trialRequestId. No real OTP is logged by this gateway and no HTTP OTP getter was added. |
| Required tracking events | Pass — unit/source/browser except payment browser | analytics.ts; tracking.ts; PricingCards.tsx; Checkout.tsx; usePortalRenewal.ts | Browser observed cycle_changed, plan_selected, page_view and checkout_started with numeric package IDs. Payment_success helper/source covered; no browser payment/order was created. Payment edits are instrumentation only. |
| Tracking failures | Pass — unit/browser | analytics.ts; tracking.ts; analytics.test.ts; public-forms.test.ts | Browser rejected only tracking fetches, changed cycle and navigated to checkout; form rendered without crash. Units cover synchronous and asynchronous provider failures, network rejection and unavailable localStorage fallback. |
| Newsletter exception | Pass — HTTP/browser | home-handlers.ts; gateway.ts; OpenAPI | Browser email-only submit returned 200 accepted:true,mock:true from /mock/newsletter, showed acknowledgement and created no lead. Unit proves no Admin call even in real mode. No email delivery added. |
| Responsive | Pass for demo/trial at all three widths | Trial.tsx; Chatbot.tsx; existing V3 classes | Browser checked demo form/confirmation and trial form/OTP/pending at 375/768/1280: no horizontal page overflow or error overlay. Dedicated Contact/Resources/Chat width matrix was not separately browser-run. Original page styles/header/footer/reference files retained. |
| S4 shim removal | Pass | gateway.ts; deleted admin/compat.ts | All 12 S4 marker locations removed from application source, with consumers migrated. No S4 runtime compatibility translations remain. |
| Live Admin acceptance | Blocked | Existing real adapter; no secret values read/displayed | Real health: 200, mode:real, adminReachable:false. Demo availability and form lookups: 401 UNAUTHORIZED, “A valid API key is required”. No live conversion writes attempted. |

## Removed compatibility locations

1. Invented module presentation fields and string module IDs.
2. Shared server-side name-to-ID lookup translation.
3. Legacy “IT” industry alias.
4. Availability `bdOwnerId` / `availableSlots` aliases.
5. Newsletter masquerading as a partially blank lead; moved to an explicitly mock-only endpoint.
6. Lead `interestModule` / location-name translation and old 201 status.
7. Demo’s fabricated legacy envelope/metadata and old 201 status.
8. Trial’s company-size range and module-array translation.
9. Implicit trial lead creation with company name used as a made-up contact name.
10. Extra trial metadata / null sandbox field and old 201 status.
11. OTP verification’s legacy sandbox field.
12. Tracking’s string package-ID / browser-only field translation.

## Automated evidence

- 34 test groups passed, 0 failed across S1/S2/S3 regression and S4 tests.
- Full build/typecheck passed using existing required build environment: `PORT=24488 BASE_PATH=/ pnpm build`.
- After the browser-found dropdown fix, frontend typecheck/build and all 34 test groups passed again.
- Codegen regenerated identically before browser testing:
  `d3bddc11ee676ea98c91e5ee940fd7761cf98d6e01ad1e098a846a9ecf0f4763`
- Existing non-fatal Vite source-map/large-bundle warnings remain.
- Source stylesheet diff was empty; reference HTML untouched.
- Mock mode health confirmed before browser writes.

## Browser evidence

The initial public-conversion pass verified lead attribution/deduplication, demo slot counts/offsets/modes, confirmation, tracking failure safety, Home required company and mock newsletter.

It found a fresh-load crash when asynchronously loaded industries changed Radix's hidden select options. Replaced only that trial control with a controlled native select using the existing field styling/form context. No shared component library was swapped. The same tester then checked only the previously blocked trial flow; passing demo/tracking flows were not repeated.

Demo form and confirmation fit 375/768/1280 with no page-level horizontal overflow. Tracking fault injection was limited to the event endpoint. Demo SLOT_TAKEN was a labelled injected browser response, separately backed by actual HTTP fixture coverage.

The trial follow-up passed:

- Fresh-load industry options arrived without the former removeChild crash.
- Leads returned 200 before the trial request; request used the returned leadId, numeric companySize 10 and industryId 1.
- Three-digit input sent no verify request. Actual wrong-code request returned 400 OTP_INVALID and kept the form open.
- One labelled client-side OTP_EXPIRED injection showed the expired message and resend, not success. Real backend expiry is covered by isolated HTTP tests; a five-minute live-browser wait was not performed.
- After the actual cooldown, resend returned 200 and restarted the guard; remaining client budget changed from three to two.
- Latest resent code was read from the matching mock API console entry and used in a real verify request: 200, verified:true, provisioningStatus:Pending BD Review. No code is included in this report.
- Exact pending-review confirmation displayed without an invented URL or email-delivery claim.
- Trial request, OTP wrong/expired and pending states fit 375/768/1280 with no horizontal overflow.

No application console errors remained in the corrected trial follow-up. The initial dropdown crash was fixed; expected injected tracking/conflict/expiry failures were intentional test conditions, not claimed as live Admin results.

## Changed files

- `lib/api-spec/openapi.yaml` — raw Admin schemas/statuses; explicit mock newsletter operation.
- `lib/api-client-react/src/generated/` and `lib/api-zod/src/generated/` — generated contracts/hooks/validators.
- `artifacts/api-server/src/routes/gateway.ts` — raw S4 forwarding, mandatory field validation and mock newsletter.
- `artifacts/api-server/src/admin/compat.ts` — deleted after all remaining consumers migrated.
- `artifacts/api-server/src/admin/mock.ts` — resend cooldown, guaranteed changed resent code, mock dev SMS logs.
- `artifacts/api-server/src/admin/s1.test.ts` — updated assertions for migrated contract and realistic expired-code clock.
- `artifacts/api-server/src/admin/s4.test.ts` — lead, demo, OTP, limits, tracking and newsletter regression coverage.
- `artifacts/selling-website/src/lib/public-forms.ts` and `.test.ts` — attribution/errors and helper regressions.
- `artifacts/selling-website/src/lib/useTrialRequest.ts` — sequential lead/trial, OTP lifecycle and resend controls.
- `artifacts/selling-website/src/lib/v3/home-handlers.ts` — required company, attribution and separate mock newsletter.
- `artifacts/selling-website/src/lib/v3/demo-runtime.ts` — raw A3 slots, counts, exact offsets, errors and confirmation.
- `artifacts/selling-website/src/pages/Contact.tsx` — lead attribution and API error messages.
- `artifacts/selling-website/src/pages/Resources.tsx` — attribution/interest/errors; no unimplemented email-delivery claim.
- `artifacts/selling-website/src/components/layout/Chatbot.tsx` — required contact form before lead capture.
- `artifacts/selling-website/src/pages/Trial.tsx` — real lookup choices, required contact, exact count, OTP/resend and pending review.
- `artifacts/selling-website/src/lib/analytics.ts`, `.test.ts` and `tracking.ts` — raw event fields and failure isolation.
- `artifacts/selling-website/src/components/v3/PricingCards.tsx` — selection/cycle events and contact package-interest URL.
- `artifacts/selling-website/src/pages/Checkout.tsx` and `pages/portal/usePortalRenewal.ts` — payment-success tracking only.
- `artifacts/selling-website/scripts/port-v3.mjs` / generated `HomeV3.tsx` — mandatory Home company input.
- `.agents/memory/admin-api-transition.md` — user-defined BD ownership and pending-review boundaries.
- This report.

## Explicit limits

- No real Admin conversion acceptance while authentication is rejected.
- No real SMS or email delivery, automatic BD confirmation, calendar invitation or trial provisioning was implemented.
- No production publish, database replacement, payment logic changes or portal role/session changes.
- Mock data is in-memory; restarting the API clears created test records.
- Static trial marketing still describes the eventual 14-day sandbox; the request/result panels explicitly require verification and BD setup/review.
- No browser payment, full resend-budget exhaustion, physical SMS delivery or separate Contact/Resources/Chat responsive matrix was run.
