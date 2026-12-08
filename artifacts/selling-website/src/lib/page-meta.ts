export interface PageMeta {
  title: string;
  description: string;
  noindex?: boolean;
}

export const DEFAULT_PAGE_META: PageMeta = {
  title: 'GeniusPayHR — Transform Your HR Operations with AI-Powered ERP',
  description:
    'Unify your workforce, automate complex payroll compliance, and drive performance with a platform that adapts to your growth.',
};

export const PAGE_META_BY_ROUTE: Record<string, PageMeta> = {
  '/': DEFAULT_PAGE_META,
  '/pricing': {
    title: 'Pricing | GeniusPayHR',
    description:
      'Choose the right plan for your team. Start with the basics and add payroll, performance and enterprise support as you grow.',
  },
  '/compare': {
    title: 'Compare Plans | GeniusPayHR',
    description:
      'Compare plans feature by feature. Dive deep into the capabilities of each tier to find the perfect fit for your organizational needs.',
  },
  '/demo': {
    title: 'Book a Demo | GeniusPayHR',
    description:
      'See how top HR teams work faster. In this 30-minute tailored walkthrough, our experts will show you exactly how GeniusPayHR solves your specific challenges.',
  },
  '/trial': {
    title: 'Free Trial | GeniusPayHR',
    description:
      'Request a trial for your team. After mobile verification, our team will review your request and arrange setup.',
  },
  '/contact': {
    title: 'Contact Sales | GeniusPayHR',
    description:
      'Complex workflows? Distributed teams? Custom integrations? Our enterprise specialists are ready to architect the perfect end-to-end solution for your organization.',
  },
  '/resources': {
    title: 'Resources | GeniusPayHR',
    description:
      'Expert resources to elevate your HR strategy. Data-backed reports, practical templates, and deep-dive guides for modern Indian enterprises.',
  },
  '/newsletter/unsubscribe': {
    title: 'Unsubscribe | GeniusPayHR',
    description: 'Manage your GeniusPayHR newsletter subscription preferences.',
    noindex: true,
  },
};

export function getPageMeta(pathname: string): PageMeta | null {
  const clean = pathname.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  if (clean.startsWith('/portal')) return null;
  return PAGE_META_BY_ROUTE[clean] ?? DEFAULT_PAGE_META;
}

function setMetaContent(selector: string, content: string) {
  const el = document.querySelector<HTMLMetaElement>(selector);
  if (el) el.setAttribute('content', content);
}

export function applyPageMeta(pathname: string) {
  const meta = getPageMeta(pathname);
  if (!meta) return;
  document.title = meta.title;
  setMetaContent('meta[name="description"]', meta.description);
  setMetaContent('meta[property="og:title"]', meta.title);
  setMetaContent('meta[property="og:description"]', meta.description);
  setMetaContent('meta[name="twitter:title"]', meta.title);
  setMetaContent('meta[name="twitter:description"]', meta.description);
  const existingRobots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (meta.noindex) {
    if (existingRobots) {
      existingRobots.setAttribute('content', 'noindex, nofollow');
    } else {
      const robots = document.createElement('meta');
      robots.setAttribute('name', 'robots');
      robots.setAttribute('content', 'noindex, nofollow');
      document.head.appendChild(robots);
    }
  } else if (existingRobots) {
    existingRobots.remove();
  }
}
