---
name: Client prototype exports
description: Scope and verification expectations for downloadable client review copies.
---

For client-review downloads, prefer a prebuilt, standalone website and mock API with only the assets, startup instructions and licence notices needed to run. Treat an editable source-code handover as a separate request.

**Why:** The user explicitly requested a working version with the minimum required contents and nothing unrelated to running the prototype. Shipping the development monorepo would include unnecessary tooling and platform-specific dependencies.

**How to apply:** Keep packaging separate from the live application's configuration. Exclude uploaded feedback, reports, screenshots, Git/agent metadata, environment files, development dependencies, tests, the canvas sandbox and retired scripts. Verify the extracted download outside the workspace with no installed packages or project environment, including local API routing, demo login and restart behaviour. Explain the local Node.js requirement, volatile test data and illustrative external destinations.
