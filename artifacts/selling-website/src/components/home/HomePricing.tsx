import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'wouter';
import { ArrowLeft, Check, ChevronDown, X } from 'lucide-react';
import { useGetPackages, type Package } from '@workspace/api-client-react';
import { HOME_PRICING } from '@/data/homeContent';

const VISIBLE_COUNT = 3;
/* Home shows monthly prices, so purchasable CTAs carry the monthly cycle into checkout. */
const HOME_CYCLE = 'monthly' as const;

const formatPrice = (amount: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

const isCustomPackage = (pkg: Package) => pkg.tier.toLowerCase() === 'custom' || !(pkg.prices?.[HOME_CYCLE] > 0);
const isPopular = (pkg: Package) => pkg.marketingBadges?.some(b => /popular/i.test(b)) ?? false;

function PlanFeatures({ pkg }: { pkg: Package }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  if (!pkg.comparisonHighlights?.length) return null;
  return (
    <div className="hv3-pr-more">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(v => !v)}
        className="hv3-pr-more-title"
        data-testid={`button-features-${pkg.name}`}
      >
        <span>{open ? 'Hide' : 'Show'} {pkg.name} features</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <ul id={panelId} hidden={!open}>
        {pkg.comparisonHighlights.map(f => (
          <li key={f}><Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{f}</li>
        ))}
      </ul>
    </div>
  );
}

function PlanCard({ pkg, onNavigate }: { pkg: Package; onNavigate?: () => void }) {
  const custom = isCustomPackage(pkg);
  const popular = isPopular(pkg);
  return (
    <article className={`hv3-pr-card${popular ? ' hv3-pr-popular' : ''}`} data-testid={`card-home-package-${pkg.id}`}>
      {popular && <span className="hv3-pr-badge">Most popular</span>}
      <h3>{pkg.name}</h3>
      <p className="hv3-pr-desc">{pkg.publicDescription}</p>
      <div className="hv3-pr-price">
        {custom ? <span>Custom</span> : <><span>{formatPrice(pkg.prices[HOME_CYCLE])}</span><small>/mo</small></>}
      </div>
      <PlanFeatures pkg={pkg} />
      {custom ? (
        <Link href="/contact" className="hv3-pr-btn hv3-pr-btn-fill" onClick={onNavigate} data-testid={`link-home-package-${pkg.id}`}>Contact Sales</Link>
      ) : (
        <Link
          href={`/checkout?packageId=${encodeURIComponent(pkg.id)}&cycle=${HOME_CYCLE}`}
          className={`hv3-pr-btn${popular ? ' hv3-pr-btn-fill' : ''}`}
          onClick={onNavigate}
          data-testid={`link-home-package-${pkg.id}`}
        >
          Start Free Trial
        </Link>
      )}
    </article>
  );
}

function PricingDrawer({ open, onClose, packages, returnFocus }: { open: boolean; onClose: () => void; packages: Package[]; returnFocus: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      document.body.style.overflow = 'hidden';
      closeRef.current?.focus();
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') { onClose(); return; }
        if (e.key !== 'Tab' || !drawerRef.current) return;
        /* Keep keyboard focus inside the open drawer. */
        const focusable = Array.from(drawerRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'))
          .filter(el => !el.hidden && el.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const current = document.activeElement;
        if (e.shiftKey && (current === first || !drawerRef.current.contains(current))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (current === last || !drawerRef.current.contains(current))) { e.preventDefault(); first.focus(); }
      };
      document.addEventListener('keydown', onKey);
      return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
    }
    if (wasOpen.current) { wasOpen.current = false; returnFocus(); }
    return undefined;
  }, [open, onClose, returnFocus]);

  return (
    <>
      <div className={`hv3-pr-overlay${open ? ' open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside
        ref={drawerRef}
        className={`hv3-pr-drawer${open ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="home-pr-drawer-title"
        inert={!open}
        aria-hidden={!open}
        data-testid="drawer-home-pricing"
      >
        <div className="hv3-pr-drawer-head">
          <h2 id="home-pr-drawer-title">{HOME_PRICING.drawerTitle}</h2>
          <button ref={closeRef} type="button" className="hv3-pr-close" onClick={onClose} aria-label="Close pricing panel"><X className="h-4 w-4" /></button>
        </div>
        <div className="hv3-pr-drawer-body">
          {packages.map(pkg => <PlanCard key={pkg.id} pkg={pkg} onNavigate={onClose} />)}
        </div>
      </aside>
    </>
  );
}

export function HomePricing() {
  const { data, isLoading, isError } = useGetPackages();
  const packages = (data ?? []).filter(pkg => pkg.isPubliclyListed);
  const visible = packages.slice(0, VISIBLE_COUNT);
  const more = packages.slice(VISIBLE_COUNT);

  const sectionRef = useRef<HTMLElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const [inView, setInView] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !('IntersectionObserver' in window)) { setInView(true); return; }
    const io = new IntersectionObserver(entries => setInView(entries[0]?.isIntersecting ?? false), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const close = useCallback(() => setDrawerOpen(false), []);
  const returnFocus = useCallback(() => fabRef.current?.focus(), []);

  return (
    <section className="hv3-pr" id="pricing" ref={sectionRef} aria-labelledby="home-pr-title">
      <header className="hv3-pr-head">
        <span className="hv3-pr-eyebrow">{HOME_PRICING.eyebrow}</span>
        <h2 id="home-pr-title">{HOME_PRICING.title}</h2>
      </header>

      {isLoading ? (
        <div className="hv3-pr-grid" aria-busy="true" aria-label="Loading pricing">
          {Array.from({ length: VISIBLE_COUNT }, (_, i) => <div key={i} className="hv3-pr-skeleton" data-testid="skeleton-home-package" />)}
        </div>
      ) : isError || !visible.length ? (
        <div className="hv3-pr-error" role="status" data-testid="status-home-pricing-error">
          <p>Pricing details are not available right now.</p>
          <p>
            <Link href="/pricing" className="hv3-explore">See all plans</Link>
            {' '}or{' '}
            <Link href="/contact" className="hv3-explore">contact sales</Link>.
          </p>
        </div>
      ) : (
        <div className="hv3-pr-grid">
          {visible.map(pkg => <PlanCard key={pkg.id} pkg={pkg} />)}
        </div>
      )}

      {more.length > 0 && (
        <>
          <button
            ref={fabRef}
            type="button"
            className={`hv3-pr-fab${inView && !drawerOpen ? ' show' : ''}`}
            onClick={() => setDrawerOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
            tabIndex={inView ? 0 : -1}
            data-testid="button-explore-more-pricing"
          >
            <span>{HOME_PRICING.moreLabel}</span> <ArrowLeft className="hv3-pr-fab-icon h-5 w-5" aria-hidden="true" />
          </button>
          <PricingDrawer open={drawerOpen} onClose={close} packages={more} returnFocus={returnFocus} />
        </>
      )}
    </section>
  );
}
