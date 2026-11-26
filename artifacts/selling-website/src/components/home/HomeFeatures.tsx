import { Link } from 'wouter';
import { ArrowRight, Layers } from 'lucide-react';
import { HOME_FEATURES, HOME_STORY, STORY_IMAGE } from '@/data/homeContent';
import { useRevealSection } from './homeMotion';

export function HomeFeatures() {
  const reveal = useRevealSection<HTMLElement>();
  return (
    <section id="features" ref={reveal.ref} className={`hv3-features ${reveal.className}`} aria-labelledby="features-title">
      <header>
        {HOME_FEATURES.eyebrow && (
          <span className="hv3-eyebrow"><Layers className="h-3.5 w-3.5" aria-hidden="true" /> {HOME_FEATURES.eyebrow}</span>
        )}
        <h2 id="features-title" className="hv3-h2">
          {HOME_FEATURES.titleBefore} <span className="hv3-gradient-text">{HOME_FEATURES.titleHighlight}</span>
        </h2>
        <p className="hv3-lead">{HOME_FEATURES.lead}</p>
      </header>

      <div className="hv3-card-grid">
        {HOME_FEATURES.cards.map((card, i) => (
          <article key={card.title} className={`hv3-feature-card hv3-b-${card.border} hv3-reveal`} style={{ '--d': i } as React.CSSProperties} data-testid={`card-feature-${i + 1}`}>
            <span className={`hv3-icon-tile hv3-t-${card.tone}`} aria-hidden="true"><card.icon className="h-[18px] w-[18px]" /></span>
            <h3>{card.title}</h3>
            <p>{card.desc}</p>
          </article>
        ))}
      </div>

      <p className="hv3-more">{HOME_FEATURES.more}</p>
      <Link href={HOME_FEATURES.cta.href} className="hv3-explore">
        {HOME_FEATURES.cta.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </section>
  );
}

export function HomeStory() {
  return (
    <section className="hv3-story" aria-labelledby="story-title">
      <div className="hv3-story-copy">
        <h2 className="hv3-story-title" id="story-title">{HOME_STORY.title}</h2>
        <p className="hv3-story-text">{HOME_STORY.text}</p>
        <Link href={HOME_STORY.cta.href} className="hv3-story-btn">{HOME_STORY.cta.label}</Link>
      </div>
      <div className="hv3-story-media">
        <img src={STORY_IMAGE} alt={HOME_STORY.imageAlt} width={1024} height={1024} loading="lazy" decoding="async" />
      </div>
    </section>
  );
}
