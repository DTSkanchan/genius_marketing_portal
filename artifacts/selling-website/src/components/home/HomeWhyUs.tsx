import { HOME_WHY_US } from '@/data/homeContent';
import { useRevealSection } from './homeMotion';

export function HomeWhyUs() {
  const reveal = useRevealSection<HTMLElement>();
  return (
    <section className={`hv3-wcu ${reveal.className}`} id="why-us" ref={reveal.ref} aria-labelledby="wcu-title">
      <header className="hv3-wcu-head hv3-reveal">
        <span className="hv3-wcu-eyebrow">{HOME_WHY_US.eyebrow}</span>
        <h2 id="wcu-title">{HOME_WHY_US.title}</h2>
      </header>
      <div className="hv3-wcu-grid">
        {HOME_WHY_US.items.map((item, i) => (
          <article key={item.title} className="hv3-wcu-card hv3-reveal" style={{ '--d': i, '--i': i } as React.CSSProperties}>
            <span className="hv3-wcu-icon" aria-hidden="true"><item.icon className="h-7 w-7" /></span>
            <h3>{item.title}</h3>
            <p>{item.desc}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
