# S3 — Customer portal on the Admin API

## Overall status

**Automated verification: Pass. Mock portal lifecycle: Pass after the dashboard-field fix. Real mode: Blocked.**

All Pass results below apply to mock mode or an isolated automated fixture, not a real Admin account. Read-only calls through the real adapter returned `503 SERVER_ERROR`, “The Admin connection is not configured correctly,” for both `/healthz` and `/public/packages`. Consequently real sign-in, dashboard, invoices/receipts, users, session revocation and renewal are all **Blocked**, not Pass. No real order, payment, invitation or account change was attempted.

The managed preview stays in **mock** mode. The real check used an isolated read-only process; it did not change the managed app’s settings.

## Acceptance results

Short names in the Files column are expanded below.

| Item | Result | Files | Tested and not tested |
| --- | --- | --- | --- |
| Contract first | Pass | openapi.yaml; generated client/Zod | Browser portal operations now return Admin account/subscription/invoice/user shapes. Login and first-payment session JSON contain safe account metadata only. Renew and invite return 200 with Admin bodies. |
| Typecheck / build | Pass | All changed sources | Full `PORT=24488 BASE_PATH=/ pnpm build` includes typecheck and passes. Frontend typecheck/build also pass after the browser-found field/title fixes. Existing non-fatal Vite source-map/large-bundle warnings remain. |
| Codegen drift | Pass | generated client/Zod | Before/after generated-output SHA-256 matched: `299981c050fa904efb6cb753c37b2b4b8eb15e28e6b9e5db18223f21ffa0f0f6`. No generated types were hand-edited. |
| S3 shims removed | Pass | gateway.ts; compat.ts; portalAuth.ts; PortalLayout.tsx | Removed all 9 S3 marker locations, legacy response aliases and token marker. The 12 S4 marker locations remain unchanged. |
| Sign-in | Pass — HTTP/helpers/browser | gateway.ts; portalAuth.ts; portal-bindings.tsx | Browser proved wrong password gives the generic message, correct password signs in, and a locked account gets the exact 15-minute message. Helpers also cover unknown/invited/deleted-company examples. Auth uses the HttpOnly cookie, not a JS token/local flag. |
| Rate limit | Pass — HTTP/helper tests | portalAuth.ts; portal-bindings.tsx | Retry-After is forwarded and parsed as seconds or HTTP date. UI disables sign-in and counts down before another submission. Actual browser throttling is not deliberately flooded. |
| Dashboard API amount | Pass — HTTP/browser | portal-bindings.tsx | Checkout-created Essential HR / 10 / quarterly / WELCOME10 shows API `totalPayable: 12822`, not 427410. Browser verified reload without a token flag. No employee/month multiplication or catalogue lookup remains. |
| Dashboard fields and dates | Pass — helpers/browser after fix | portal-bindings.tsx; portal-generator.mjs | First browser pass caught industry/location/employees missing from the generated view. Fixed Account-card integration. Targeted follow-up compared all three fields with me at 375/768/1280. Package/cycle/modules/status/payment/subscription dates also render from API; calendar dates and IST helpers pass tests. |
| HRMS status / link | Pass — HTTP; Under Review browser | portal-bindings.tsx; portal-generator.mjs | Isolated fixture covers Under Review → In Progress → Ready and URL presence. Browser verified Under Review. Ready/In Progress were not forced into the running preview. Link requires Ready plus a present HTTPS URL. No dev setter was added. |
| Invoices | Pass — HTTP/browser | gateway.ts; portal-bindings.tsx; portal-generator.mjs | Browser list shows invoice number, date, gross 14247, discount 1425, GST 2308, total 15130 and Paid. No fabricated invoice period or locally calculated amount. |
| Payment receipt | Pass — HTTP/browser; physical print not tested | gateway.ts; PaymentReceipt.tsx; portal-generator.mjs | Browser opened returned HTML in its sandbox and confirmed company/receipt/plan/count/total. Print spy recorded exactly one frame.print call. Unit fixture proves another company gets 403 and CSP remains. Physical print and every receipt line were not individually checked in browser. No tax invoice/PDF generated. |
| Subscription | Pass — HTTP/browser | gateway.ts; portal-bindings.tsx | Admin subscription shape, not merged Company. Browser verified current plan and API-backed renewal. Dashboard data continues to come from me. |
| Renewal | Pass — HTTP/SDK helpers/mock browser | usePortalRenewal.ts; gateway.ts | Mock order showed ₹16,811 and correct label; verification returned session:null. IDs stayed unchanged, end date extended and dashboard refreshed to API ₹14,247. HTTP tests prove no replacement cookie/duplicate invoice. Browser fetch could not expose Set-Cookie directly. Live Razorpay remains Blocked. |
| Users / invites | Pass — HTTP/browser | gateway.ts; portal-bindings.tsx; portal-generator.mjs | Browser invitation appears as Billing Only / Invited with required email-availability note; re-invite shows duplicate message without another row. HTTP tests prove invited login is rejected. No activation/email delivery added. |
| Billing role | Pass — HTTP/browser | gateway.ts; portal-bindings.tsx; PortalLayout.tsx | Browser fixture hides Users/Renew/Invite, direct Users view shows friendly permission message, and API Users/Renew return 403. HTTP checks also cover forbidden invite and permitted read endpoints. |
| Session refresh / expiry | Pass — isolated HTTP/concurrency tests | session.ts; portalAuth.ts | Refreshes once on an upstream 401, including parallel failures. Proactively refreshed requests cannot rotate a second time. Failed refresh clears gateway session; client routes 401 to sign-in with Your session expired. |
| Logout revocation | Pass — HTTP/browser | session.ts; gateway.ts; portalAuth.ts; portal-bindings.tsx | UI confirmation POSTed server logout, then login appeared and me returned 401. HTTP replay of old cookie also gets 401 while another session remains valid. Gateway removes its credential record; Admin revokes refresh token per contract. |
| Responsive / console | Pass for exercised layouts; not every page/width combination | PortalDashboardV3.tsx; PortalLoginV3.tsx | Dashboard including added fields verified at 375/768/1280 with scrollWidth=clientWidth. Invoice table at 375 scrolls internally, not the page. Login screenshot at 375 is clean. Other private pages were exercised desktop; subscription/users tablet/mobile combinations were not separately browser-tested. No application console errors observed. |
| Real-mode acceptance | Blocked for every item | real.ts (existing adapter), configured connection | Health/packages fail configuration validation with 503. No real credentials were displayed, no production data was queried, and no real payment/receipt/logout was claimed tested. |

