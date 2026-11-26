import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react';
import { HOME_TESTIMONIALS } from '@/data/homeContent';
import { prefersReducedMotion } from './homeMotion';

// Internal Genius team supplies approved quotations and attributions before publication.
// A pending state is preferable to publishing an invented customer endorsement.
export const APPROVED_TEAM_STORIES: ReadonlyArray<{
  team: 'Business Development' | 'Operations';
  quote: string;
  name: string;
  role: string;
}> = [];

const teams = [
  { label: 'Business Development', initials: 'BD', avatar: 'av1', pending: '[BD testimonial pending from Genius HRTech]' },
  { label: 'Operations', initials: 'OP', avatar: 'av2', pending: '[Operations testimonial pending from Genius HRTech]' },
] as const;

const INTERVAL = 6000;

export function HomeTestimonials() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const count = teams.length;

  const goTo = useCallback((i: number) => setCurrent((i + count) % count), [count]);

  useEffect(() => {
    if (paused || prefersReducedMotion()) return;
    timer.current = window.setInterval(() => setCurrent(c => (c + 1) % count), INTERVAL);
    return () => window.clearInterval(timer.current);
  }, [paused, count, current]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(current - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current + 1); }
  };

  return (
    <section className="hv3-testimonials" id="testimonials" aria-labelledby="testimonials-title">
      <div className="hv3-testimonials-inner">
        <header>
          <span className="hv3-eyebrow hv3-eyebrow-amber"><Star className="h-3.5 w-3.5" aria-hidden="true" /> {HOME_TESTIMONIALS.eyebrow}</span>
          <h2 id="testimonials-title" className="hv3-h2">
            {HOME_TESTIMONIALS.titleBefore} <span className="hv3-gradient-text">{HOME_TESTIMONIALS.titleHighlight}</span>
          </h2>
          <p className="hv3-lead">{HOME_TESTIMONIALS.lead}</p>
        </header>

        <div
          className="hv3-carousel"
          aria-roledescription="carousel"
          aria-label="Team testimonials"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          onKeyDown={onKeyDown}
        >
          <span className="hv3-quote-tile" aria-hidden="true"><Quote className="h-4 w-4" /></span>
          <div className="hv3-slides" aria-live={paused ? 'polite' : 'off'}>
            {teams.map((team, i) => {
              const story = APPROVED_TEAM_STORIES.find(item => item.team === team.label);
              const active = i === current;
              return (
                <article
                  key={team.label}
                  className={`hv3-slide${active ? ' active' : ''}`}
                  aria-roledescription="slide"
                  aria-label={`${i + 1} of ${count}: ${team.label}`}
                  aria-hidden={!active}
                  inert={!active}
                  data-testid={`testimonial-${team.initials.toLowerCase()}`}
                >
                  <div>
                    <blockquote>{story ? `“${story.quote}”` : team.pending}</blockquote>
                    <div className="hv3-author">
                      <span className={`hv3-avatar hv3-${team.avatar}`} aria-hidden="true">{team.initials}</span>
                      <div>
                        <strong>{story?.name ?? team.label}</strong>
                        <span>{story?.role ?? 'Genius HRTech'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="hv3-metrics">
                    <div><strong>Team</strong><span>{team.label}</span></div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <div className="hv3-controls">
          <button type="button" className="hv3-arrow" onClick={() => goTo(current - 1)} aria-label="Previous testimonial"><ChevronLeft className="h-4 w-4" /></button>
          <div className="hv3-dots">
            {teams.map((team, i) => (
              <button
                key={team.label}
                type="button"
                className={`hv3-tdot${i === current ? ' active' : ''}`}
                aria-label={`Go to testimonial ${i + 1}`}
                aria-current={i === current}
                onClick={() => goTo(i)}
              />
            ))}
          </div>
          <button type="button" className="hv3-arrow" onClick={() => goTo(current + 1)} aria-label="Next testimonial"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
    </section>
  );
}
