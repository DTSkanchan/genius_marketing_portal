---
name: API codegen ESM paths
description: Why the Orval config uses ESM-native directory resolution and type-only imports.
---

Keep Orval configuration paths based on `import.meta.dirname`, and import TypeScript-only Orval symbols with `import type`.

**Why:** In this Replit runtime, Orval loads its TypeScript config as ESM. `__dirname` resolved to the workspace root rather than the config directory, causing destructive output cleanup followed by a misleading “Failed to resolve input” error. Runtime-importing a type-only symbol also fails under native ESM.

**How to apply:** When changing or debugging API code generation, preserve ESM-native path resolution and type-only imports. If input resolution fails, inspect the fully resolved config paths before changing the OpenAPI document.

Generated validation must also match the API package's installed Zod major version; do not assume the generator and runtime share defaults.

**Why:** Orval 8 emitted Zod 4 email-format helpers while this workspace's API validation package resolved Zod 3. Generation succeeded, but the chained library typecheck failed. Also, an operation-derived response schema can collide with a same-named component type in the barrel exports.

**How to apply:** Check generated validators with the codegen pipeline's typecheck, keep operation-derived names distinct from component type names, and resolve compatibility in the contract or generator configuration—never by hand-editing generated output.

Pin Orval's Zod output major explicitly when auto-detection disagrees with the library's installed runtime. Also verify integer rejection behavior: this generator/runtime combination can emit `number()` for OpenAPI `integer` without rejecting fractions.

**Why:** UUID formats triggered Zod 4-only helpers while the validation library used Zod 3, and integer amount/count declarations alone did not enforce whole-number inputs.

**How to apply:** Keep generator/runtime versions aligned and test fractional counts, ids and amounts at the adapter boundary. Do not rely on generated TypeScript `number` types as runtime validation.

Finish codegen and drift comparisons before restarting the frontend for browser verification.

**Why:** Orval's clean step temporarily deletes generated modules. Running it during an active browser pass causes Vite missing-module errors and refresh invalidations, even when regenerated contents are identical.

**How to apply:** Batch contract generation and drift checks first, restart the affected service, then run the browser journey. Do not regenerate during the journey.