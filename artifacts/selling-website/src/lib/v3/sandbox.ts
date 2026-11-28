import { useEffect, type RefObject } from 'react';
import { useTracking } from '@/lib/tracking';
import { v3img } from './assets';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type V3Script = (...globals: any[]) => void;

/**
 * Runs a verbatim design <script> against the page root with tracked globals so React
 * navigation can tear down everything it registered (listeners on window/document,
 * timers, animation frames, IntersectionObservers). `document.body` resolves to the
 * page's `.v3` root, matching the build-time `body -> .v3` selector scoping.
 */
export function runV3Script(run: V3Script, root: HTMLElement): () => void {
  let alive = true;
  const off: Array<() => void> = [];
  const timeouts = new Set<number>();
  const intervals = new Set<number>();
  const frames = new Set<number>();
  const idleCallbacks = new Set<number>();
  const observers = new Set<IntersectionObserver>();

  const _setTimeout = (fn: (...a: any[]) => void, ms?: number, ...args: any[]) => {
    const id = window.setTimeout(() => { timeouts.delete(id); if (alive) fn(...args); }, ms);
    timeouts.add(id);
    return id;
  };
  const _clearTimeout = (id: number) => { timeouts.delete(id); window.clearTimeout(id); };
  const _setInterval = (fn: (...a: any[]) => void, ms?: number, ...args: any[]) => {
    const id = window.setInterval(() => { if (alive) fn(...args); }, ms);
    intervals.add(id);
    return id;
  };
  const _clearInterval = (id: number) => { intervals.delete(id); window.clearInterval(id); };
  const _raf = (fn: FrameRequestCallback) => {
    const id = window.requestAnimationFrame((t) => { frames.delete(id); if (alive) fn(t); });
    frames.add(id);
    return id;
  };
  const _idle = (fn: IdleRequestCallback, options?: IdleRequestOptions) => {
    const id = window.requestIdleCallback(deadline => {
      idleCallbacks.delete(id);
      if (alive) fn(deadline);
    }, options);
    idleCallbacks.add(id);
    return id;
  };
  class TrackedIO extends IntersectionObserver {
    constructor(cb: IntersectionObserverCallback, opts?: IntersectionObserverInit) {
      super((entries, obs) => { if (alive) cb(entries, obs); }, opts);
      observers.add(this);
    }
  }
  const listen = (target: EventTarget) => (type: string, fn: EventListenerOrEventListenerObject, opts?: any) => {
    if (target === window && type === 'load' && document.readyState === 'complete') {
      _setTimeout(() => (typeof fn === 'function' ? fn(new Event('load')) : fn.handleEvent(new Event('load'))), 0);
      return;
    }
    target.addEventListener(type, fn, opts);
    off.push(() => target.removeEventListener(type, fn, opts));
  };

  const winOverrides: Record<PropertyKey, unknown> = {
    addEventListener: listen(window),
    setTimeout: _setTimeout, clearTimeout: _clearTimeout,
    setInterval: _setInterval, clearInterval: _clearInterval,
    requestAnimationFrame: _raf,
    IntersectionObserver: TrackedIO,
    requestIdleCallback: typeof window.requestIdleCallback === 'function' ? _idle : undefined,
  };
  const win = new Proxy(window, {
    get(t, p) {
      if (p in winOverrides) return winOverrides[p];
      const v = Reflect.get(t, p);
      return typeof v === 'function' && !/^[A-Z]/.test(String(p)) ? v.bind(t) : v;
    },
    has(t, p) { return p in t; },
  });
  const docOverrides: Record<PropertyKey, unknown> = {
    body: root,
    addEventListener: listen(document),
    getElementById: (id: string) => root.querySelector('#' + CSS.escape(id)),
    querySelector: (s: string) => root.querySelector(s),
    querySelectorAll: (s: string) => root.querySelectorAll(s),
  };
  const doc = new Proxy(document, {
    get(t, p) {
      if (p in docOverrides) return docOverrides[p];
      const v = Reflect.get(t, p);
      return typeof v === 'function' ? v.bind(t) : v;
    },
  });

  run(win, doc, _setTimeout, _clearTimeout, _setInterval, _clearInterval, _raf, TrackedIO, performance, v3img);

  return () => {
    alive = false;
    off.forEach((f) => f());
    timeouts.forEach((id) => window.clearTimeout(id));
    intervals.forEach((id) => window.clearInterval(id));
    frames.forEach((id) => window.cancelAnimationFrame(id));
    idleCallbacks.forEach((id) => window.cancelIdleCallback(id));
    observers.forEach((o) => o.disconnect());
  };
}

