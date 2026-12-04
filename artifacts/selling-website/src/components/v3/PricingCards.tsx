import { Link } from 'wouter';
import { useState } from 'react';
import { useGetPackages, validateCoupon, type AdminPackage as Package, type AdminCycle } from '@workspace/api-client-react';
import { cycles, estimate, inr } from '@/lib/checkout/pricing';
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
const checkoutHref = (pkg: Package, cycle: AdminCycle = 0, count = 10, coupon = '') => `/checkout?${new URLSearchParams({ packageId: String(pkg.id), cycle: String(cycle), employees: String(count), ...(coupon ? { coupon } : {}) })}`;

export function usePublicPackages() {
  const q = useGetPackages();
  const packages = q.data ?? [];
  return { packages, settled: !q.isLoading, isError: q.isError, retry: q.refetch };
}

/** Home `#pricing .pr-grid` cards (index.html markup), bound to the purchasable API packages. */
export function HomePricingCards() {
  const { packages } = usePublicPackages();
  const paid = packages.filter((p) => !p.isCustom && priceOf(p) !== null).slice(0, 3);
  return (
    <>
      {paid.map((pkg, i) => {
        const popular = isPopular(pkg, i, paid);
        return (
          <article key={pkg.id} className={popular ? 'pr-card pr-popular' : 'pr-card'} data-testid={`card-plan-${pkg.id}`}>
            {popular && <span className="pr-badge">Most popular</span>}
            <h3>{pkg.name}</h3>
            {' '}
            <p className="pr-desc">{pkg.tagline}</p>
            {' '}
            <div className="pr-price"><span>{priceOf(pkg)}</span><small>/mo</small></div>
            {' '}
            <div className="pr-more">
              <p className="pr-more-title">{`${pkg.name} features `}<small>(provisional)</small></p>
              {' '}
              <ul>
                {pkg.features.map((f) => <li key={f.id}>{f.name}</li>)}
              </ul>
            </div>
            {' '}
            <Link onClick={() => trackAnalyticsEvent('plan_selected', { package_id: pkg.id, billing_cycle: '0' })} href={checkoutHref(pkg)} className={popular ? 'pr-btn pr-btn-fill' : 'pr-btn'} data-testid={`link-plan-${pkg.id}`}>Start Free Trial</Link>
          </article>
        );
      })}
    </>
  );
}

/** The source Home drawer keeps its original details/summary card structure. */
export function HomeCustomPricingCard() {
  const { packages } = usePublicPackages();
  const pkg = packages.find(p => p.isCustom);
  if (!pkg) return null;
  return (
    <article className="pr-card">
      <h3>{pkg.name}</h3>{' '}
      <p className="pr-desc">{pkg.tagline}</p>{' '}
      <div className="pr-price"><span>Contact Sales</span></div>{' '}
      <details className="pr-more">
        <summary>Show {pkg.name} features <small>(provisional)</small></summary>{' '}
        <ul>{pkg.features.map(feature => <li key={feature.id}>{feature.name}</li>)}</ul>
      </details>{' '}
      <Link onClick={() => trackAnalyticsEvent('plan_selected', { package_id: pkg.id })} href={`/contact?packageId=${pkg.id}`} className="pr-btn pr-btn-fill">Contact Sales</Link>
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
  const apply = async () => {
    setBusy(true); setMessage(''); setDiscounts({});
    try {
      const values = await Promise.all(packages.filter(p => !p.isCustom).map(async p =>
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
          <input id="pricing-employees" type="number" min="1" max="1000000" step="1" value={Number.isNaN(count) ? '' : count} onChange={e => setCount(e.target.valueAsNumber)} className="form-control" />
        </div>
        <div className="pp-features">
          <label htmlFor="pricing-cycle">Billing cycle</label>
          <select id="pricing-cycle" value={cycle} onChange={e => { setCycle(Number(e.target.value) as AdminCycle); setDiscounts({}); trackAnalyticsEvent('cycle_changed', { billing_cycle: e.target.value }); }} className="form-select">
            {cycles.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <label htmlFor="pricing-coupon">Coupon</label>
          <input id="pricing-coupon" value={coupon} maxLength={50} onChange={e => { setCoupon(e.target.value); setDiscounts({}); }} className="form-control" />
        </div>
        <div className="pp-buy"><button type="button" className="pp-btn" disabled={!coupon.trim() || busy} onClick={apply}>{busy ? 'Checking…' : 'Apply'}</button><p role="status">{message}</p></div>
      </div>
      {query.isError && <p role="alert">Plans could not be loaded. <button type="button" onClick={() => query.refetch()}>Retry</button></p>}
      {query.isLoading && <p role="status">Loading plans…</p>}
      {packages.map((pkg, i) => {
        const applied = discounts[pkg.id]?.signature === `${cycle}:${coupon.trim()}` ? discounts[pkg.id] : undefined;
        const totals = estimate(pkg, count, cycle, applied?.percent ?? 0);
        const price = 'total' in totals ? inr(totals.total) : null;
        const popular = price !== null && isPopular(pkg, i, packages);
        const fill = popular || price === null;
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
            <div className="pp-features">
              <h3>{`${pkg.name} features `}<small>(provisional)</small></h3>
              {' '}
              <ul>
                {pkg.features.map((f) => <li key={f.id}><i className="bi bi-check-circle-fill" /> {f.name}</li>)}
              </ul>
            </div>
            {' '}
            <div className="pp-buy">
              {pkg.isCustom ? <div className="pp-price"><span>Contact Sales</span></div> : 'total' in totals ? <>
                <div className="pp-price"><span>{price}</span><small>Estimate</small></div>
                <dl><dt>Gross</dt><dd>{inr(totals.gross)}</dd><dt>Discount</dt><dd>{inr(totals.discount)}</dd><dt>Net</dt><dd>{inr(totals.net)}</dd><dt>GST (18%)</dt><dd>{inr(totals.gst)}</dd></dl>
              </> : <p role="alert">{totals.error}</p>}
              {applied && <p role="status">{applied.message}</p>}
              {' '}
              {price ? (
                <Link onClick={() => trackAnalyticsEvent('plan_selected', { package_id: pkg.id, billing_cycle: String(cycle) })} href={checkoutHref(pkg, cycle, count, applied?.valid ? coupon.trim() : '')} className={fill ? 'pp-btn pp-btn-fill' : 'pp-btn'} data-testid={`link-plan-${pkg.id}`}>Start Free Trial <i className="bi bi-arrow-right" /></Link>
              ) : pkg.isCustom ? (
                <Link onClick={() => trackAnalyticsEvent('plan_selected', { package_id: pkg.id })} href={`/contact?packageId=${pkg.id}`} className="pp-btn pp-btn-fill" data-testid={`link-plan-${pkg.id}`}>Contact Sales <i className="bi bi-arrow-right" /></Link>
              ) : <button className="pp-btn" type="button" disabled>Unavailable</button>}
            </div>
          </article>
        );
      })}
    </>
  );
}
