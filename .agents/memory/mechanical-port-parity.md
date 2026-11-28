---
name: Mechanical port parity pitfalls
description: Non-obvious CSS, font and refresh differences when porting standalone design documents into React.
---

Treat each standalone source document's font manifest and inherited defaults as part of the design, not just its stylesheet.

**Why:** Loading a superset of font weights changes which real or synthesized face a source declaration resolves to. A scoped div also inherits the host document's line height, while a standalone body's default may be `normal`, shifting every portal card.

**How to apply:** Compare rendered fonts and inherited root properties against the actual source document. Use isolated font families when two source pages deliberately load different weight sets; do not change the original CSS to compensate. Capture the font response used by the browser: Google Fonts' generic-user-agent static TTF response can differ from its browser-variable WOFF2 response even for the same family, requested weights and optical-size URL.

Matching font-file hashes alone does not prove identical rendering when moving fonts into the app.

**Why:** Local Fontsource files can match the former CDN bytes while different face declarations, static-versus-variable selection and weight availability still produce small screenshot differences. Discrete declarations can also worsen parity rather than improve it.

**How to apply:** Keep Fraunces optical sizing and per-document aliases intact, compare loaded faces as well as bytes, and disclose any residual pixel differences. Check global CSS imports as well as HTML links when removing runtime font-CDN dependencies.

Do not apply `all: revert` to SVG elements or their descendants.

**Why:** SVG presentation attributes participate in the CSS cascade. An author reset can erase path geometry (`d`) and paint (`stroke`/`fill`), leaving valid SVG markup in an empty icon tile.

**How to apply:** Exclude SVG subtrees from host-style resets and verify rendered paths in closeup screenshots, not just markup.

Keep imperative page integrations in separate React component boundaries and remount mechanically regenerated documents on refresh.

**Why:** Generated hook insertions can shift existing router/tracking hook slots when nested TypeScript hooks lack refresh signatures. Retaining imperatively mutated DOM across regeneration also retains listeners and steps that no longer match the new document.

**How to apply:** Keep generated pages' lifecycle hook order stable; isolate booking runtimes, clean up listeners, and verify both a fresh server and a whitespace-only refresh rather than dismissing a hook-order error.