/**
 * Page lifecycle for generated V3 pages: page-view tracking, the verbatim design script
 * (deferred one task so StrictMode's mount/unmount/mount never runs it twice on the same
 * DOM), and in-page hash scrolling after client-side navigation.
 */
export function useV3Page(rootRef: RefObject<HTMLElement | null>, script: V3Script | null, ready: boolean) {
  useTracking();

  useEffect(() => {
    const root = rootRef.current;
    if (!root?.classList.contains('v3-home')) return;
    // A native body's background paints the document canvas, including the
    // reference's mobile overflow strip. A scoped div cannot do that. Mirror
    // only its resolved background while Home is mounted; restore all previous
    // inline background declarations on navigation, without touching other CSS.
    const style = document.body.style;
    const saved = Array.from(style)
      .filter(name => name === 'background' || name.startsWith('background-'))
      .map(name => [name, style.getPropertyValue(name), style.getPropertyPriority(name)] as const);
    const rootBackground = root.style.getPropertyValue('background');
    const rootPriority = root.style.getPropertyPriority('background');
    style.background = getComputedStyle(root).background;
    // Paint once on the canvas, just as a native body does. Painting the
    // wrapper too gives a gradient a different width in an overflowing page.
    root.style.background = 'transparent';
    return () => {
      if (rootBackground) root.style.setProperty('background', rootBackground, rootPriority);
      else root.style.removeProperty('background');
      Array.from(style)
        .filter(name => name === 'background' || name.startsWith('background-'))
        .forEach(name => style.removeProperty(name));
      saved.forEach(([name, value, priority]) => style.setProperty(name, value, priority));
    };
  }, [rootRef]);

  useEffect(() => {
    const root = rootRef.current;
    if (!script || !ready || !root) return;
    let cleanup: (() => void) | null = null;
    const id = window.setTimeout(() => {
      cleanup = runV3Script(script, root);
      if (root.classList.contains('v3-modules')) {
        const persona = window.location.pathname.split('/').filter(Boolean).at(-1);
        if (persona === 'hr' || persona === 'cfo') {
          root.querySelector<HTMLButtonElement>(`.mp-chip[data-filter="${persona}"]`)?.click();
        }
      }
    }, 0);
    return () => { window.clearTimeout(id); cleanup?.(); };
  }, [rootRef, script, ready]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    // A same-page wouter navigation uses pushState, which doesn't perform the
    // browser's native anchor scroll. Preserve the source anchors' behaviour.
    const onAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      const url = new URL(anchor.href);
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || !url.hash) return;
      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;
      event.preventDefault();
      event.stopPropagation();
      if (window.location.hash !== url.hash) window.history.pushState(window.history.state, '', url);
      target.scrollIntoView({ behavior: 'smooth' });
    };
    root.addEventListener('click', onAnchorClick);
    return () => root.removeEventListener('click', onAnchorClick);
  }, [rootRef]);

  useEffect(() => {
    if (!ready) return;
    const hash = window.location.hash.slice(1);
    if (hash) {
      const t = window.setTimeout(() => document.getElementById(hash)?.scrollIntoView(), 60);
      return () => window.clearTimeout(t);
    }
    window.scrollTo(0, 0);
    return undefined;
  }, [ready]);
}
