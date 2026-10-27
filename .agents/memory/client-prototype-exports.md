---
name: Client prototype exports
description: Scope and verification expectations for downloadable client review copies.
---

Client-review downloads must be editable plain HTML, CSS and JavaScript that open by double-clicking `index.html`, without Node.js, installation or a server. Preserve the website and customer portal design; use explicitly simulated browser-only prototype behavior.

**Why:** The user rejected a prebuilt runtime because the client needs to modify the design, then clarified that even editable React/TypeScript requiring Node.js does not meet their handover needs. They explicitly chose a double-click-to-open HTML/CSS/JavaScript conversion.

**How to apply:** Use directly editable HTML templates, readable classic JavaScript, ordinary CSS and local images/fonts. Avoid framework bundles, module scripts, fetch-loaded templates and remote runtime dependencies that fail under file://. Keep this export separate from the live app. Exclude repository internals, dependencies, build tools, feedback and reports. Verify the extracted ZIP through file:// with networking blocked, including fixed demo login, portal actions and design editing. Explain that authentication, payments, emails and submissions are local simulations; browser storage may vary and only dummy data should be entered. Do not replace the original live React app unless separately requested.
