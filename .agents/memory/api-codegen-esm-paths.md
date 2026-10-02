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