## Browser results

The single lifecycle pass exercised checkout-created customer → cookie sign-in/dashboard → receipt/print → invite/duplicate → renewal → dashboard refresh → logout → billing-role restrictions → expired-session routing → lockout.

- **Original purchase:** Essential HR, 10 employees, quarterly, WELCOME10; dashboard showed ₹12,822 before GST. Invoice showed gross ₹14,247, discount ₹1,425, GST ₹2,308 and total ₹15,130.
- **Actual receipt:** sandboxed HTML showed the signed-in company, receipt number, plan, cycle, count and total. One Print call was captured; no physical printer/PDF output was used.
- **Renewal:** API order total ₹16,811; labelled mock button; payment session null; same user/company; end date moved 04 Mar 2027 → 04 Jun 2027. API before-GST amount changed to ₹14,247 and dashboard displayed it.
- **Permissions:** seeded active billing-role fixture could not see Users or a Renew button. API Users/Renew returned 403; `/portal/users` showed a friendly message.
- **Auth:** successful server logout, subsequent me 401, exact expired-session and lockout messages, and generic wrong-password message all observed.
- **Found and fixed:** initial generator selector targeted a dashboard node absent from the design. Industry/location/employees were therefore missing despite correct API data. The rule now targets the real Account card. Same tester made a narrow read-only follow-up, checking these fields against API at 375/768/1280; all passed. It did not rerun payments/invites.
- **Titles:** Sign in and Confirm sign out now describe the actual page/prompt instead of retaining a previous Dashboard/Logged out title.
- **Layout clarification:** `/portal/login` intentionally retains its existing V3 header/hero with no footer, as previously agreed. Signed-in portal routes retain sidebar/content only. The first tester brief omitted this login exception; no header/hero redesign was made in response. Original “Yes, log me out” wording stays.

## Removed S3 compatibility locations

1. Gateway’s non-secret `cookie-session` constant and JS guard dependency.
2. First-payment session’s legacy token/user/company envelope. It is now safe AdminAccount metadata; upstream access/refresh credentials remain server-held.
3. Login’s legacy token envelope.
4. `browserUser`: userId/companyId aliases and status coercion.
5. `browserCompany`: flattened location, package ID/name aliases, fabricated defaults and merged HRMS/catalogue data.
6. `browserInvoice`: companyId injection and upstream receipt URL replacement.
7. Subscription’s merged Company response.
8. Renewal’s 201 response / legacy metadata shape.
9. Invite’s 201 response / old user envelope.

Related cleanup also removes receipt URL rewriting from order/payment responses. Browser receipt access is always constructed from invoiceId through the authenticated gateway; returned upstream URLs are not followed by browser code.

The protected S2 renewal-recovery endpoint remains so existing checkout links are not silently broken. It now derives its safe context from the raw renewal order/account and checks company/admin ownership. The normal S3 renewal runs in the subscription page using shared payment helpers, not by changing public checkout.

## Files changed

