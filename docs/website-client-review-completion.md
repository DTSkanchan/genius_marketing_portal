# GeniusPayHR — Consolidated Website Client Review

## Scope and verification status

Implemented on the **development preview only**. The published site was not changed or verified.

This review covers the selling website. Customer Portal pages, backend/API contracts, Checkout, payment handling, onboarding/SOW, the separate Genius Admin project, and analytics handling were not changed. The two marketing contact forms retain the existing lead endpoint; phone validation now blocks invalid input and passes the entered number through the existing contract.

The default palette remains unchanged. Review palettes are proposals, not approved branding. There is no theme chooser or switcher.

## A. Hero measurements

The original Bloom homepage was recovered from commit `cb4b31d`, using `artifacts/selling-website/src/pages/HomeKaleido.tsx` and its `.theme-kaleido` CSS. It was run separately with the existing public catalog routed to the current mock API. The reference server was temporary, not added as an application route.

Measurements use 375px, 768px, and 1440px viewports. Sizes below are listed in that order.

| Property | Original Bloom | Before this review | After this review |
| --- | --- | --- | --- |
| Heading family | Outfit, sans-serif | Outfit, sans-serif | Outfit, sans-serif |
| Heading font size | 36 / 60 / 60px | 36 / 60 / 60px | 30 / 60 / 60px |
| Intermediate breakpoint | 48px from 640px | 48px from 640px | 48px from 640px |
| Computed heading weight | 900 | 900 | 900 |
| Loaded Outfit weights | 300–800; browser resolves requested 900 | 300–900, including a distinct 900 face | Restored original 300–800 loading |
| Heading tracking | −0.9 / −1.5 / −1.5px | −0.9 / −1.5 / −1.5px | −0.75 / −1.5 / −1.5px |
| Heading line-height | 40.32 / 67.2 / 67.2px | 40.32 / 67.2 / 67.2px | 33.6 / 67.2 / 67.2px |
| Heading alignment | Centred | Centred | Centred |
| Heading max-width | 1024px | 1024px | 1024px |
| Mobile heading width | 343px container-constrained | 359px with width hack | Content-sized within 343px container; no width hack |
| Subhead font size | 20 / 24 / 24px | 20 / 24 / 24px | 20 / 24 / 24px |
| Subhead line-height | 32.5 / 39 / 39px | 32.5 / 39 / 39px | 32.5 / 39 / 39px |
| Subhead max-width | 768px | 768px | 768px |
| Subhead bottom margin | 40px | 48px | 40px |
| Hero top padding | 112px | 96px | 112px |
| Heading gradient | Tailwind pink-500 → purple-500 → teal-500 | Core-HR/payroll/attendance tokens; these are different working hues | Token-based gradient, recoloured by each proposal |
| Element order | Badge → heading → subhead → CTAs → dashboard visual | Heading → subhead → CTAs → no-credit-card line → photo with chart overlay | Badge → heading → subhead → CTAs → no-credit-card line → dashboard-style photo/chart frame |
| Visual | Bloom dashboard illustration | Current photograph and overlay chart | Current photograph retained in dashboard-style frame, plus decorative Prism chart motif |

### Honest comparison

The CSS family, breakpoint sizes, requested weight, tracking, line-height, and alignment were **already identical before this review**. The missing badge, spacing, width hack, actual loaded font face, and visual composition were not identical.

The resulting hero is **not pixel-identical to original Bloom**. Desktop/tablet typography and alignment follow Bloom, including original font loading, but the requested photograph, chart motif, existing CTAs/no-credit-card line, current logos, and token-based palette remain. At small sizes, exact original dimensions conflict with the requested three-line heading: original Bloom wraps “ERP.” onto a fourth line at 375px.

To satisfy the explicit mobile requirement, the heading uses `clamp(1.75rem, 8vw, 2.25rem)` below 640px: 28.8px at 360px and 30px at 375px. From 640px it uses Bloom's 48px, and from 768px Bloom's 60px. Browser checks confirmed exactly three lines and no page overflow at 360, 375, 768, and 1440px.

The heading remains exactly:

- Transform Your
- HR Operations
- with AI-Powered ERP.

The existing photo is retained. Its only source path is `HERO_IMAGE` in `artifacts/selling-website/src/data/homeContent.ts`, so replacing it requires one line. No replacement stock photo was added.

Before/original/after screenshots at all three requested widths are included in the downloadable self-contained HTML report. Pixel measurements are also saved under `generated-artifacts/client-review/`.

