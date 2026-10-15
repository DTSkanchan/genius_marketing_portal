# Retired website rewrite scripts

**Do not run these scripts against the current GeniusPayHR site.**

On 2026-10-15, the user explicitly approved archiving all 36 obsolete root-level
website rewrite scripts as non-runnable references. No original source was
discarded: each former `name.js` is preserved inside `name.js.md` in this directory.
The Markdown heading and warning deliberately make these files invalid JavaScript,
even if passed directly to Node. The original commands at the workspace root no
longer exist. There are no compatibility wrappers or executable copies.

These are historical construction notes, **not supported maintenance tools**.
Do not extract their source, rename them back to `.js`, import them, or add them to
package commands, workflows, build steps, deployment hooks, or post-merge hooks.
For an isolated historical investigation, use an old checkout in a separate
workspace; never use the current site as the target.

## Why they were retired

The active marketing site uses shared content and palette tokens. The old scripts
perform broad string/regular-expression rewrites against earlier source snapshots,
with no version check, backup, dry-run, or reliable assertion that all expected
matches occurred. They can write partial results or silently do nothing, leaving
misleading success messages. Some insert historical literal colours, old copy,
obsolete imports, or lead handlers. Some also target checkout; retiring them does
not authorize editing checkout itself.

Specific hazards include:

- `fix_home_files.js` and `fix_kaleido_kpi.js` insert a literal
  blue/purple/pink/orange KPI gradient instead of current palette treatment.
- `rewrite_themes.js` and `fix_kaleido_suffix.js` assume exact old hero markup and
  reinsert historical colour classes.
- `fix_kaleido.js` reads `HOME_CONTENT` in the Node script without defining or
  importing it. It is not a viable current migration tool.
- `fix_contact_2.js` repairs one earlier malformed `cn(...)` expression while
  inserting literal cyan/pink/amber hover colours.
- `update_pages.js` injects old `kaleido`/`human`/`prism` branching and imports
  `@/components/ThemeProvider`, a path absent from the current source tree.
- `fix_home.js` and `fix_home_all.js` are unfinished notes, not functioning rewrite
  tools. They were preserved with the same archive policy rather than left at root.

## Complete inventory

Targets below describe the historical scripts, not changes made during retirement.
Every original root filename maps to the linked Markdown reference.

