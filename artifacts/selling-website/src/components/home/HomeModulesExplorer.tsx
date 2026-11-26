import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { CheckCircle2, ChevronRight } from 'lucide-react';
import { EXPLORE_MODULES, EXPLORE_TITLE, type ExplorerModule } from '@/data/homeContent';
import { prefersReducedMotion } from './homeMotion';

const warmed = new Set<string>();
function warm(src?: string) {
  if (!src || warmed.has(src)) return;
  warmed.add(src);
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
}

const BAR_HEIGHTS = [38, 62, 46, 78, 55, 70, 88, 64];

function ModulePreview({ mod }: { mod: ExplorerModule }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 8}deg`);
    el.style.setProperty('--rx', `${-((e.clientY - r.top) / r.height - 0.5) * 8}deg`);
  };
  const onLeave = () => {
    ref.current?.style.setProperty('--rx', '0deg');
    ref.current?.style.setProperty('--ry', '0deg');
  };

  if (mod.image) {
    return (
      <div ref={ref} className="hv3-preview hv3-preview-img" onMouseMove={onMove} onMouseLeave={onLeave}>
        <span className="hv3-pv-live"><i aria-hidden="true" />Product preview</span>
        <img src={mod.image.src} alt={mod.image.alt} width={mod.image.width} height={mod.image.height} loading="lazy" decoding="async" />
      </div>
    );
  }
  return (
    <div className="hv3-preview hv3-preview-motif" aria-hidden="true">
      <div className="hv3-preview-center">
        <span className="hv3-m-icon"><mod.icon className="h-5 w-5" /></span>
      </div>
      <div className="hv3-bars">
        {BAR_HEIGHTS.map((h, i) => <span key={i} style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }} />)}
      </div>
    </div>
  );
}

export function HomeModulesExplorer() {
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const mod = EXPLORE_MODULES[active];

  const select = (i: number, focus = false) => {
    const next = (i + EXPLORE_MODULES.length) % EXPLORE_MODULES.length;
    setActive(next);
    warm(EXPLORE_MODULES[next].image?.src);
    if (focus) tabRefs.current[next]?.focus();
  };

  /* Existing deep links (e.g. footer /#module-attendance, /#module-leave) select the matching module. */
  useEffect(() => {
    const syncFromHash = () => {
      const match = window.location.hash.match(/^#module-(.+)$/);
      if (!match) return;
      const i = EXPLORE_MODULES.findIndex(m => m.id === decodeURIComponent(match[1]));
      if (i < 0) return;
      setActive(i);
      warm(EXPLORE_MODULES[i].image?.src);
      window.setTimeout(() => tabRefs.current[i]?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' }), 200);
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = { ArrowDown: active + 1, ArrowRight: active + 1, ArrowUp: active - 1, ArrowLeft: active - 1, Home: 0, End: EXPLORE_MODULES.length - 1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    select(keys[e.key], true);
  };

  return (
    <section className="hv3-modules" id="modules" aria-labelledby="modules-title">
      <div className="hv3-modules-inner">
        <header className="hv3-section-head">
          <h2 id="modules-title" className="hv3-h2">
            {EXPLORE_TITLE.before} <span className="hv3-gradient-text">{EXPLORE_TITLE.highlight}</span>
          </h2>
        </header>

        <div className="hv3-explorer">
          <div className="hv3-module-list" role="tablist" aria-label="HRMS modules" aria-orientation="vertical" onKeyDown={onKeyDown}>
            {EXPLORE_MODULES.map((m, i) => (
              <button
                key={m.id}
                ref={el => { tabRefs.current[i] = el; }}
                type="button"
                role="tab"
                id={`module-${m.id}`}
                aria-selected={i === active}
                aria-controls="module-panel"
                tabIndex={i === active ? 0 : -1}
                className={`hv3-module-btn${i === active ? ' active' : ''}`}
                style={{ '--accent': m.color, '--grad': m.grad } as React.CSSProperties}
                onClick={() => select(i)}
                onMouseEnter={() => warm(m.image?.src)}
                onFocus={() => warm(m.image?.src)}
                data-testid={`tab-module-${m.id}`}
              >
                <span className="hv3-m-icon" aria-hidden="true"><m.icon className="h-4 w-4" /></span>
                <span className="hv3-m-text"><strong>{m.title}</strong><span>{m.short}</span></span>
                <ChevronRight className="hv3-m-chevron h-4 w-4" aria-hidden="true" />
              </button>
            ))}
          </div>

          <div
            key={mod.id}
            id="module-panel"
            role="tabpanel"
            aria-labelledby={`module-${mod.id}`}
            tabIndex={0}
            className="hv3-detail"
            style={{ '--accent': mod.color, '--grad': mod.grad } as React.CSSProperties}
            data-testid="panel-module"
          >
            <div className="hv3-detail-head">
              <span className="hv3-m-icon" aria-hidden="true"><mod.icon className="h-6 w-6" /></span>
              <div><h3>{mod.title}</h3><p>{mod.sub}</p></div>
            </div>
            <p className="hv3-kf-label">KEY FEATURES</p>
            <ul className="hv3-features-grid">
              {mod.features.map(f => (
                <li key={f} className="hv3-feature-chip"><CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />{f}</li>
              ))}
            </ul>
            <ModulePreview mod={mod} />
          </div>
        </div>
      </div>
    </section>
  );
}
