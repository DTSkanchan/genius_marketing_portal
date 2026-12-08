import { Link } from 'wouter';
import { useEffect, useState } from 'react';
import {
  useGetModules,
  useGetPackages,
  validateCoupon,
  type AdminCycle,
  type AdminModule,
  type AdminPackage as Package,
} from '@workspace/api-client-react';
import {
  cycleMeta,
  cycleSummaryLabel,
  estimate,
  firstOfferedCycle,
  inr,
  isBillingCycleValidationError,
  offeredCycles,
  packagePriceForCycle,
  RESET_CYCLE_MESSAGE,
  UNAVAILABLE_CYCLE_MESSAGE,
} from '@/lib/checkout/pricing';
import {
  modulesForPackage,
  packagePrimaryCta,
  partitionPackageModules,
} from '@/lib/package-modules';
import { PricingEstimatePanel } from '@/components/pricing/PricingEstimatePanel';
import { trackAnalyticsEvent } from '@/lib/tracking';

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
            <i className="bi bi-check-circle-fill" aria-hidden="true" />
            <span>{m.name}</span>
          </li>
        ))}
      </ul>
      {hasMore && (
        <div className="pp-more-wrap">
          <button
            type="button"
            className="pp-more-btn"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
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
  const paid = packages.filter((p) => !p.isCustom).slice(0, 3);
  const availableCycles = offeredCycles(paid);
  const [cycle, setCycle] = useState<AdminCycle>(0);

  useEffect(() => {
    if (paid.length > 0 && !availableCycles.some((c) => c.id === cycle)) {
      setCycle(firstOfferedCycle(paid));
    }
  }, [paid.length, availableCycles, cycle]);

  const activeMeta = cycleMeta(cycle);

  return (
    <>
      {paid.length > 0 && (
        <div
          style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'center', marginBottom: '8px' }}
          aria-label="Home billing cycle"
        >
          <div className="pp-cycle-pills" role="group" aria-label="Billing cycle" data-testid="home-cycle-switcher">
            {availableCycles.map((c) => {
              const active = cycle === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={active}
                  className={active ? 'pp-cycle-pill is-active' : 'pp-cycle-pill'}
                  onClick={() => {
                    setCycle(c.id as AdminCycle);
                    trackAnalyticsEvent('cycle_changed', { billing_cycle: String(c.id) });
                  }}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {paid.map((pkg, i) => {
        const popular = isPopular(pkg, i, paid);
        const pkgModules = modulesForPackage(allModules, pkg.id);
        const rawPrice = packagePriceForCycle(pkg, cycle, 10);
        const cta = packagePrimaryCta(pkg, checkoutHref(pkg, cycle, 10));
        return (
          <article key={pkg.id} className={popular ? 'pr-card pr-popular' : 'pr-card'} data-testid={`card-plan-${pkg.id}`}>
            {popular && <span className="pr-badge">Most popular</span>}
            <h3>{pkg.name}</h3>
            {' '}
            <p className="pr-desc">{pkg.tagline}</p>
            {' '}
            {rawPrice !== null ? (
              <div className="pr-price"><span>{inr(rawPrice)}</span><small>{activeMeta.suffix}</small></div>
            ) : (
              <p className="pr-desc" style={{ fontWeight: 600, color: '#64748b' }} data-testid={`unavailable-cycle-${pkg.id}`}>
                {UNAVAILABLE_CYCLE_MESSAGE}
              </p>
            )}
            {' '}
            <PackageModuleList modules={pkgModules} variant="home" />
            {' '}
            {rawPrice !== null ? (
              <Link
                onClick={() => trackAnalyticsEvent('plan_selected', { package_id: pkg.id, billing_cycle: String(cycle) })}
                href={cta.href}
                className={popular ? 'pr-btn pr-btn-fill' : 'pr-btn'}
                data-testid={`link-plan-${pkg.id}`}
              >
                {cta.label}
              </Link>
            ) : (
              <button
                type="button"
                className="pr-btn"
                disabled
                style={{ opacity: 0.5, cursor: 'not-allowed' }}
                data-testid={`disabled-plan-${pkg.id}`}
              >
                {cta.label}
              </button>
            )}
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
  const [expandedBreakdowns, setExpandedBreakdowns] = useState<Record<number, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const query = useGetPackages();
  const modulesQuery = useGetModules();
  const allModules = modulesQuery.data ?? [];
  const availableCycles = offeredCycles(packages);
  const activeMeta = cycleMeta(cycle);
  const cycleName = cycleSummaryLabel(cycle);
  const safeCount = Number.isInteger(count) && count > 0 ? count : 0;

  useEffect(() => {
    if (packages.length > 0 && !availableCycles.some((c) => c.id === cycle)) {
      setCycle(firstOfferedCycle(packages));
    }
  }, [packages.length, availableCycles, cycle]);

  const toggleBreakdown = (pkgId: number) =>
    setExpandedBreakdowns((prev) => ({ ...prev, [pkgId]: !prev[pkgId] }));

  const apply = async () => {
    setBusy(true); setMessage(''); setDiscounts({});
    try {
      const targets = packages.filter((p) => !p.isCustom && packagePriceForCycle(p, cycle, count) !== null);
      const list = targets.length > 0 ? targets : packages.filter((p) => !p.isCustom);
      const values = await Promise.all(list.map(async (p) =>
        [p.id, await validateCoupon({ code: coupon.trim(), packageId: p.id, billingCycle: cycle })] as const));
      const next = Object.fromEntries(values.map(([id, r]) => [id, { percent: r.valid ? r.discountPercent : 0, message: r.message, valid: r.valid, signature: `${cycle}:${coupon.trim()}` }]));
      setDiscounts(next);
      const anyValid = values.some(([, r]) => r.valid);
      const firstMsg = values[0]?.[1]?.message ?? '';
      if (anyValid) {
        setMessage(`${coupon.trim().toUpperCase()} applied.`);
      } else if (firstMsg) {
        setMessage(firstMsg);
      }
    } catch (err) {
      if (isBillingCycleValidationError(err)) {
        setCycle(firstOfferedCycle(packages));
        setMessage(RESET_CYCLE_MESSAGE);
      } else {
        setMessage('Coupon could not be checked. Please retry.');
      }
    }
    finally { setBusy(false); }
  };

  return (
    <>
      <div className="pp-controls" style={{ zIndex: packages.length + 1 }} aria-label="Pricing options">
        <div className="pp-ctrl-group pp-ctrl-employees">
          <label htmlFor="pricing-employees" className="pp-ctrl-label">Employees</label>
          <input
            id="pricing-employees"
            type="number"
            min="1"
            max="1000000"
            step="1"
            value={Number.isNaN(count) ? '' : count}
            onChange={(e) => setCount(e.target.valueAsNumber)}
            className="pp-ctrl-input"
          />
        </div>

        <div className="pp-ctrl-group pp-ctrl-cycle">
          <span className="pp-ctrl-label" id="pricing-cycle-label">Billing cycle</span>
          <div className="pp-cycle-pills" role="group" aria-labelledby="pricing-cycle-label" data-testid="pricing-cycle-switcher">
            {availableCycles.map((c) => {
              const active = cycle === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={active}
                  className={active ? 'pp-cycle-pill is-active' : 'pp-cycle-pill'}
                  onClick={() => {
                    setCycle(c.id as AdminCycle);
                    setDiscounts({});
                    setMessage('');
                    trackAnalyticsEvent('cycle_changed', { billing_cycle: String(c.id) });
                  }}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pp-ctrl-group pp-ctrl-coupon">
          <label htmlFor="pricing-coupon" className="pp-ctrl-label">Coupon code</label>
          <div className="pp-coupon-row">
            <input
              id="pricing-coupon"
              value={coupon}
              maxLength={50}
              placeholder="Enter code"
              onChange={(e) => { setCoupon(e.target.value); setDiscounts({}); setMessage(''); }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && coupon.trim() && !busy) {
                  e.preventDefault();
                  void apply();
                }
              }}
              className="pp-ctrl-input"
            />
            <button
              type="button"
              className="pp-ctrl-apply"
              disabled={!coupon.trim() || busy}
              onClick={apply}
            >
              {busy ? 'Checking…' : 'Apply'}
            </button>
          </div>
          {message && <p role="status" className="pp-ctrl-status">{message}</p>}
        </div>
      </div>

      {query.isError && (
        <PricingEstimatePanel
          employees={count}
          cycleName={cycleName}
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
          cycleName={cycleName}
        />
      )}
      {packages.map((pkg, i) => {
        const applied = discounts[pkg.id]?.signature === `${cycle}:${coupon.trim()}` ? discounts[pkg.id] : undefined;
        const totals = estimate(pkg, count, cycle, applied?.percent ?? 0);
        const price = 'total' in totals ? inr(totals.total) : null;
        const popular = price !== null && isPopular(pkg, i, packages);
        const fill = popular || price === null;
        const pkgModules = modulesForPackage(allModules, pkg.id);
        const cta = packagePrimaryCta(pkg, checkoutHref(pkg, cycle, count, applied?.valid ? coupon.trim() : ''));
        const breakdownOpen = !!expandedBreakdowns[pkg.id];
        const validCouponCode = applied?.valid ? coupon.trim().toUpperCase() : undefined;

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
                <div className="pp-price"><span>Custom</span></div>
              ) : busy ? (
                <PricingEstimatePanel
                  isLoading
                  employees={count}
                  cycleName={cycleName}
                />
              ) : 'total' in totals ? (
                <div className="pp-price-head">
                  <div className="pp-price">
                    <span>{price}</span>
                    <small>{activeMeta.suffix}</small>
                  </div>
                  <p className="pp-price-sub">
                    Incl. 18% GST · {safeCount} {safeCount === 1 ? 'employee' : 'employees'}
                  </p>
                  {totals.discount > 0 && (
                    <span className="pp-savings-pill">
                      {validCouponCode ? `${validCouponCode} · ` : ''}Saved {inr(totals.discount)}
                    </span>
                  )}
                </div>
              ) : 'unavailableCycle' in totals && totals.unavailableCycle ? (
                <div className="pp-price-head" data-testid={`unavailable-cycle-${pkg.id}`}>
                  <p className="pp-price-sub" style={{ fontWeight: 600, color: '#475569' }}>
                    {UNAVAILABLE_CYCLE_MESSAGE}
                  </p>
                </div>
              ) : (
                <PricingEstimatePanel
                  error={totals.error}
                  employees={count}
                  cycleName={cycleName}
                />
              )}

              {pkg.isCustom ? (
                <Link
                  onClick={() => trackAnalyticsEvent('plan_selected', { package_id: pkg.id })}
                  href={cta.href}
                  className="pp-btn pp-btn-fill"
                  data-testid={`link-plan-${pkg.id}`}
                >
                  {cta.label} <i className="bi bi-arrow-right" />
                </Link>
              ) : 'unavailableCycle' in totals && totals.unavailableCycle ? (
                <button className="pp-btn" type="button" disabled data-testid={`disabled-plan-${pkg.id}`}>
                  {cta.label}
                </button>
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

              {!pkg.isCustom && !busy && 'total' in totals && (
                <button
                  type="button"
                  className="pp-breakdown-toggle"
                  aria-expanded={breakdownOpen}
                  aria-controls={`breakdown-plan-${pkg.id}`}
                  onClick={() => toggleBreakdown(pkg.id)}
                >
                  <span>{breakdownOpen ? 'Hide breakdown' : 'View breakdown'}</span>
                  <i className={`bi ${breakdownOpen ? 'bi-chevron-up' : 'bi-chevron-down'}`} aria-hidden="true" />
                </button>
              )}
            </div>

            {!pkg.isCustom && !busy && 'total' in totals && breakdownOpen && (
              <div id={`breakdown-plan-${pkg.id}`} className="pp-breakdown-tray">
                <PricingEstimatePanel
                  isCustom={pkg.isCustom}
                  employees={count}
                  cycleName={cycleName}
                  amounts={totals}
                  couponCode={validCouponCode}
                />
              </div>
            )}
          </article>
        );
      })}
    </>
  );
}
