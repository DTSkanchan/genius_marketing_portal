import { CLIENT_LOGOS, CLIENTS_TITLE, HOME_KPIS } from '@/data/homeContent';
import { CountUp, useInViewOnce } from './homeMotion';

const realLogos = CLIENT_LOGOS.filter(l => !l.pending && l.logoSrc);
/* Neutral placeholder tiles are a development aid only; production hides the marquee until real logos exist. */
const showPlaceholders = import.meta.env.DEV && realLogos.length === 0;

function ClientMarquee() {
  if (!realLogos.length && !showPlaceholders) return null;
  const items = realLogos.length ? realLogos : CLIENT_LOGOS;
  const renderItem = (logo: (typeof items)[number], clone: boolean) => (
    <li key={`${logo.id}${clone ? '-clone' : ''}`} aria-hidden={clone || undefined}>
      {logo.logoSrc && !logo.pending ? (
        <img src={logo.logoSrc} alt={clone ? '' : (logo.name ?? 'Client logo')} width={160} height={48} className="hv3-client-logo" />
      ) : import.meta.env.DEV ? (
        <span className="hv3-client-pending" data-pending="client-logo">Client logo pending</span>
      ) : null}
    </li>
  );
  return (
    <div className="hv3-marquee" data-testid="clients-marquee">
      <ul className="hv3-marquee-track">
        {items.map(l => renderItem(l, false))}
        {items.map(l => renderItem(l, true))}
      </ul>
    </div>
  );
}

export function HomeClients() {
  const [kpiRef, kpiInView] = useInViewOnce<HTMLDivElement>(0.4);
  return (
    <>
      <section className="hv3-clients" aria-labelledby="clients-title">
        <h2 className="hv3-clients-title" id="clients-title">{CLIENTS_TITLE}</h2>
        <ClientMarquee />
      </section>

      <div className="hv3-stats" id="stats" ref={kpiRef} data-testid="home-kpi-strip">
        <ul className="hv3-stats-grid" aria-label="GeniusPayHR at a glance">
          {HOME_KPIS.map(kpi => (
            <li key={kpi.label} className="hv3-stat">
              <span className={`hv3-stat-icon hv3-t-${kpi.tone}`} aria-hidden="true"><kpi.icon className="h-5 w-5" /></span>
              <p className="hv3-stat-number">
                <CountUp target={kpi.target} decimals={kpi.decimals} prefix={kpi.prefix} suffix={kpi.suffix} start={kpiInView} duration={2000} />
              </p>
              <p className="hv3-stat-label">{kpi.label}</p>
              {kpi.sub && <p className="hv3-stat-sub">{kpi.sub}</p>}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
