---
name: API codegen ESM paths
description: Why the Orval config uses ESM-native directory resolution and type-only imports.
---

Keep Orval configuration paths based on `import.meta.dirname`, and import TypeScript-only Orval symbols with `import type`.

**Why:** In this Replit runtime, Orval loads its TypeScript config as ESM. `__dirname` resolved to the workspace root rather than the config directory, causing destructive output cleanup followed by a misleading “Failed to resolve input” error. Runtime-importing a type-only symbol also fails under native ESM.

**How to apply:** When changing or debugging API code generation, preserve ESM-native path resolution and type-only imports. If input resolution fails, inspect the fully resolved config paths before changing the OpenAPI document.