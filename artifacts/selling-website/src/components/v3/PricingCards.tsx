import { Link } from 'wouter';
import { useState } from 'react';
import {
  useGetModules,
  useGetPackages,
  validateCoupon,
  type AdminCycle,
  type AdminModule,
  type AdminPackage as Package,
} from '@workspace/api-client-react';
import { cycles, estimate, inr } from '@/lib/checkout/pricing';
import {
  modulesForPackage,
  packagePrimaryCta,
  partitionPackageModules,
} from '@/lib/package-modules';
import { PricingEstimatePanel } from '@/components/pricing/PricingEstimatePanel';
import { trackAnalyticsEvent } from '@/lib/tracking';

/** Monthly price label; never renders a rupee zero. */
function priceOf(pkg: Package): string | null {
  if (pkg.isCustom) return null;
  const band = estimate(pkg, 10, 0);
  return 'gross' in band ? inr(band.gross) : null;
}
const isPopular = (pkg: Package, i: number, list: Package[]) =>
  list.some((p) => p.isPopular)
    ? pkg.isPopular
    : i === 1;
const checkoutHref = (pkg: Package, cycle: AdminCycle = 0, count = 10, coupon = '') =>
  `/checkout?${new URLSearchParams({ packageId: String(pkg.id), cycle: String(cycle), employees: String(count), ...(coupon ? { coupon } : {}) })}`;

export function usePublicPackages() {
  const q = useGetPackages();
  const packages = q.data ?? [];
  return { packages, settled: !q.isLoading, isError: q.isError, retry: q.refetch };
}