If the client still wants a different result, request their annotated reference screenshot rather than describing this as an unspecified font correction.

## B. Review-only colour proposals

All three options show the same updated homepage. They are unlisted, absent from navigation, and set `noindex, nofollow`. Navigating home restores the default palette and normal robots metadata.

| Option | Preview URL | Sampled or existing colours |
| --- | --- | --- |
| A — Genius Navy | `/preview/genius-navy` | Sampled navy `#2C3186`, green `#29B14F`, parent-logo blue `#00009D`; neutral supporting tones, no pink site palette |
| B — Navy + soft warm accent | `/preview/navy-warm` | Same sampled navy/blue; existing proposal rose `#B45873` as a small highlight; navy remains primary |
| C — Existing soft pink | `/soft-pink` (alias `/preview/soft-pink`) | Existing proposal rose `#B45873`, blush `#F0B6C6`, navy `#2E2F8A`, green `#5FA33A` |

Exact opaque pixel counts used to identify the supplied-logo colours:

- `geniuspayhr-logo-full.png`: navy `#2C3186` appeared 2,121 times; green `#29B14F` appeared 408 times.
- `genius-parent-logo.png`: blue `#00009D` appeared 440 times.
- Option C's rose/blush/navy/green are **existing proposed values**, not newly sampled brand colours.
- Social and third-party integration marks retain their original brand colours, independent of proposal palettes.

Palette declarations are collected in the clearly marked **PALETTE TOKENS** block in `artifacts/selling-website/src/index.css`. KPI strip, hero gradient, chart motif, buttons, badges, background glows, shadows, and footer use those variables. Palette preview wrappers do not wrap portal routes.

## C–F. Item-by-item checklist

All source paths below are relative to `artifacts/selling-website/src/`.

| Item | Status | Implementation / relevant paths |
| --- | --- | --- |
| C1 Logos | Done | Supplied full GeniusPayHR logo left; supplied `genius-parent-logo.png` far right, desktop/mobile. `components/layout/AppLayout.tsx` |
| C2 Up to five packages; extras scroll | Done | Home and Pricing use shared `components/pricing/PackageRail.tsx`; `index.css` sets up to five desktop slots. `pages/Compare.tsx` uses a container-scrolled, count-aware fixed-layout comparison table. Actual four-package catalog and browser-only six-package fixtures checked on all three routes. |
| C3 Collapsible provisional pricing features | Done | `components/pricing/PackageFeatures.tsx` retains per-package show/hide controls and provisional notices. Grouping remains unapproved; proposal below. |
| C4 Original social colours | Done | All five confirmed: LinkedIn `#0A66C2`, Facebook `#1877F2`, Instagram multicolour gradient, X `#000000`, YouTube `#FF0000`. `components/layout/AppLayout.tsx`. Official destinations are still pending and explicitly marked; no invented profile URLs. |
| C5 Client-owned content placeholders | Done | Visible pending notices for client logos, resource/case-study claims, pricing/features, policies, and existing module metrics. BD/Ops testimonials remain pending. `pages/HomeHuman.tsx`, `pages/Modules.tsx`, `pages/Resources.tsx`, `pages/Pricing.tsx`, `pages/Compare.tsx`, `pages/Legal.tsx`, `components/home/HomeTestimonials.tsx`. Final client content remains pending. |
| D1 Navigation | Done | Products removed; single Modules entry links to `/modules` in both menus. `components/layout/AppLayout.tsx` |
| D2 Remove “Modular HR Platform” | Done | Badge removed. `pages/Modules.tsx` |
| D3 Banner sub-line | Done | Exact supplied operational-core paragraph. `pages/Modules.tsx` |
| D4 Discovery ordering | Done | Recruitment, Employee, Attendance, Payroll, Performance; no Compliance module card. `pages/Modules.tsx` |
| D5 Eight workforce cards | Done | Exact supplied order and descriptions; unwanted Powered by AI kicker removed. `data/homeContent.ts`, `pages/HomeHuman.tsx` |
| D6 Nine detailed modules | Done | Recruitment, Employee, Time and Attendance, Leave, Payroll, Performance, Learning and Development, HR Administration, Analytics & Reports. Employee has only description-derived features, no business stats. Previous ATS/tracking/screening removals retained. `data/homeContent.ts`, `pages/HomeHuman.tsx` |
| D7 KPI strip | Done | One strip: Companies 500+, Resources Managed 500K+, Payslips Served 50K+, Uptime 99.9%. `data/homeContent.ts`, `components/home/HomeMetrics.tsx` |
| D8 Partner in Success | Done | Setup time `< 72 hours` and compact `<72h` equivalent. Countries renamed Industries, existing 45+ retained with visible pending-confirmation note. `pages/HomeHuman.tsx` |
| D9 Required phone | Done | Both Home and Contact reject blank/short numbers with clear inline errors. Existing lead contract unchanged; valid entered phone is passed through. `pages/HomeHuman.tsx`, `pages/Contact.tsx` |
| D10 Footer product links | Done | Compliance (PF/ESI) removed; one Attendance and one Leave entry. Real home module anchors `/#module-attendance` and `/#module-leave`. `components/layout/AppLayout.tsx`, `pages/HomeHuman.tsx` |
| E1 Module discovery | Done | Same five-module order, no Compliance module. “For Compliance Officers” persona chip intentionally retained. `pages/Modules.tsx` |
| F1 Contact sub-line | Done | Exact supplied enterprise-specialists paragraph. `pages/Contact.tsx` |

