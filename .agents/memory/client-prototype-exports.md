---
name: Client prototype exports
description: Scope and verification expectations for downloadable client review copies.
---

Client-review downloads must be editable source handovers, not prebuilt-only runtime copies. Include the website/portal design source, mock API, necessary shared code and assets, dependency manifests, and clear local startup instructions; exclude unrelated repository material.

**Why:** After receiving a small prebuilt runtime, the user clarified that the client will modify the design and explicitly rejected the non-editable copy. “Minimum required” means a minimal working development project, not removal of editable source.

**How to apply:** Preserve editable components, styles, content and portal screens with hot reload. Keep packaging separate from the live app's configuration. Exclude uploaded feedback, reports, screenshots, Git/agent metadata, environment files, installed node_modules, the canvas sandbox and retired scripts, but retain build dependencies and configuration needed to install, develop and build. Avoid Replit-only dependencies and Linux-only lockfile overrides. Verify installation, typechecking, build, local API routing, demo login and at least one real design edit in a clean extraction. Explain the Node.js requirement, volatile test data and illustrative external destinations.
