---
name: Razorpay test billing
description: Distinguishing provider sandbox card billing from the application's customer location during payment verification.
---

Keep the application's customer location unchanged when Razorpay's separate sandbox card-billing form requires a different country. Use only a clearly synthetic provider-supported billing fixture, and only after confirming Test Mode.

**Why:** During verification on 2026-12-04, the supplied public dummy card entered an international-card billing flow whose country picker excluded India. A synthetic US billing fixture completed the actual provider test flow while the application retained its Indian customer location.

**How to apply:** Inspect the current provider form rather than assuming this behavior is permanent. A missing India option is not itself an application lookup defect. Never substitute real personal billing data, use this approach in live mode, or fabricate a payment callback or verification proof.