| Original script | Historical target / unsafe assumption |
| --- | --- |
| [append_sections.js](append_sections.js.md) | Copies sections from Home into Kaleido/Human using old comment markers; truncates/reconstructs page tails. |
| [bold_layout.js](bold_layout.js.md) | Rewrites inner-page layouts, including checkout, using exact historical classes. |
| [enforce_strings.js](enforce_strings.js.md) | Rewrites Kaleido/Human copy using historical strings and content assumptions; retains provisional claims. |
| [enhance_kaleido.js](enhance_kaleido.js.md) | Inserts historical gradient treatment across inner pages, including checkout. |
| [fix_acc.js](fix_acc.js.md) | Injects accordion imports into home variants using a substring test. |
| [fix_all.js](fix_all.js.md) | Patches layout/home imports and injects an old contact lead handler and state. |
| [fix_compare.js](fix_compare.js.md) | Replaces compare-table styling with old theme-branch classes. |
| [fix_contact.js](fix_contact.js.md) | Adds obsolete theme-provider imports/branches and historical contact styling. |
| [fix_contact_2.js](fix_contact_2.js.md) | Repairs an old malformed class expression with hard-coded hover colours. |
| [fix_contact_3.js](fix_contact_3.js.md) | Repairs old JSX brackets with broad string replacements. |
| [fix_contact_4.js](fix_contact_4.js.md) | Injects a contact utility import based on an old source assumption. |
| [fix_dupes.js](fix_dupes.js.md) | Removes form imports from home variants without checking current use. |
| [fix_forms.js](fix_forms.js.md) | Rewrites form, checkout, and compare backgrounds using old theme flags. |
| [fix_home.js](fix_home.js.md) | Reads Home and contains an abandoned rewrite proposal; no writes. |
| [fix_home_all.js](fix_home_all.js.md) | Unfinished historical home-rewrite notes; no writes. |
| [fix_home_content.js](fix_home_content.js.md) | Appends a historical pricing object to shared content based on its closing syntax. |
| [fix_home_files.js](fix_home_files.js.md) | Injects literal-colour KPI/stats sections, deletes old sections, and changes pricing-card slicing. |
| [fix_hooks.js](fix_hooks.js.md) | Repairs assumed duplicated old theme declarations across inner pages, including checkout. |
| [fix_human_logos.js](fix_human_logos.js.md) | Broadly changes logo slicing in Human home. |
| [fix_icons.js](fix_icons.js.md) | Replaces exact old form-icon class strings. |
| [fix_kaleido.js](fix_kaleido.js.md) | Rewrites Kaleido imports/copy with old markup and an undefined script-level `HOME_CONTENT`. |
| [fix_kaleido_dup.js](fix_kaleido_dup.js.md) | Removes a section using an exact old comment/markup pattern. |
| [fix_kaleido_kpi.js](fix_kaleido_kpi.js.md) | Inserts a KPI band with historical literal gradient colours. |
| [fix_kaleido_logos.js](fix_kaleido_logos.js.md) | Broadly changes logo slicing in Kaleido home. |
| [fix_kaleido_suffix.js](fix_kaleido_suffix.js.md) | Adds a hero suffix using exact old gradient markup. |
| [fix_legal.js](fix_legal.js.md) | Adds obsolete provider imports/branches and old legal-page classes. |
| [fix_logos_revert.js](fix_logos_revert.js.md) | Reverses logo slicing based on an earlier exact markup snapshot. |
| [fix_module_cards.js](fix_module_cards.js.md) | Injects old theme-specific module-card classes. |
| [fix_resources.js](fix_resources.js.md) | Adds obsolete provider imports/branches and old resource-page classes. |
| [fix_state.js](fix_state.js.md) | Replaces home icon imports, injects an old lead handler/state, and rewrites classes. |
| [force_import.js](force_import.js.md) | Unconditionally injects home-variant form/accordion imports. |
| [replace_theme.js](replace_theme.js.md) | Broadly replaces literal colours and radii across pages, including checkout. |
| [rewrite_home.js](rewrite_home.js.md) | Removes local constants and rewrites Home copy based on old markup. |
| [rewrite_themes.js](rewrite_themes.js.md) | Rewrites home variants using old exact markup, copy, and colour classes. |
| [update_flex_center.js](update_flex_center.js.md) | Rewrites inner-page hero alignment using old theme branches, including checkout. |
| [update_pages.js](update_pages.js.md) | Injects obsolete theme imports/flags and rewrites inner-page layouts, including checkout. |

## Dependency audit

Before moving anything, an exact-filename search across all tracked text files
outside the 36 scripts found **no references**. The audit also inspected every
workspace `package.json`, artifact service declarations, build/Vite configuration,
`.replit`, and `scripts/post-merge.sh`. None calls these scripts or loads root-level
JavaScript through a wildcard.

The configured workflows were checked directly:

| Workflow | Command |
| --- | --- |
| `artifacts/mockup-sandbox: Component Preview Server` | `pnpm --filter @workspace/mockup-sandbox run dev` |
| `artifacts/selling-website: web` | `pnpm --filter @workspace/selling-website run dev` |
| `artifacts/api-server: API Server` | `pnpm --filter @workspace/api-server run dev` |

Package commands remain unchanged: root typecheck/build, Vite website/canvas
commands, API build/start, API code generation, database commands, and the scripts
workspace's hello/typecheck commands do not depend on this archive. The existing
post-merge hook installs packages and runs the database push command; it does not
call the retired scripts and was not executed or changed during this audit.

## Current maintenance

Make reviewed, targeted changes in `artifacts/selling-website/src/` rather than
replaying an old rewrite. Inspect the current shared content and palette-token
definitions first. Client-provided claims, assets, and palette approvals remain
separate work; historical script text is not an approved content source.

Historical review attachments, screenshots, and existing reference documents are
retained intact. Retirement changes no application source, API contract, portal,
checkout, payment, lead, analytics, backend, package, or workflow behaviour.
