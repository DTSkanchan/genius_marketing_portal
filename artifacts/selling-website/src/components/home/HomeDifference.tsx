import { Link } from 'wouter';
import { ArrowRight, CheckCircle2, Zap } from 'lucide-react';
import { HOME_DIFFERENCE } from '@/data/homeContent';
import { CountUp, useInViewOnce, useRevealSection } from './homeMotion';

export function HomeDifference() {
  const reveal = useRevealSection<HTMLElement>();
  const [statsRef, statsInView] = useInViewOnce<HTMLDivElement>(0.3);
  return (
    <section className={`hv3-dx ${reveal.className}`} id="difference" ref={reveal.ref} aria-labelledby="dx-title">
      <div className="hv3-dx-card">
        <div className="hv3-dx-grid">
          <div className="hv3-dx-intro">
            <span className="hv3-dx-pill hv3-reveal" style={{ '--d': 0 } as React.CSSProperties}><Zap className="h-3.5 w-3.5" aria-hidden="true" /> {HOME_DIFFERENCE.pill}</span>
            <h2 id="dx-title" className="hv3-reveal" style={{ '--d': 1 } as React.CSSProperties}>The <span className="hv3-dx-brand">GeniusPayHR</span> Difference</h2>
            <p className="hv3-dx-lead hv3-reveal" style={{ '--d': 2 } as React.CSSProperties}>{HOME_DIFFERENCE.lead}</p>
            <ul className="hv3-dx-list">
              {HOME_DIFFERENCE.bullets.map((b, i) => (
                <li key={b} className="hv3-reveal" style={{ '--d': 3 + i } as React.CSSProperties}><CheckCircle2 className="h-[18px] w-[18px]" aria-hidden="true" /> {b}</li>
              ))}
            </ul>
            <Link href={HOME_DIFFERENCE.cta.href} className="hv3-dx-btn hv3-reveal" style={{ '--d': 8 } as React.CSSProperties} data-testid="button-difference-demo">
              {HOME_DIFFERENCE.cta.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="hv3-dx-compare hv3-reveal" style={{ '--d': 3 } as React.CSSProperties} role="table" aria-label="GeniusPayHR compared with legacy ERP">
            <div className="hv3-dx-row hv3-dx-head" role="row">
              <span role="columnheader">Feature</span>
              <span role="columnheader" className="us">GeniusPayHR</span>
              <span role="columnheader" className="old">Legacy ERP</span>
            </div>
            {HOME_DIFFERENCE.compare.map((row, i) => (
              <div key={row.label} className="hv3-dx-row" role="row" style={{ '--r': i } as React.CSSProperties}>
                <span role="cell" className="f">{row.label}</span>
                <span role="cell" className="us">{row.us}</span>
                <span role="cell" className="old">{row.them}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="hv3-dx-stats" ref={statsRef}>
          {HOME_DIFFERENCE.stats.map((s, i) => (
            <div key={s.label} className="hv3-dx-stat hv3-reveal" style={{ '--d': i } as React.CSSProperties}>
              <strong data-pending={s.pendingKey} data-testid={s.testId}>
                <CountUp target={s.target} decimals={s.decimals} prefix={s.prefix} suffix={s.suffix} start={statsInView} />
              </strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