function PackageModuleList({
  modules,
  variant,
}: {
  modules: AdminModule[];
  variant: 'home' | 'pricing';
}) {
  const [expanded, setExpanded] = useState(false);
  if (modules.length === 0) return null;
  const { visible, hiddenCount, hasMore } = partitionPackageModules(modules, expanded);

  if (variant === 'home') {
    return (
      <div className="pr-more">
        <p className="pr-more-title">Modules included</p>
        <ul>
          {visible.map((m) => (
            <li key={m.id}>{m.name}</li>
          ))}
        </ul>
        {hasMore && (
          <div style={{ padding: '0 14px 12px' }}>
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((prev) => !prev)}
              style={{
                background: 'none',
                border: 'none',
                padding: '2px 0',
                cursor: 'pointer',
                font: '600 0.82rem/1.4 "Inter", sans-serif',
                color: '#3352dd',
                textDecoration: 'underline',
                textUnderlineOffset: '2px',
              }}
            >
              {expanded ? 'Show less' : `View more (${hiddenCount})`}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <h3>Modules included</h3>
      <ul>
        {visible.map((m) => (
          <li key={m.id} style={{ opacity: 1, transform: 'none' }}>
            {m.name}
          </li>
        ))}
      </ul>
      {hasMore && (
        <div style={{ marginTop: '12px' }}>
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            style={{
              background: 'none',
              border: 'none',
              padding: '2px 0',
              cursor: 'pointer',
              font: '600 0.85rem/1.4 "Inter", sans-serif',
              color: 'var(--pp-main, #3352dd)',
              textDecoration: 'underline',
              textUnderlineOffset: '2px',
            }}
          >
            {expanded ? 'Show less' : `View more (${hiddenCount})`}
          </button>
        </div>
      )}
    </>
  );
}

/** Home `#pricing .pr-grid` cards (index.html markup), bound to the purchasable API packages. */
export function HomePricingCards() {
  const { packages } = usePublicPackages();
  const modulesQuery = useGetModules();
  const allModules = modulesQuery.data ?? [];
  const paid = packages.filter((p) => !p.isCustom && priceOf(p) !== null).slice(0, 3);
  return (
    <>
      {paid.map((pkg, i) => {
        const popular = isPopular(pkg, i, paid);
        const pkgModules = modulesForPackage(allModules, pkg.id);
        const cta = packagePrimaryCta(pkg, checkoutHref(pkg));
        return (
          <article key={pkg.id} className={popular ? 'pr-card pr-popular' : 'pr-card'} data-testid={`card-plan-${pkg.id}`}>
            {popular && <span className="pr-badge">Most popular</span>}
            <h3>{pkg.name}</h3>
            {' '}
            <p className="pr-desc">{pkg.tagline}</p>
            {' '}
            <div className="pr-price"><span>{priceOf(pkg)}</span><small>/mo</small></div>
            {' '}
            <PackageModuleList modules={pkgModules} variant="home" />
            {' '}
            <Link
              onClick={() => trackAnalyticsEvent('plan_selected', { package_id: pkg.id, billing_cycle: '0' })}
              href={cta.href}
              className={popular ? 'pr-btn pr-btn-fill' : 'pr-btn'}
              data-testid={`link-plan-${pkg.id}`}
            >
              {cta.label}
            </Link>
          </article>
        );
      })}
    </>
  );
}

/** The source Home drawer custom tier card. */
export function HomeCustomPricingCard() {
  const { packages } = usePublicPackages();
  const modulesQuery = useGetModules();
  const allModules = modulesQuery.data ?? [];
  const pkg = packages.find((p) => p.isCustom);
  if (!pkg) return null;
  const pkgModules = modulesForPackage(allModules, pkg.id);
  const cta = packagePrimaryCta(pkg, `/contact?packageId=${pkg.id}`);
  return (
    <article className="pr-card" data-testid={`card-plan-${pkg.id}`}>
      <h3>{pkg.name}</h3>{' '}
      <p className="pr-desc">{pkg.tagline}</p>{' '}
      <div className="pr-price"><span>Contact sales</span></div>{' '}
      <PackageModuleList modules={pkgModules} variant="home" />{' '}
      <Link
        onClick={() => trackAnalyticsEvent('plan_selected', { package_id: pkg.id })}
        href={cta.href}
        className="pr-btn pr-btn-fill"
        data-testid={`link-plan-${pkg.id}`}
      >
        {cta.label}
      </Link>
    </article>
  );
}

/** /pricing `.pp-list` cards (pricing.html markup), bound to the API packages. */
export function PricingPageCards({ packages }: { packages: Package[] }) {
  const [count, setCount] = useState(10);
  const [cycle, setCycle] = useState<AdminCycle>(1);
  const [coupon, setCoupon] = useState('');
  const [discounts, setDiscounts] = useState<Record<number, { percent: number; message: string; valid: boolean; signature: string }>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const query = useGetPackages();
  const modulesQuery = useGetModules();
  const allModules = modulesQuery.data ?? [];
  const apply = async () => {
    setBusy(true); setMessage(''); setDiscounts({});
    try {
      const values = await Promise.all(packages.filter((p) => !p.isCustom).map(async (p) =>
        [p.id, await validateCoupon({ code: coupon.trim(), packageId: p.id, billingCycle: cycle })] as const));
      setDiscounts(Object.fromEntries(values.map(([id, r]) => [id, { percent: r.valid ? r.discountPercent : 0, message: r.message, valid: r.valid, signature: `${cycle}:${coupon.trim()}` }])));
    } catch { setMessage('Coupon could not be checked. Please retry.'); }
    finally { setBusy(false); }
  };
  return (
    <>
      <div className="pp-card" style={{ zIndex: packages.length + 1 }}>
        <div className="pp-info">
          <label htmlFor="pricing-employees">Employee count</label>
          <input id="pricing-employees" type="number" min="1" max="1000000" step="1" value={Number.isNaN(count) ? '' : count} onChange={(e) => setCount(e.target.valueAsNumber)} className="form-control" />
        </div>
        <div className="pp-features">
          <label htmlFor="pricing-cycle">Billing cycle</label>
          <select id="pricing-cycle" value={cycle} onChange={(e) => { setCycle(Number(e.target.value) as AdminCycle); setDiscounts({}); trackAnalyticsEvent('cycle_changed', { billing_cycle: e.target.value }); }} className="form-select">
            {cycles.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <label htmlFor="pricing-coupon">Coupon</label>
          <input id="pricing-coupon" value={coupon} maxLength={50} onChange={(e) => { setCoupon(e.target.value); setDiscounts({}); }} className="form-control" />
        </div>
        <div className="pp-buy"><button type="button" className="pp-btn" disabled={!coupon.trim() || busy} onClick={apply}>{busy ? 'Checking…' : 'Apply'}</button><p role="status">{message}</p></div>
      </div>
      {query.isError && (
        <PricingEstimatePanel
          employees={count}
          cycleName={cycles.find((c) => c.id === cycle)?.name ?? 'Quarterly'}
          error="Plans could not be loaded right now. Please try again."
          errorAction={
            <button type="button" className="pp-btn" onClick={() => query.refetch()}>
              Retry
            </button>
          }
        />
      )}
      {query.isLoading && (
        <PricingEstimatePanel
          isLoading
          employees={count}
          cycleName={cycles.find((c) => c.id === cycle)?.name ?? 'Quarterly'}
        />
      )}
      {packages.map((pkg, i) => {
        const applied = discounts[pkg.id]?.signature === `${cycle}:${coupon.trim()}` ? discounts[pkg.id] : undefined;
        const totals = estimate(pkg, count, cycle, applied?.percent ?? 0);
        const price = 'total' in totals ? inr(totals.total) : null;
        const cycleName = cycles.find((c) => c.id === cycle)?.name ?? 'Quarterly';
        const popular = price !== null && isPopular(pkg, i, packages);
        const fill = popular || price === null;
        const pkgModules = modulesForPackage(allModules, pkg.id);
        const cta = packagePrimaryCta(pkg, checkoutHref(pkg, cycle, count, applied?.valid ? coupon.trim() : ''));
        return (
          <article key={pkg.id} style={{ zIndex: packages.length - i }} className={popular ? 'pp-card pp-popular' : 'pp-card'} data-testid={`card-plan-${pkg.id}`}>
            {popular && <span className="pp-badge"><i className="bi bi-stars" /> Most popular</span>}
            <div className="pp-info">
              <span className="pp-num">{String(i + 1).padStart(2, '0')}</span>
              {' '}
              <h2>{pkg.name}</h2>
              {' '}
              <p>{pkg.tagline}</p>
            </div>
            {' '}
            <div
              className="pp-features"
              style={pkgModules.length === 0 ? { background: 'transparent', borderColor: 'transparent' } : undefined}
            >
              <PackageModuleList modules={pkgModules} variant="pricing" />
            </div>
            {' '}
            <div className="pp-buy">
              {pkg.isCustom ? (
                <div className="pp-price"><span>Contact sales</span></div>
              ) : (
                <PricingEstimatePanel
                  isCustom={pkg.isCustom}
                  isLoading={busy}
                  error={'error' in totals ? totals.error : null}
                  employees={count}
                  cycleName={cycleName}
                  amounts={'total' in totals ? totals : null}
                  couponCode={applied?.valid ? coupon.trim() : undefined}
                />
              )}
              {applied && !applied.valid && <p role="status" className="gp-estimate-coupon-msg">{applied.message}</p>}
              {' '}
              {pkg.isCustom ? (
                <Link
                  onClick={() => trackAnalyticsEvent('plan_selected', { package_id: pkg.id })}
                  href={cta.href}
                  className="pp-btn pp-btn-fill"
                  data-testid={`link-plan-${pkg.id}`}
                >
                  {cta.label} <i className="bi bi-arrow-right" />
                </Link>
              ) : cta.kind === 'trial' ? (
                <Link
                  onClick={() => trackAnalyticsEvent('plan_selected', { package_id: pkg.id, billing_cycle: String(cycle) })}
                  href={cta.href}
                  className={fill ? 'pp-btn pp-btn-fill' : 'pp-btn'}
                  data-testid={`link-plan-${pkg.id}`}
                >
                  {cta.label} <i className="bi bi-arrow-right" />
                </Link>
              ) : price ? (
                <Link
                  onClick={() => trackAnalyticsEvent('plan_selected', { package_id: pkg.id, billing_cycle: String(cycle) })}
                  href={cta.href}
                  className={fill ? 'pp-btn pp-btn-fill' : 'pp-btn'}
                  data-testid={`link-plan-${pkg.id}`}
                >
                  {cta.label} <i className="bi bi-arrow-right" />
                </Link>
              ) : <button className="pp-btn" type="button" disabled>Unavailable</button>}
            </div>
          </article>
        );
      })}
    </>
  );
}
