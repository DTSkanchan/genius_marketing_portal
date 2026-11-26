import { Link } from 'wouter';
import { ArrowRight, Mail } from 'lucide-react';
import { HOME_RESOURCES } from '@/data/homeContent';

export function HomeResources() {
  return (
    <section className="hv3-news" id="resources" aria-labelledby="resources-title">
      <div className="hv3-news-inner">
        <header className="hv3-section-head">
          <span className="hv3-eyebrow hv3-eyebrow-white"><Mail className="h-3.5 w-3.5" aria-hidden="true" /> {HOME_RESOURCES.eyebrow}</span>
          <h2 id="resources-title" className="hv3-h2">
            {HOME_RESOURCES.titleBefore} <span className="hv3-gradient-text">{HOME_RESOURCES.titleHighlight}</span>
          </h2>
        </header>

        <div className="hv3-archive-bar">
          <Link href={HOME_RESOURCES.viewAll.href} className="hv3-view-all" data-testid="link-view-all-editions">
            {HOME_RESOURCES.viewAll.label} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="hv3-edition-grid">
          {HOME_RESOURCES.items.map(item => (
            <article key={item.title} className="hv3-edition">
              <div className={`hv3-edition-top hv3-g-${item.grad}`}>
                <div className="hv3-top-row">
                  <item.icon className="h-6 w-6" aria-hidden="true" />
                  <span className="hv3-tag">{item.tag}</span>
                </div>
              </div>
              <div className="hv3-edition-body">
                <h3>{item.kind}</h3>
                <p>{item.title}</p>
                <div className="hv3-edition-foot">
                  <Link href="/resources" className="hv3-read-more" aria-label={`Read more: ${item.title}`}>
                    Read More <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
