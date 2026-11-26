import { HOME_INTEGRATIONS } from '@/data/homeContent';
import { useRevealSection } from './homeMotion';

export function HomeIntegrations() {
  const reveal = useRevealSection<HTMLElement>();
  return (
    <section className={`hv3-int ${reveal.className}`} id="integrations" ref={reveal.ref} aria-labelledby="int-title">
      <div className="hv3-int-inner">
        <header>
          <span className="hv3-int-eyebrow hv3-reveal" style={{ '--d': 0 } as React.CSSProperties}>{HOME_INTEGRATIONS.eyebrow}</span>
          <h2 id="int-title" className="hv3-reveal" style={{ '--d': 1 } as React.CSSProperties}>
            {HOME_INTEGRATIONS.titleBefore} <span className="hv3-int-grad">{HOME_INTEGRATIONS.titleHighlight}</span>
          </h2>
          <p className="hv3-int-lead hv3-reveal" style={{ '--d': 2 } as React.CSSProperties}>{HOME_INTEGRATIONS.lead}</p>
        </header>
        <ul className="hv3-int-grid">
          {HOME_INTEGRATIONS.tools.map((tool, i) => (
            <li key={tool.name} className="hv3-int-card hv3-reveal" style={{ '--d': i } as React.CSSProperties}>
              <span className={`hv3-int-icon hv3-t-${tool.tone}`} aria-hidden="true"><tool.icon className="h-6 w-6" /></span>
              <span className="hv3-int-name">{tool.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
