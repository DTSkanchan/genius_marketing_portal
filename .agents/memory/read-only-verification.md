---
name: Read-only verification
description: Browser navigation can write Admin analytics even without form submission.
---

For GET-only Admin verification, do not assume a screenshot or opening a
page is read-only. Check automatic effects and analytics before loading it.

**Why:** A checkout screenshot triggered two automatic Admin analytics
writes despite no form submission. GET-only API checks themselves were safe.

**How to apply:** Use direct GET requests for read-only acceptance. If a
rendered check is required, first ensure automatic writes are blocked or
disabled without changing the live app's normal behavior. Do not describe
the entire session as GET-only if background writes occurred.
