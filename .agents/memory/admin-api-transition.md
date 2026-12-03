---
name: Admin API transition
description: User-approved compatibility boundaries for the staged migration to the real Genius Admin API.
---

S1 must keep the browser-facing `/api/*` routes and response shapes backward-compatible, with no page changes. Translate real-Admin shapes to existing browser shapes inside the gateway adapter. New fields may be added; nothing existing may be removed or renamed. Mark each shim `// COMPAT: remove in S2/S3/S4` and list every shim in the S1 report.

**Why:** The user explicitly added this rule to resolve the conflict between adopting the Admin contract and keeping the existing pages unchanged during S1.

**How to apply:** In S2, S3 and S4, remove the COMPAT shims belonging to that step and switch the corresponding pages to the new contract. Do not remove shims needed by pages scheduled for a later step.
