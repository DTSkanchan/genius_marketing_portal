import { Link } from 'wouter';
import { useGetPackages, type Package } from '@workspace/api-client-react';

/** Monthly price label; never renders a rupee zero. */
function priceOf(pkg: Package): string | null {
  return pkg.prices.monthly > 0 ? `₹${pkg.prices.monthly}` : null;
}
const isPopular = (pkg: Package, i: number, list: Package[]) =>
  list.some((p) => p.marketingBadges.some((b) => /popular/i.test(b)))
    ? pkg.marketingBadges.some((b) => /popular/i.test(b))
    : i === 1;
const checkoutHref = (pkg: Package) => `/checkout?packageId=${encodeURIComponent(pkg.id)}&cycle=monthly`;

export function usePublicPackages() {
  const q = useGetPackages();
  const packages = (q.data ?? []).filter((p) => p.isPubliclyListed);
  return { packages, settled: !q.isLoading, isError: q.isError };
}

/** Home `#pricing .pr-grid` cards (index.html markup), bound to the purchasable API packages. */
export function HomePricingCards() {
  const { packages } = usePublicPackages();
  const paid = packages.filter((p) => p.prices.monthly > 0).slice(0, 3);
  return (
    <>
      {paid.map((pkg, i) => {
        const popular = isPopular(pkg, i, paid);
        return (
          <article key={pkg.id} className={popular ? 'pr-card pr-popular' : 'pr-card'} data-testid={`card-plan-${pkg.id}`}>
            {popular && <span className="pr-badge">Most popular</span>}
            <h3>{pkg.name}</h3>
            {' '}
            <p className="pr-desc">{pkg.publicDescription}</p>
            {' '}
            <div className="pr-price"><span>{priceOf(pkg)}</span><small>/mo</small></div>
            {' '}
            <div className="pr-more">
              <p className="pr-more-title">{`${pkg.name} features `}<small>(provisional)</small></p>
              {' '}
              <ul>
                {pkg.comparisonHighlights.map((f) => <li key={f}>{f}</li>)}
              </ul>
            </div>
            {' '}
            <Link href={checkoutHref(pkg)} className={popular ? 'pr-btn pr-btn-fill' : 'pr-btn'} data-testid={`link-plan-${pkg.id}`}>Start Free Trial</Link>
          </article>
        );
      })}
    </>
  );
}

/** The source Home drawer keeps its original details/summary card structure. */
export function HomeCustomPricingCard() {
  const { packages } = usePublicPackages();
  const pkg = packages.find(p => p.prices.monthly <= 0);
  if (!pkg) return null;
  return (
    <article className="pr-card">
      <h3>{pkg.name}</h3>{' '}
      <p className="pr-desc">{pkg.publicDescription}</p>{' '}
      <div className="pr-price"><span>Custom</span></div>{' '}
      <details className="pr-more">
        <summary>Show {pkg.name} features <small>(provisional)</small></summary>{' '}
        <ul>{pkg.comparisonHighlights.map(feature => <li key={feature}>{feature}</li>)}</ul>
      </details>{' '}
      <Link href="/contact" className="pr-btn pr-btn-fill">Contact Sales</Link>
    </article>
  );
}

/** /pricing `.pp-list` cards (pricing.html markup), bound to the API packages. */
export function PricingPageCards({ packages }: { packages: Package[] }) {
  return (
    <>
      {packages.map((pkg, i) => {
        const price = priceOf(pkg);
        const popular = price !== null && isPopular(pkg, i, packages);
        const fill = popular || price === null;
        return (
          <article key={pkg.id} className={popular ? 'pp-card pp-popular' : 'pp-card'} data-testid={`card-plan-${pkg.id}`}>
            {popular && <span className="pp-badge"><i className="bi bi-stars" /> Most popular</span>}
            <div className="pp-info">
              <span className="pp-num">{String(i + 1).padStart(2, '0')}</span>
              {' '}
              <h2>{pkg.name}</h2>
              {' '}
              <p>{pkg.publicDescription}</p>
            </div>
            {' '}
            <div className="pp-features">
              <h3>{`${pkg.name} features `}<small>(provisional)</small></h3>
              {' '}
              <ul>
                {pkg.comparisonHighlights.map((f) => <li key={f}><i className="bi bi-check-circle-fill" /> {f}</li>)}
              </ul>
            </div>
            {' '}
            <div className="pp-buy">
              {price ? <div className="pp-price"><span>{price}</span><small>/mo</small></div> : <div className="pp-price"><span>Custom</span></div>}
              {' '}
              {price ? (
                <Link href={checkoutHref(pkg)} className={fill ? 'pp-btn pp-btn-fill' : 'pp-btn'} data-testid={`link-plan-${pkg.id}`}>Start Free Trial <i className="bi bi-arrow-right" /></Link>
              ) : (
                <Link href="/contact" className="pp-btn pp-btn-fill" data-testid={`link-plan-${pkg.id}`}>Contact Sales <i className="bi bi-arrow-right" /></Link>
              )}
            </div>
          </article>
        );
      })}
    </>
  );
}