- `lib/api-spec/openapi.yaml`: Admin-shaped portal responses, safe first-payment account, correct 200 renewal/invite responses and cookie-only security description.
- `lib/api-client-react/src/generated/*`, `lib/api-zod/src/generated/*`: regenerated hooks/models/validators.
- `artifacts/api-server/src/admin/compat.ts`: removed only S3 user/company/invoice helpers and their old metadata type; S4 helpers remain.
- `artifacts/api-server/src/routes/gateway.ts`: raw portal contracts; cookie-backed login; safe first-payment account; role/receipt ownership guards; raw renewal response; safe recovery context.
- `artifacts/api-server/src/admin/session.ts`: one-refresh limit also covers proactive refresh; failed refresh cannot leave a usable gateway session.
- `artifacts/api-server/src/admin/mock.ts`: added an existing-active billing-role fixture for repeatable role verification. It exists only in mock mode; invited users are still inactive. Existing admin demo fixture remains.
- `artifacts/selling-website/src/pages/portal/portalAuth.ts`: cookie-only auth, legacy hint cleanup, server logout, expired-session routing, generic/lockout/429 messages and IST/calendar-date helpers.
- `artifacts/selling-website/src/pages/portal/PortalLayout.tsx`: guard now checks server me instead of sessionStorage token; standalone sidebar/content layout retained.
- `artifacts/selling-website/src/lib/v3/portal-bindings.tsx`: API account/subscription/invoice/user bindings, authoritative total, fields/statuses, dependent permissions, invite results and refreshing account data.
- `artifacts/selling-website/src/pages/portal/usePortalRenewal.ts`: shared SDK/recovery renewal controller with mock-only labelling, same-order modal retry and no session replacement.
- `artifacts/selling-website/src/pages/portal/PaymentReceipt.tsx`: authenticated HTML receipt fetch, isolated frame and Print.
- `artifacts/selling-website/scripts/portal-generator.mjs` and generated `pages/v3/PortalDashboardV3.tsx`: data/permission bindings, required industry/location and invoice columns, receipt panel and raw user IDs. Existing visual classes reused.
- `artifacts/selling-website/src/pages/portal/InvoiceSheet.tsx`: removed unused locally reconstructed invoice UI, superseded by the actual returned payment receipt.
- `artifacts/selling-website/src/pages/Checkout.tsx`: **one session-binding line only** now passes safe account data to saveSession. No pricing, validation, SDK, payment state, layout or navigation behavior changed.
- `artifacts/api-server/src/admin/s1.test.ts`: existing integration expectations updated for S3 raw bodies.
- `artifacts/api-server/src/admin/s3.test.ts`: S3 HTTP/credential/session/tenant/role/renewal checks.
- `artifacts/selling-website/src/pages/portal/portalAuth.test.ts`: message, Retry-After and date tests.
- `.agents/memory/customer-portal-scope.md`: clarified the already-authorized Admin auth migration and the payment-receipt scope.

No public pricing logic, design-reference file, header/footer, stylesheet design, or S4 form/translation was changed.

## Commands and evidence

```text
pnpm --filter @workspace/api-spec run codegen
pnpm typecheck
PORT=24488 BASE_PATH=/ pnpm build
pnpm --filter @workspace/scripts exec tsx --test \
  ../artifacts/api-server/src/admin/s1.test.ts \
  ../artifacts/api-server/src/admin/s3.test.ts \
  ../artifacts/selling-website/src/lib/checkout/s2.test.ts \
  ../artifacts/selling-website/src/pages/portal/portalAuth.test.ts

21 test groups passed, 0 failed
Codegen before/after: 299981c050fa904efb6cb753c37b2b4b8eb15e28e6b9e5db18223f21ffa0f0f6
Remaining S3 markers in application source: 0
Remaining S4 markers: 12 (unchanged)
Real adapter /healthz: 503 SERVER_ERROR, configuration validation
Real adapter /public/packages: 503 SERVER_ERROR, configuration validation
```

## Boundaries / not verified

- Real account login, rate limits, token rotation/revocation, HRMS links, receipt content and test-mode Razorpay renewal remain Blocked until the configured connection is usable. Mocks and SDK stubs do not prove those services.
- Upstream logout revokes its refresh token, not the already-issued access JWT. The gateway nevertheless rejects the old browser cookie immediately because its credential record is removed.
- Session storage and renewal ownership remain process-local, inherited from S1. API restart signs customers out and resets mock-created customers. No new database/shared session store was requested.
- Browser tests may observe SameSite=None through the public preview proxy even though the application emits Secure/HttpOnly/SameSite=Lax. Production cookie behavior is not verified.
- No invitation email delivery, invitation activation, HRMS tenant provisioning, GST tax invoice/PDF, production deployment, or GitHub push was added/performed.