Recruitment is presented as client-supplied marketing content because the existing API catalog has no Recruitment record. The website combines that supplied description with existing module records without mutating the API. This is a marketing card, not a claim that a new backend module was provisioned. Employee is the displayed name of the existing Core HR record.

## Proposed pricing-feature grouping — pending client sign-off

These are proposals, **not implemented as approved feature categories**. Existing features remain in their package expanders.

1. Core HR & Employee Management
2. Time, Attendance & Leave
3. Payroll & Statutory
4. Performance & Talent
5. Analytics & Reports
6. Support & Onboarding

No new plan entitlements are implied. Map existing package features into these groups only after client approval.

## Client confirmations still required

- Confirm **45+ Industries**: the value was originally a country count and is not verified as an industries count.
- Choose one proposed palette; the default has not been switched.
- Supply the replacement hero image.
- Supply official social-profile URLs.
- Approve pricing feature grouping and provide final pricing wording, approved client logos, testimonials, resource/case-study content, and policies.

## Search and scope audit

Searches covered the repository, including active pages, data, footer/navigation, API mock content, and SEO metadata.

- Retired client-facing phrases and banned pink/purple Tailwind classes have no matches in active artifact or shared-library source.
- Compliance survives in legitimate contexts: the compliance-officer persona, payroll statutory features, resource subject matter, the unchanged hero subtitle, and a legacy semantic colour-token name. It is no longer a discovery module or footer product.
- Historical docs, uploaded review instructions, and unused root-level one-off theme-rewrite scripts are not served by the website. Their historical references were not rewritten or executed.
- No backend, API, portal-page, Checkout, payment, or analytics source changed.

## Verification results

- **Workspace typecheck:** `pnpm run typecheck` passed across shared libraries and all configured artifacts.
- **Production build:** `PORT=3000 BASE_PATH=/ pnpm --filter @workspace/selling-website run build` passed.
- **Build warnings:** existing source-map-location warnings on three UI component files and a JavaScript chunk over 500 kB; neither blocked the build.
- **Whitespace:** `git diff --check` passed.
- **Hero browser checks:** three visual heading lines and no horizontal page scrolling at 360/375/768/1440px.
- **Branding/navigation:** both images loaded at all tested widths; parent logo at far right; mobile/desktop Modules link correct; Products absent.
- **Content:** eight workforce-card and nine detailed-module ordering checked; no Employee statistics; one KPI strip.
- **Module page:** all five requested marketing modules in order; compliance persona retained.
- **Pricing:** four and six browser-mocked public packages on Home, Pricing, and Compare at 375 and 1440px. Extra packages scroll inside their own region; card feature expanders open/close.
- **Phones:** empty and short values block submission on both forms. A valid phone reaches the existing request payload unchanged. Requests were intercepted for validation; no test leads were saved.
- **Socials:** all five original colour treatments checked in the browser.
- **Proposals:** all three routes load, noindex metadata checked, unlisted navigation checked, and return-to-default cleanup checked.
- **Mobile routes:** Home, Modules, Pricing, Compare, Contact, Resources, Privacy, Terms checked for page overflow at 375px.
- **Runtime:** no uncaught application errors in these checks. An intentionally intercepted invalid lead response was a test fixture, not an application failure.
- **Environment:** development preview only. No publishing action performed; no published-site verification claimed.
