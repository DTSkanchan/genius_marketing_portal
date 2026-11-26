import { V3_TESTIMONIALS } from '@/data/v3-content-flags';

/** Markup of index.html `.slides > article.slide`, one per V3_TESTIMONIALS entry. */
export function V3TestimonialSlides() {
  const total = V3_TESTIMONIALS.length;
  return (
    <>
      {V3_TESTIMONIALS.map((t, i) => (
        <article key={t.name} className={i === 0 ? 'slide active' : 'slide'} aria-label={`Testimonial ${i + 1} of ${total}`}>
          <div>
            <div className="stars" aria-label="5 out of 5 stars">
              <i className="bi bi-star-fill" /><i className="bi bi-star-fill" /><i className="bi bi-star-fill" /><i className="bi bi-star-fill" /><i className="bi bi-star-fill" />
            </div>
            {' '}
            <blockquote>{' '}{t.quote}{' '}</blockquote>
            {' '}
            <div className="author">
              <span className={`avatar ${t.avatarClass}`} />
              {' '}
              <div><strong>{t.name}</strong><span>{t.role}</span></div>
            </div>
          </div>
          {' '}
          <div className="metrics">
            {t.metrics.map(([v, l]) => (
              <div key={l}><strong>{v}</strong><span>{l}</span></div>
            ))}
          </div>
        </article>
      ))}
    </>
  );
}
