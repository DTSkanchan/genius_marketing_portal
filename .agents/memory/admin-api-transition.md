---
name: Admin API transition
description: User-approved compatibility boundaries for the staged migration to the real Genius Admin API.
---

S1 must keep the browser-facing `/api/*` routes and response shapes backward-compatible, with no page changes. Translate real-Admin shapes to existing browser shapes inside the gateway adapter. New fields may be added; nothing existing may be removed or renamed. Mark each shim `// COMPAT: remove in S2/S3/S4` and list every shim in the S1 report.

**Why:** The user explicitly added this rule to resolve the conflict between adopting the Admin contract and keeping the existing pages unchanged during S1.

**How to apply:** In S2, S3 and S4, remove the COMPAT shims belonging to that step and switch the corresponding pages to the new contract. Do not remove shims needed by pages scheduled for a later step.

The user approved binding-only changes to Compare and the portal where they consume shared packages during S2. This does not authorize changing their layout, authentication, S3/S4 contracts, or the portal's amount calculation.

**Why:** Moving shared packages to the Admin contract otherwise breaks unrelated existing consumers. The user chose the minimal binding-only exception.

**How to apply:** Adapt package IDs and feature/nullable-price field access only. Leave the portal's amount calculation for S3; S2's band-total calculations apply to public pricing and checkout.

Removing compatibility shims must never expose Admin access or refresh tokens to browser JavaScript, including through login or first-payment JSON.

**Why:** The user's S1 security boundary remains in force while later steps migrate browser contracts. An upstream token-bearing session schema is not permission to return it unchanged from a gateway route.

**How to apply:** Keep cookie-backed server credentials when migrating S2/S3. Give browser code only safe session/account metadata.

The public development preview has been observed to return `SameSite=None` for a cookie emitted as `SameSite=Lax` through the local proxy. `HttpOnly` and `Secure` remained present.

**Why:** The difference was independently observed in response attributes for the same login through the local and public preview paths, and in the testing browser. Treat preview cookie behavior separately from application cookie settings.

**How to apply:** Preserve the application's Secure/HttpOnly/Lax settings and origin checks. Report the preview distinction honestly; verify production cookie attributes separately rather than changing application settings to match the preview.

Public conversion rules: a duplicate lead by email or phone is a successful existing lead, not an error. Demo requests are preferences for BD to confirm, not automatic bookings or calendar invitations. Trial OTP verification means Pending BD Review, not an already provisioned sandbox.

**Why:** The user explicitly defined these ownership and confirmation boundaries for S4.

**How to apply:** Submit the lead before demo/trial requests, retain the exact offset-bearing availability times, and do not invent sandbox URLs or claim email/calendar delivery. Keep the email-only newsletter explicitly mock-only until an Admin endpoint exists.

Use a controlled native select for the trial's asynchronously loaded industry options unless a replacement is browser-verified with initially empty options.

**Why:** The browser reproduced a React `removeChild` crash in the Radix hidden select when industry lookups arrived after first render. Static or initial screenshots did not reveal it.

**How to apply:** Keep the existing field styling and form context; verify fresh-load lookup arrival, not only a cached dropdown.
