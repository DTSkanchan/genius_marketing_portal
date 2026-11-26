import { useEffect, useRef, useState, type RefObject } from 'react';

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Reports once when the element first enters the viewport (or immediately without IntersectionObserver). */
export function useInViewOnce<T extends Element>(threshold = 0.15): [RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    if (!('IntersectionObserver' in window)) { setInView(true); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) { setInView(true); io.disconnect(); }
    }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold, inView]);
  return [ref, inView];
}

/**
 * Section wrapper for V3 scroll reveals: children with `hv3-reveal` fade up once the section
 * is visible. Reduced-motion users see everything immediately (handled in CSS).
 */
export function useRevealSection<T extends Element>(threshold = 0.12) {
  const [ref, inView] = useInViewOnce<T>(threshold);
  return { ref, className: `hv3-reveal-scope${inView ? ' is-in' : ''}` };
}

type CountUpProps = {
  target: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  start: boolean;
  duration?: number;
};

/** Counts up once when `start` becomes true; renders the final value straight away under reduced motion. */
export function CountUp({ target, decimals = 0, prefix = '', suffix = '', start, duration = 1800 }: CountUpProps) {
  const final = `${prefix}${target.toFixed(decimals)}${suffix}`;
  const [value, setValue] = useState<number | null>(() => (prefersReducedMotion() ? target : null));

  useEffect(() => {
    if (!start) return;
    if (prefersReducedMotion()) { setValue(target); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = (ts: number) => {
      const p = Math.min((ts - t0) / duration, 1);
      setValue(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [start, target, duration]);

  const shown = value === null ? `${prefix}${(0).toFixed(decimals)}${suffix}` : `${prefix}${value.toFixed(decimals)}${suffix}`;
  return (
    <>
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{final}</span>
    </>
  );
}
