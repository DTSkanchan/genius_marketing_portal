import fs from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
const out='generated-artifacts/v3-visual-diff';
const read=file=>fs.readFile(`${out}/${file}`,'utf8');
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const {results,errors}=JSON.parse(await read('measurements.json'));
const shell=JSON.parse(await read('shell-checks.json'));
const refresh=JSON.parse(await read('demo-refresh.json'));
const causes=JSON.parse(await read('demo-root-causes.json'));
const live=await read('live-flow-summary.json').then(JSON.parse).catch(()=>({status:'Not yet recorded'}));
const visual=await read('visual-diff-report.html');
const shared=await read('website-shell-report.html');
const changed=execFileSync('git',['diff','--name-only'],{encoding:'utf8'}).trim().split('\n');
const added=execFileSync('git',['ls-files','--others','--exclude-standard'],{encoding:'utf8'}).trim().split('\n');
const image=async file=>`data:image/jpeg;base64,${execFileSync('magick',['png:-','-quality','85','jpeg:-'],{input:await readBinary(file),maxBuffer:10e6}).toString('base64')}`;
const readBinary=file=>fs.readFile(`${out}/${file}`);
const pairs=await Promise.all(['demo-reset-bug.png','demo-reset-fixed.png'].map(image));
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GeniusPayHR — P2 and Q acceptance evidence</title>
<style>body{font:14px/1.6 system-ui,sans-serif;color:#14234a;max-width:1400px;margin:32px auto;padding:0 24px}h1,h2,h3{line-height:1.25}h2{margin-top:40px}table{width:100%;border-collapse:collapse;margin:16px 0;font-size:12px}td,th{border:1px solid #cbd5e1;padding:8px;text-align:left;vertical-align:top}th{background:#eef2ff}.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px}.pair img{width:100%}.pair figure{margin:0;min-width:0}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f3f5fa;padding:14px}code{overflow-wrap:anywhere}.pass{background:#effdf4}.fail{background:#fff3f0}nav{display:flex;flex-wrap:wrap;gap:16px}.notice{padding:16px;border:1px solid #cbd5e1;background:#f5f7fe}</style>
<h1>GeniusPayHR — Prompt P2 and Prompt Q</h1>
<p>Development-only implementation and verification. No publishing, production writes, real charges, external invitations, calendar provisioning or HRMS tenant creation. Generated ${escape(new Date().toISOString())}.</p>
<nav><a href="#status">Checklist</a><a href="#causes">Root causes</a><a href="#modes">Demo request payloads</a><a href="#live">Live flows</a><a href="#visuals">Source-versus-app evidence</a><a href="#shell">Other website headers</a><a href="#files">Changed files</a></nav>
<h2 id="status">Done / exception checklist</h2>
<table><tr><th>Requirement</th><th>Outcome</th><th>Evidence / exception</th></tr>
<tr><td>Demo clean load and whitespace refresh</td><td>Passed</td><td>Fresh managed dev-server restart, clean browser load and an actual whitespace-only TSX edit: zero console/page exceptions and zero runtime overlays. Historical failing edit was not supplied; the exact original error did not reproduce on the initial clean pre-change load. The unsafe integration boundary was corrected, not dismissed.</td></tr>
<tr><td>Own-source marketing navigation</td><td>Passed</td><td>Home: Modules, Pricing, Performance, Testimonials, Compare, Contact. Modules: Modules, Pricing, Performance, Compare, Contact. Pricing and Demo: Modules, Pricing, Testimonials, Contact. Active links match the respective source, including Pricing active on Demo. Destinations remain Modules /modules, Pricing /pricing, Performance /modules#performance, Testimonials /#testimonials, Compare /compare, Contact /contact; Book Demo /demo, Customer Login /portal/login, Sign Up /pricing.</td></tr>
<tr><td>Demo SVGs, hero paragraph and footer headings</td><td>Passed</td><td>Exact original paths; no replacement icons. Both viewports: 0% full-page difference and 0% for each icon-card, hero paragraph, footer heading and expanded-header closeup.</td></tr>
<tr><td>375px marketing overflow and hero brand</td><td>Passed with requested visual change</td><td>All four documents scrollWidth/clientWidth 375/375. Home’s complete brand is visible. Source Home is 387px wide; its incorrect gutter and clipped logo are deliberately corrected, not hidden.</td></tr>
<tr><td>Shared surrounding website shell</td><td>Passed</td><td>Compare, Contact, Resources, Privacy, Terms, Trial and Checkout use generated Home header/footer. At 1440px, every header is 88.78px (89px rounded) with navigation on one row. At 375px, every menu expands; screenshots embedded below. Checkout’s existing body has a separate 398px intrinsic width; its body was not redesigned.</td></tr>
<tr><td>Portal layout boundaries and source conversion</td><td>Passed</td><td>Login: shared source header only, no footer. Authenticated routes: own source sidebar/content, no marketing header/footer. Generated from supplied HTML, original CSS byte-identical. Original dashboard document contains no invoice dialog: the functional detail view is an explicitly disclosed integration assembled from its existing header/card/key-value/total/button nodes, not represented as a supplied dialog.</td></tr>
<tr><td>Existing hooks, subtotal, HRMS and role controls</td><td>Passed subject to live results below</td><td>API-backed account/subscription/packages/invoices/users and existing mutations. No local demo-data layer or public fixture control. Starter quarterly 10 employees: ₹45 × 10 × 3 = ₹1,350.00, before GST and discounts. Under Review replaces source Not Started. Admin-only Users/Invite/Renew; Billing Only read access; logout clears session and account caches.</td></tr>
<tr><td>Prototype-only UI</td><td>Removed</td><td>No notices, reset controls, demo-account boxes, exposed credentials or ?dev=1 controls in either portal layout. Dedicated API development fixture remains; new records/sessions are still in-memory by existing scope.</td></tr>
<tr><td>Portal visual threshold</td><td>Passed except disclosed Invite addition</td><td>Raw untouched-source comparisons retained. A second baseline removes only the explicitly forbidden notices and corrects HRMS/formula/demo-account wording; no app wrappers, CSS or markup is injected. This separates required changes from defects. Login 0.01–0.02%; Dashboard, Invoices, Subscription and Logout 0%. All original retained sections within 2px after these required changes. Users is 0.95% desktop / 11.8% mobile because the design lacks the requested Invite form. The extra Invite section is disclosed, not claimed identical.</td></tr>
<tr><td>Typecheck / build / CSS isolation</td><td>Passed</td><td>pnpm run typecheck; PORT=24488 BASE_PATH=/ pnpm run build; node --test scripts/v3-parity.test.mjs (5 passed). All six original CSS copies match source bytes. Bootstrap styles only .v3; authenticated portal gets source CSS, not Bootstrap reset. Existing build size/sourcemap warnings remain non-fatal. Environment variables are supplied for verification; workspace build-environment cleanup is separate scope.</td></tr>
<tr><td>Phone call preference</td><td>Explicit open item</td><td>Visible exactly as source. Booking is explicitly blocked for that option because the unchanged contract cannot retain phone metadata. No invented enum or silent conversion.</td></tr>
</table>
<h2 id="causes">Root causes and corrective changes</h2>
<h3>1. Hook/refresh boundary</h3>
<p>The checked-in page unconditionally called the booking runtime hook before useV3Page, whose tracking starts with wouter’s useLocation/useSyncExternalStore. Booking contains several React Query hooks. In the served code, nested .ts custom-hook implementations did not have refresh signatures: regenerating/inserting a runtime in front of tracking could retain the old page’s hook slots and read mutation/ref state as a router subscription. No missing QueryClient/router provider or ordinary conditional hook was found. The initial clean pre-change load was healthy, so the exact historical failing edit is not claimed reproduced.</p>
<p>The booking runtime now lives in a dedicated DemoRuntime React component/fiber; the generated page’s own hook sequence is consistently ref → page lifecycle. Generated imperative documents also declare a refresh-remount boundary, so their old step DOM/listeners are disposed rather than reused across regeneration. All hooks remain unconditional; this is a structural boundary correction. The acceptance test ran against a freshly restarted server, then observed a real whitespace edit without restarting or dismissing an overlay.</p>
<pre>${escape(JSON.stringify(refresh,null,2))}</pre>
<p>Screenshots: <code>${out}/demo-fresh-server.png</code> and <code>${out}/demo-after-whitespace-refresh.png</code>.</p>
<h3>2. Empty SVG tiles</h3>
<p>The host-style isolation rule applied <code>all: revert</code> to SVG subtrees. SVG presentation attributes are CSS properties; that author rule removed both <code>d</code> geometry and stroke. The valid path elements therefore painted nothing. Both scope resets now exclude SVG and descendants. Reapplying the old rule in an isolated browser diagnostic reproduced the empty tile; removing it restored the exact supplied paths.</p>
<pre>${escape(JSON.stringify(causes.svgReset,null,2))}</pre>
<div class="pair"><figure><figcaption>Old reset reapplied — empty path</figcaption><img src="${pairs[0]}"></figure><figure><figcaption>Corrected reset — exact source SVG</figcaption><img src="${pairs[1]}"></figure></div>
<h3>3. Demo text and font weights</h3>
<p>Home globally loads Jakarta 300–800 and Fraunces 600/700/800; BookDemo loads Jakarta 400–700 and Fraunces 600/800. The superset supplied a real 300 face for the source’s Bootstrap .lead and a different 700 face for footer headings. Per-document aliases now use the exact variable WOFF2 resources observed in the reference browser. A static TTF response from the same Google Fonts URL produced a different Fraunces face and was rejected during comparison. Hero paragraph and each footer heading now measure 0% pixel difference at both widths.</p>
<h3>4. Mobile overflow and portal inheritance</h3>
<p>Home’s contact .row.g-5 uses a 48px gutter inside only 24px combined container padding, creating a row from x=-12 to x=387. The mobile override reduces that gutter to 24px; the full hero brand scales to its available width. No document overflow is hidden. The authenticated source body inherits normal line-height; the scoped app root had inherited Tailwind’s 1.5. Restoring normal at that root removes the cascading card-height offsets without editing source CSS.</p>
<h2 id="modes">Demo modes and exact supported payloads</h2>
<p>Source select options, in order: <b>Online (Zoom / Google Meet)</b>, <b>On-site at your office</b>, <b>Phone call</b>.</p>
<p>For both supported options, Step 1 creates a lead; Step 2 confirms two or three selected slots:</p>
<pre>POST /api/leads
{"contactName":"&lt;name&gt;","company":"&lt;company&gt;","email":"&lt;email&gt;","phone":"&lt;phone&gt;","entryPoint":"Demo Booking"}

Online (Zoom / Google Meet) → POST /api/demo-requests
{"leadId":"&lt;created leadId&gt;","preferredSlots":[{"start":"&lt;slot 1 ISO start&gt;","end":"&lt;slot 1 ISO end&gt;"},{"start":"&lt;slot 2 ISO start&gt;","end":"&lt;slot 2 ISO end&gt;"}],"mode":"online","aiAssisted":false}

On-site at your office → same request shape, "mode":"onsite"

Phone call → no booking request is sent; explicit validation asks the visitor
to choose Online or On-site. No metadata is silently discarded.</pre>
<p><code>DemoRequestInput</code> contains only leadId, preferredSlots, mode (online/onsite), aiAssisted. The generated validator does not retain unknown fields and the handler has no preferredMode persistence. Merely accepting an extra JSON property on the wire would not preserve it. Adding preferredMode is a separate contract change, deliberately not made here.</p>
<h2 id="live">One live-flow verification pass</h2>
<pre>${escape(JSON.stringify(live,null,2))}</pre>
<h2>Numerical comparison summary</h2>
<table><tr><th>Page</th><th>Width</th><th>Raw source pixel diff</th><th>Required-change-only baseline diff</th><th>Raw section exceptions</th><th>Retained section exceptions after required changes</th></tr>
${results.map(r=>`<tr><td>${escape(r.page)}</td><td>${r.width}</td><td>${r.pixelDiff.percent}%</td><td>${r.requiredDifferenceDiff?`${r.requiredDifferenceDiff.percent}%`:'Not adjusted'}</td><td>${r.sections.filter(s=>!s.within2px).length}</td><td>${r.requiredSections?r.requiredSections.filter(s=>!s.within2px).length:'See raw table'}</td></tr>`).join('')}</table>
<p>Browser errors during direct comparisons: ${escape(JSON.stringify(errors))}. Shared-shell errors: ${escape(JSON.stringify(shell.errors))}. Source and app full-page PNGs, diff PNGs, all section/top-offset measurements, expanded headers and closeups remain under <code>${out}/</code>. Header and section images below are visibly embedded, not just listed.</p>
<h2 id="files">Changed files</h2><pre>${escape([...new Set([...changed,...added])].filter(Boolean).join('\n'))}</pre>
<h2>Limitations and explicitly permitted differences</h2>
<ul><li>Phone call cannot be booked without a separately approved metadata contract change.</li><li>The source has no Invite UI or invoice sheet. Invite is a styled addition; invoice details reuse mechanically converted source components.</li><li>The original exact failing historical hot edit was not available; initial clean reproduction was healthy. Fixed boundary and both required clean-load/refresh scenarios are documented above.</li><li>Home mobile pixels intentionally differ because its source overflows and clips the hero brand. Accepted page bodies otherwise remain unchanged.</li><li>Raw portal differences include required notice removal and status wording, not missing marketing wrappers. No site chrome is added to authenticated baselines.</li><li>Existing Checkout body overflow at 375px is disclosed without changing its accepted calculations/body.</li><li>The newsletter runtime request body was not captured; source payload and email-only UI were checked and the server recorded Newsletter 201. Trial combobox pointer selection was inconclusive in one attempt; keyboard selection completed the flow. The tester’s duplicate-payment concern was resolved by one unique successful payment request in workflow logs; original tester notes are retained above.</li><li>Only safe development records and simulated payment are allowed. No production readiness, real emails, provisioning or production authentication is claimed.</li></ul>
<hr><h2 id="visuals">Detailed source-versus-app evidence</h2>${visual.slice(visual.indexOf('<style>')).replace(/<\/html>\s*$/,'')}
<hr><h2 id="shell">Other website routes: expanded headers at both widths</h2>${shared.slice(shared.indexOf('<h1>'))}
</html>`;
await fs.writeFile(`${out}/p2-q-acceptance-report.html`,html);
console.log(`${out}/p2-q-acceptance-report.html`);
