import { HERO_IMAGE, HERO_MARK, HOME_HERO } from '@/data/homeContent';

const NAME_PARTS = [
  { text: 'enius', tone: 'navy' },
  { text: 'Pay', tone: 'green' },
  { text: 'HR', tone: 'navy' },
] as const;

function HeroLogo() {
  let n = 0;
  return (
    <div className="hv3-logo" role="img" aria-label="GeniusPayHR: Streamline, Simplify, Succeed">
      <img className="hv3-logo-mark" src={HERO_MARK} alt="" width={73} height={65} />
      <span className="hv3-logo-text" aria-hidden="true">
        <span className="hv3-logo-name">
          {NAME_PARTS.map(part => (
            <span key={part.text} className={`hv3-logo-${part.tone}`}>
              {Array.from(part.text).map(ch => {
                const i = n++;
                return <span key={i} className="hv3-ch" style={{ '--i': i } as React.CSSProperties}>{ch}</span>;
              })}
            </span>
          ))}
        </span>
        <span className="hv3-logo-tag">
          <span>Streamline</span><b>•</b><span>Simplify</span><b>•</b><span>Succeed</span>
        </span>
      </span>
    </div>
  );
}

export function HomeHero() {
  return (
    <section className="hv3-hero" aria-labelledby="home-hero-title">
      <div className="hv3-hero-grid">
        <div className="hv3-hero-copy">
          <HeroLogo />
          <h1 id="home-hero-title" className="hv3-hero-title" data-testid="text-hero-title">
            <span className="hv3-title-line">Transform Your</span>{' '}
            <span className="hv3-title-line hv3-hero-grad">HR Operations</span>{' '}
            <span className="hv3-title-line">with AI-Powered</span>{' '}
            <span className="hv3-title-line">ERP.</span>
          </h1>
          <p className="hv3-hero-lead">{HOME_HERO.subtitle}</p>
        </div>
        <div className="hv3-hero-media">
          <div className="hv3-frame">
            <img
              src={HERO_IMAGE}
              alt={HOME_HERO.imageAlt}
              width={1024}
              height={1024}
              fetchPriority="high"
              decoding="async"
              data-testid="img-hero"
            />
          </div>
          <div className="hv3-float-badge"><span className="hv3-dot" aria-hidden="true" /> {HOME_HERO.chip}</div>
        </div>
      </div>
    </section>
  );
}
