# GeniusPayHR: P2/Q implementation and verification

## Open the complete report

`generated-artifacts/v3-visual-diff/p2-q-acceptance-report.html`

The self-contained HTML report embeds source/app header screenshots, all three Demo icon cards at both widths, section-by-section screenshots and height/top-offset tables. It includes raw source comparisons, a separately labelled comparison isolating required portal changes, full-page/diff PNG paths, HTTP statuses, root causes, changed files and limitations.

Generated images and reports are deliberately ignored by Git. Recreate them with the commands below; they are not application assets.

## Results

- Demo: **0%** full-page difference at 1440px and 375px. Header, hero paragraph, all three icon cards and every footer heading: **0%** closeup difference.
- Marketing section heights/top offsets: every measured section within **2px**.
- Marketing document widths at 375px: **375/375** on Home, Modules, Pricing and Demo.
- Raw marketing differences: Home 0% desktop / 5.81% mobile; Modules 0.04% / 0.01%; Pricing 0.01% / 0.01%; Demo 0% / 0%.
- Home mobile intentionally differs: its source is 387px wide. The contact grid gutter and complete hero-logo sizing are corrected, not hidden.
- Portal, after separately accounting for required notice/status/wording changes: login 0.01% / 0.02%; Dashboard, Invoices, Subscription and Logout **0%**. Every retained section within 2px.
- Users includes the explicitly permitted Invite form absent from the source: adjusted difference 0.95% desktop / 11.8% mobile. Raw source screenshots and larger raw differences remain in the report; no identity claim is made.
- Shared website headers: Compare, Contact, Resources, Privacy, Terms, Trial and Checkout all measure **88.78px** at 1440px, with one navigation row. Every 375px menu expands.
- Portal login has its source header only; authenticated routes have only the design sidebar/content. No marketing wrappers were added to reference baselines.
- All six original CSS copies remain byte-identical.

## Functional verification

One coherent browser verification pass, continued from the portal journey to visitor conversions:

| Flow | Observed result |
|---|---|
| Home contact | `POST /api/leads` **201**, success toast, reset |
| Email-only newsletter | `POST /api/leads` **201**, success toast |
| Demo lead / two-slot booking | lead **201**, `POST /api/demo-requests` **201**, two slots and confirmation |
| Trial / OTP | creation **201**, verification **200**, Sandbox Live |
| Checkout cycle selector | Monthly ₹58, Quarterly ₹159, Annual ₹552 including existing rounded GST, one employee; URL updates |
| Portal login | **200**; incorrect password **401** |
| Account / subscription / invoices / admin users | **200** |
| Invoice detail | Correct subtotal/discount/GST/total; back works |
| Renewal / simulated payment | Renewal **201**, payment **200**, subscription refreshes |
| Invite Billing Only | **201**, users list refreshes |
| Billing Only users / invite / renew | **403**, controls hidden, direct Users route blocked |
| Logout | Confirmation clears token/cache; protected routes redirect; logged-out account **401** |

No browser exceptions were recorded. No real payments, production mutations, external email/calendar actions or tenant provisioning were performed.

## Root causes

1. **SVG reset:** `all: revert` on SVG descendants reset their CSS presentation attributes, including path `d` and stroke. Reapplying the old reset reproduced `d: none; stroke: none` and an empty tile. Excluding SVG subtrees restored the exact source paths.
2. **Demo fonts:** the app's superset of loaded weights changed source fallback selection. Per-document aliases now use the exact variable WOFF2 resources served to the reference browser. Static TTF responses were not equivalent. Final text closeup differences are zero.
3. **Home overflow:** a 48px Bootstrap gutter exceeded the container's 24px combined padding, creating x=-12…387. Its mobile gutter is now 24px, and the complete brand scales within the hero.
4. **Portal geometry:** the scoped root inherited Tailwind's 1.5 line height instead of the standalone document's `normal`. An isolated root correction fixes the cascading offsets.
5. **Demo hook boundary:** booking query/mutation hooks had been inserted before router/tracking hooks inside a generated component. Nested `.ts` hook implementations lacked refresh signatures. Booking now owns a separate React component/fiber, leaving the generated lifecycle hook order stable; generated imperative pages remount on refresh so obsolete DOM/listeners are disposed. Initial clean pre-change load did **not** reproduce the exact historical error. A freshly restarted server and an actual whitespace-only generated-TSX edit both passed without console exceptions or overlays.

## Explicit exceptions and limitations

- **Phone call remains visible and explicitly blocked on submission.** The unchanged schema supports `online`/`onsite` only and cannot retain `preferredMode`. No new enum, dropped metadata or silent conversion was introduced.
- The supplied dashboard HTML has **no invoice sheet/dialog**. The functional detail view is assembled mechanically from its own header/card/key-value/total/button nodes.
- Invoice Period is derived from its issue date and subscription cycle because the API has no period field.
- The source has no Invite form; the new form is a disclosed, styled addition. No invitation credentials appear in the public UI.
- The source login chat placeholder is retained as supplied; implementing chat is outside this conversion.
- The tester's duplicate-payment uncertainty was resolved from workflow logs: **one distinct successful payment request**, not multiple completed payments.
- Newsletter runtime body was not captured; the email-only UI/source payload and server-side `Newsletter` **201** were checked.
- Trial custom-combobox pointer selection was inconclusive in one attempt; keyboard selection completed the flow. Its accepted body was not changed.
- The existing Checkout body has 398px intrinsic width at 375px. Its shared header works; its body/calculations remain outside the requested overflow corrections.
- Portal visuals cover every view at both widths using deterministic test-harness data. The live mobile role check specifically covered Billing Only dashboard/logout.
- Existing workspace build commands require `PORT` and `BASE_PATH`; this task supplied them for verification rather than performing the separately scoped workspace-environment cleanup.

## Reproduction commands

Start the existing managed frontend/API workflows first.

```sh
node scripts/port-v3.mjs
pnpm run typecheck
PORT=24488 BASE_PATH=/ pnpm run build
node --test scripts/v3-parity.test.mjs
node scripts/visual-diff.mjs
node scripts/check-v3-shell.mjs
# Start this observer after a fresh managed frontend restart, then apply
# an actual whitespace-only edit in DemoV3.tsx with the editor:
node scripts/check-demo-refresh.mjs
node scripts/demo-font-inspect.mjs
# After the single tester pass has saved its two live result JSON files:
node scripts/summarize-v3-live.mjs /path/to/captured-api-workflow.log
node scripts/write-p2-q-report.mjs
```

`--page=demo` captures a focused comparison; `--portal` refreshes portal results while retaining marketing measurements; `--report-only` renders the embedded report without repeating browser measurements.

Visual fixtures are imported only by the comparison harness. They are not public application controls, local demo data or authentication bypasses.
