---
name: Website client direction
description: Current Genius V3 visual direction and remaining client approval boundaries.
---

The user supplied the Genius V3 HTML prototype and directed that it become the current live visual direction, replacing the earlier review-only palette proposals. The latest brief replaces staged A/B/C rollout with a single mechanical port of Home, Modules, Pricing, and Demo. Preserve existing behavior except the explicitly requested integrations.

**Why:** The client identified V3 as the latest design and supplied specific palette values, logos, routes, and staged implementation boundaries.

**How to apply:** Follow the current prompt's exact file and feature scope, keep the V3 reference read-only, and preserve business/API behavior unless a prompt explicitly changes it.

P2 accepts Home, Modules and Pricing except its specifically listed fixes, and replaces the earlier identical-header rule with each marketing page's own source navigation. Shared V3 header/footer components apply to website pages; portal login has the shared header only, with no footer. Authenticated portal views have neither site header nor footer.

**Why:** The user explicitly corrected the earlier “Home header and footer everywhere” choice so each portal page matches its own design file.

**How to apply:** Match portal login directly to CustomerPortal.html. Dashboard, invoices, subscription and users must render only CustomerPortalDashboard.html's sidebar/content layout, preserving guards and roles. Compare against each source at 1440px and 375px without adding a marketing wrapper to the reference.

The latest V3 parity brief requires mechanical HTML-to-TSX generation, unchanged source CSS scoped at build time, and locally installed Bootstrap 5.3.8 / Bootstrap Icons 1.11.3. Do not hand-redraw the four pages or substitute icons, images, fonts, wording, or animation libraries.

**Why:** An earlier visual reinterpretation failed the client's apples-to-apples comparison.

**How to apply:** Default the requested content flags to the design values, including the client marquee, four testimonials, payslips, Industries, and annotation lines. This supersedes earlier placeholder/50K/no-annotation instructions on these four pages. Keep API pricing, lead/demo handlers, checkout business logic and tracking; isolate CSS from other routes. Measure every top-level section at 1440px and 375px and disclose gaps rather than claiming identity from approximations.

V3 comparison reports must show screenshots of each page's own header, the Demo icon cards, and section-by-section comparisons, not only a percentage.

**Why:** The user explicitly requested visible evidence after identifying empty Demo SVG tiles and incorrect shared navigation lists.

**How to apply:** Embed reference-versus-app screenshots alongside section measurements; verify the original SVGs actually render rather than checking markup alone.

The older Bloom hero direction below is superseded by V3's current parity brief, including removal of Home hero CTAs. It remains historical context only.

The client's 2026-10-02 review required the original Bloom hero typography and alignment recovered from git history. It did not authorize restoring Bloom's colours or replacing the Human Stories photograph.

**Why:** The client requested Bloom's original type treatment, rather than a new approximation or a reduced version.

**How to apply:** Preserve the three-line tagline and existing hero CTAs and chart motif. Scope typography restoration to the hero, not site-wide headings.

The earlier Bloom palette approval is reopened: the client reported it as “too pink” and not aligned with the Genius software's colours. Only client-supplied brand/product values and logo/image assets can finalize those replacements.

**Why:** Existing tokens are a working palette, not evidence of current client approval. Missing assets are not permission to invent brand material.

**How to apply:** Keep the current image and palette until replacements are provided. Retain the left GeniusPayHR logo; the added parent-company logo slot must stay visibly pending until the real file is supplied. Logo uploads do not by themselves approve a replacement palette; await explicit brand/product colour values rather than infer approval from the artwork.

The user subsequently supplied both real logos and authorized a separate proposed pink option: “a different pink shade” and “pink like but not too pink version to match with the logo.” This permits proposing colours without supplied hex values, but does not establish approved brand tokens or authorize replacing the current photograph.

**Why:** The user explicitly changed the earlier no-inference colour constraint for a separate comparison version, not a final brand approval.

**How to apply:** Use supplied logos and keep proposed softer-pink colours separate from the existing default palette until approval. Keep the current hero photo unless a replacement is supplied.

Pricing feature grouping and final business content require Genius HRTech approval. Current feature lists may be shown inside working expanders, but must remain visibly provisional.

**Why:** The client requested the expandable structure before approving grouping or supplying final content.

**How to apply:** Propose groupings for sign-off rather than embedding them as approved labels. Selling-website design reviews exclude onboarding/SOW and the separate Genius Admin bug list; do not change payment, lead, or analytics flows as part of them.

For the mechanical V3 prototype port, the user explicitly approved matching shared mock feature lists to V3, including the resulting feature-text changes on Compare.

**Why:** The existing mock wording conflicted with source parity; the user chose V3 wording over preserving the older shared prototype text. This does not establish final business-content approval.

**How to apply:** Use the approved V3 feature wording for prototype parity while retaining its provisional business-content status.

The user confirmed that the footer newsletter stays email-only. Mandatory phone validation applies to Home contact and Demo, not the newsletter.

**Why:** The reference has no newsletter phone field; the user chose to preserve that markup when asked about the conflicting phone requirement.

**How to apply:** Do not add a newsletter phone field as part of the V3 port.

The consolidated website review authorizes logo-sampled navy and navy-with-soft-warm-accent proposals alongside the existing softer-pink proposal. These are unlisted, noindex review URLs only; preserve the current default and do not introduce a chooser or switcher.

**Why:** The client requested comparison previews before choosing branding, not a new default or user-selectable themes.

**How to apply:** Keep proposals separate until explicit approval, then remove review-only previews after the client decides.

Exact original Bloom mobile typography conflicts with the requested three-line tagline: the original wraps the last line at 375px. The client's explicit no-wrap requirement takes precedence at small widths; disclose the small-screen size difference rather than claiming pixel identity.

**Why:** Actual reference screenshots showed a fourth “ERP.” line. Matching computed font properties alone also missed a different loaded Outfit font face.

**How to apply:** Compare rendered references and loaded font weights, not only class names or computed weight. Preserve original desktop/tablet treatment and keep any required mobile adjustment explicit.

The Industries KPI inherits an old country count and is not a confirmed industry count.

**Why:** The client explicitly asked to retain the existing value but flag the change of meaning.

**How to apply:** Do not treat 45+ as an approved business claim. The Home V3 prompt superseded the visible warning: on Home it stays a code-only marker (`data-pending="industries-value"`) and no pending/provisional/illustrative annotation text may render on the public page (only the two approved testimonial placeholders and dev-only client-logo tiles).

The pricing presentation must contain six cards, with four or five visible on desktop and the remainder reachable by horizontal scrolling.

**Why:** The user clarified that proving six-package support with browser fixtures was insufficient; six cards must actually appear in the prototype.

**How to apply:** Preserve configured plan details. Until additional plan names/prices are supplied, show clearly labelled pending-detail slots rather than inventing purchasable products or unsupported prices. Exception: the Home V3 pricing block shows only real API plans (three cards + slide-in drawer for the rest) with no pending slots or provisional notes.
