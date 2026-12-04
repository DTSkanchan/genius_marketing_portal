#!/usr/bin/env node
/**
 * port-v3.mjs — mechanical HTML -> TSX conversion of the Genius V3 design files.
 *
 * Reads design-reference/genius-v3/{index,modules,pricing,BookDemo}.html and writes:
 *   src/pages/v3/HomeV3.tsx, ModulesV3.tsx, PricingV3.tsx, DemoV3.tsx
 *   src/components/v3/HeaderV3.tsx, FooterV3.tsx   (from index.html)
 *   src/pages/v3/scripts/<page>.script.ts           (inline <script> blocks, verbatim)
 * Also invokes portal-generator.mjs for CustomerPortal.html / CustomerPortalDashboard.html.
 *
 * Conversion: class->className, for->htmlFor, style="" -> objects, void tags self-closed,
 * comments/<script>/<link> dropped, inline on* handlers dropped, SVG attrs camelCased,
 * boolean attrs fixed, text emitted as JS string literals (exact HTML whitespace semantics).
 *
 * The ONLY deviations from the markup are declared in the INTEGRATIONS config below
 * (routes, API-bound pricing, form handlers, content flags). Re-run after markup changes:
 *   node scripts/port-v3.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'parse5';
import { generatePortal } from './portal-generator.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(ROOT, '../../design-reference/genius-v3');
const OUT_PAGES = path.join(ROOT, 'src/pages/v3');
const OUT_SCRIPTS = path.join(OUT_PAGES, 'scripts');
const OUT_COMP = path.join(ROOT, 'src/components/v3');

/* ------------------------------------------------------------------ helpers */
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const ATTR_MAP = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly', maxlength: 'maxLength',
  minlength: 'minLength', autocomplete: 'autoComplete', autofocus: 'autoFocus', novalidate: 'noValidate',
  fetchpriority: 'fetchPriority', crossorigin: 'crossOrigin', colspan: 'colSpan', rowspan: 'rowSpan',
  enctype: 'encType', inputmode: 'inputMode', srcset: 'srcSet', datetime: 'dateTime', frameborder: 'frameBorder',
  allowfullscreen: 'allowFullScreen', 'accept-charset': 'acceptCharset', 'http-equiv': 'httpEquiv',
  'xlink:href': 'xlinkHref', 'xml:space': 'xmlSpace', spellcheck: 'spellCheck', contenteditable: 'contentEditable',
};
const BOOL = new Set(['required', 'disabled', 'hidden', 'checked', 'selected', 'novalidate', 'open', 'multiple', 'readonly', 'autofocus', 'inert', 'defer', 'async', 'loop', 'muted', 'autoplay', 'controls', 'playsinline', 'allowfullscreen']);
const NUMERIC = new Set(['rows', 'cols', 'size', 'span', 'tabIndex', 'maxLength', 'minLength', 'colSpan', 'rowSpan', 'start']);
const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const cls = (n) => ((n.attrs || []).find((a) => a.name === 'class')?.value || '').split(/\s+/).filter(Boolean);
const attr = (n, k) => (n.attrs || []).find((a) => a.name === k)?.value;
const isEl = (n) => !!n.tagName;
const textOf = (n) => (n.nodeName === '#text' ? n.value : (n.childNodes || []).map(textOf).join(''));
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const find = (n, pred) => { if (isEl(n) && pred(n)) return n; for (const c of n.childNodes || []) { const r = find(c, pred); if (r) return r; } return null; };
const findAll = (n, pred, acc = []) => { if (isEl(n) && pred(n)) acc.push(n); for (const c of n.childNodes || []) findAll(c, pred, acc); return acc; };
const hasClass = (n, c) => isEl(n) && cls(n).includes(c);
const parentHas = (n, c) => n.parentNode && hasClass(n.parentNode, c);

function styleObj(css) {
  const out = [];
  for (const decl of css.split(';')) {
    const i = decl.indexOf(':');
    if (i < 0) continue;
    const k = decl.slice(0, i).trim();
    const v = decl.slice(i + 1).trim();
    if (!k) continue;
    const key = k.startsWith('--') ? k : k.startsWith('-') ? camel(k.slice(1)).replace(/^./, (c) => c.toUpperCase()) : camel(k);
    out.push(`${JSON.stringify(key)}: ${JSON.stringify(v)}`);
  }
  return `{{ ${out.join(', ')} } as CSSProperties}`;
}

const NO_WS_TEXT = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr', 'select', 'colgroup']);

/* ----------------------------------------------------------- route mapping */
const PAGE_ROUTE = { 'index.html': '/', 'modules.html': '/modules', 'pricing.html': '/pricing', 'BookDemo.html': '/demo' };
const HASH_ROUTE = { '#contact': '/contact', '#modules': '/modules', '#pricing': '/pricing', '#performance': '/modules#performance', '#testimonials': '/#testimonials', '#compare': '/compare', '#privacy': '/privacy', '#top': '/' };
const TEXT_ROUTE = {
  'Privacy Policy': '/privacy', 'Terms of Service': '/terms', 'For HR Leaders': '/modules/hr', 'For CFOs': '/modules/cfo',
  'About Us': '/contact', 'Case Studies': '/resources', 'HR Guides': '/resources', 'View All Editions': '/resources',
  'Read More': '/resources', 'Contact Sales': '/contact',
};
const unmapped = [];

/** Returns { kind: 'anchor'|'route', href } */
function mapHref(href, a, ctx) {
  const text = norm(textOf(a));
  if (href === undefined) return null;
  if (/^(https?:|mailto:|tel:)/.test(href)) return { kind: 'anchor', href };
  if (href.startsWith('/')) return { kind: 'route', href };
  const m = href.match(/^([A-Za-z]+\.html)(#.*)?$/);
  if (m) {
    const base = PAGE_ROUTE[m[1]] ?? '/';
    if (m[2] === '#contact') return { kind: 'route', href: '/contact' };
    if (m[2]) return { kind: 'route', href: (base === '/' ? '/' : base) + m[2] };
    return { kind: 'route', href: base };
  }
  if (href.startsWith('#') && href.length > 1) {
    if (!ctx.shared && ctx.ids.has(href.slice(1))) return { kind: 'anchor', href };
    if (HASH_ROUTE[href]) return { kind: 'route', href: HASH_ROUTE[href] };
  }
  if (href === '#') {
    if (TEXT_ROUTE[text]) return { kind: 'route', href: TEXT_ROUTE[text] };
    if (attr(a, 'aria-label') === 'GeniusPayHR home') return { kind: 'route', href: '/' };
    unmapped.push(`${ctx.file}: "${text || attr(a, 'aria-label') || ''}" href="#"`);
    return { kind: 'anchor', href };
  }
  if (TEXT_ROUTE[text]) return { kind: 'route', href: TEXT_ROUTE[text] };
  return { kind: 'anchor', href };
}

/* ------------------------------------------------------------- converter */
function convertAttrs(n, ctx, extra = '') {
  const svg = n.namespaceURI === 'http://www.w3.org/2000/svg';
  const parts = [];
  for (const { name, value, prefix } of n.attrs || []) {
    const full = prefix ? `${prefix}:${name}` : name;
    if (/^on/i.test(name)) continue; // inline event handlers removed
    if (name === 'style') { parts.push(`style=${styleObj(value)}`); continue; }
    if ((n.tagName === 'input' || n.tagName === 'textarea') && name === 'value') { parts.push(`defaultValue=${JSON.stringify(value)}`); continue; }
    if (n.tagName === 'input' && name === 'checked') { parts.push('defaultChecked'); continue; }
    if (n.tagName === 'option' && name === 'selected') continue;
    let key = ATTR_MAP[full] || full;
    if (svg && !full.startsWith('data-') && !full.startsWith('aria-') && key.includes('-')) key = camel(key);
    if (BOOL.has(full)) { parts.push(ATTR_MAP[full] || full); continue; }
    if (full === 'crossorigin') { parts.push(`crossOrigin=${JSON.stringify(value || 'anonymous')}`); continue; }
    if (key === 'src' && /^assets\/img\//.test(value)) { parts.push(`src={v3img(${JSON.stringify(value.replace(/^assets\/img\//, ''))})}`); ctx.usesImg = true; continue; }
    if (NUMERIC.has(key) && /^-?\d+$/.test(value)) { parts.push(`${key}={${value}}`); continue; }
    parts.push(`${key}=${JSON.stringify(value)}`);
  }
  if (extra) parts.push(extra);
  return parts.length ? ' ' + parts.join(' ') : '';
}

function convert(n, ctx, depth = 0) {
  if (n.nodeName === '#comment') return '';
  if (n.nodeName === '#text') {
    if (n.parentNode && NO_WS_TEXT.has(n.parentNode.tagName) && !n.value.trim()) return '';
    const t = n.value.replace(/[ \t\n\r\f]+/g, ' ');
    if (!t) return '';
    const hit = ctx.integrations.text?.[norm(t)];
    if (hit) return `${t.startsWith(' ') ? '{" "}' : ''}{${hit}}${t.endsWith(' ') ? '{" "}' : ''}`;
    return `{${JSON.stringify(t)}}`;
  }
  if (!isEl(n)) return '';
  const tag = n.tagName;
  if (tag === 'script' || tag === 'link' || tag === 'style' || tag === 'meta' || tag === 'title') return '';

  for (const rule of ctx.integrations.replace || []) {
    if (rule.match(n, ctx)) {
      const idx = (rule._count = (rule._count || 0) + 1) - 1;
      return typeof rule.jsx === 'function' ? rule.jsx(n, idx, ctx) : rule.jsx;
    }
  }

  const id = attr(n, 'id');
  let extra = (id && ctx.integrations.props?.[id]) || '';
  for (const rule of ctx.integrations.propsMatch || []) if (rule.match(n)) extra = [extra, rule.props(n)].filter(Boolean).join(' ');

  let open = tag;
  let attrsStr;
  if (tag === 'a') {
    const mapped = mapHref(attr(n, 'href'), n, ctx);
    const filtered = { ...n, attrs: (n.attrs || []).filter((a) => a.name !== 'href') };
    if (mapped?.kind === 'route') {
      open = 'Link';
      ctx.usesLink = true;
      attrsStr = convertAttrs(filtered, ctx, [`href=${JSON.stringify(mapped.href)}`, extra].filter(Boolean).join(' '));
    } else {
      attrsStr = convertAttrs(filtered, ctx, [mapped ? `href=${JSON.stringify(mapped.href)}` : '', extra].filter(Boolean).join(' '));
    }
  } else {
    attrsStr = convertAttrs(n, ctx, extra);
  }

  const kids = tag === 'template' ? n.content.childNodes : n.childNodes || [];
  if (VOID.has(tag)) return `<${open}${attrsStr} />`;
  if (tag === 'textarea') {
    const v = textOf(n);
    return `<textarea${attrsStr}${v ? ` defaultValue=${JSON.stringify(v)}` : ''} />`;
  }
  const inner = kids.map((c) => convert(c, ctx, depth + 1)).join('');
  if (!inner) return `<${open}${attrsStr} />`;
  return `<${open}${attrsStr}>${inner}</${open}>`;
}

/* --------------------------------------------------------------- loading */
function load(file) {
  const html = fs.readFileSync(path.join(SRC, file), 'utf8');
  const doc = parse(html);
  const body = find(doc, (n) => n.tagName === 'body');
  const ids = new Set(findAll(body, (n) => !!attr(n, 'id')).map((n) => attr(n, 'id')));
  const scripts = findAll(body, (n) => n.tagName === 'script').map((s) => textOf(s));
  const header = find(body, (n) => n.tagName === 'header' && hasClass(n, 'site-header'));
  const footer = find(body, (n) => n.tagName === 'footer' && hasClass(n, 'ft'));
  const active = header ? norm(textOf(find(header, (n) => hasClass(n, 'nav-link') && hasClass(n, 'active')) || { nodeName: '#text', value: '' })) : '';
  return { file, body, ids, scripts, header, footer, active };
}

/* ----------------------------------------------------------- integrations */
const isStatWith = (label) => (n) => hasClass(n, 'stat-item') && norm(textOf(n)).includes(label);
const HEADER_ROUTES = {
  Modules: '/modules', Pricing: '/pricing', Performance: '/modules#performance', Testimonials: '/#testimonials',
  Compare: '/compare', Contact: '/contact',
};

const HOME = {
  text: {
    'Illustrative module metrics — final figures pending client confirmation.': 'V3_ANNOTATIONS.moduleMetrics',
    'Provisional pricing and features — final content pending client approval.': 'V3_ANNOTATIONS.provisionalPricing',
    '45+ pending client confirmation; previously a country count.': 'V3_ANNOTATIONS.industries',
  },
  props: {
    contactForm: 'onSubmit={handlers.onContactSubmit}',
    phone: 'required',
    company: 'required',
  },
  replace: [
    { match: (n) => n.tagName === 'li' && parentHas(n, 'marquee-track'), jsx: (n, i) => (i === 0 ? '{V3_CLIENT_NAMES.map((name) => (<li key={name}><span className="wordmark">{name}</span></li>))}' : '') },
    { match: (n) => n.tagName === 'article' && hasClass(n, 'slide'), jsx: (n, i) => (i === 0 ? '<V3TestimonialSlides />' : '') },
    { match: (n) => n.tagName === 'article' && hasClass(n, 'pr-card') && parentHas(n, 'pr-grid'), jsx: (n, i) => (i === 0 ? '<HomePricingCards />' : '') },
    { match: (n) => n.tagName === 'article' && hasClass(n, 'pr-card') && !hasClass(n, 'pr-pending') && parentHas(n, 'pr-drawer-body'), jsx: '<HomeCustomPricingCard />' },
    {
      match: isStatWith('Payslips'),
      jsx: '<div className="stat-item"><span className="stat-icon green"><i className="bi bi-globe2" /></span><h3 className="stat-number"><span className="counter" data-target={V3_PAYSLIPS.target} data-suffix={V3_PAYSLIPS.suffix}>{"0"}</span></h3><p className="stat-label">{V3_PAYSLIPS.label}</p>{" "}<p className="stat-sub">{V3_PAYSLIPS.sub}</p></div>',
    },
    {
      match: (n) => n.tagName === 'span' && hasClass(n, 'dx-count') && attr(n, 'data-target') === '45',
      jsx: '<span className="dx-count" data-target={V3_INDUSTRIES.target} data-suffix={V3_INDUSTRIES.suffix}>{"0"}</span>',
    },
  ],
  imports: [
    "import { HomePricingCards, HomeCustomPricingCard } from '@/components/v3/PricingCards';",
    "import { V3TestimonialSlides } from '@/components/v3/TestimonialSlides';",
    "import { V3_ANNOTATIONS, V3_CLIENT_NAMES, V3_INDUSTRIES, V3_PAYSLIPS } from '@/data/v3-content-flags';",
    "import { useHomeV3Handlers } from '@/lib/v3/home-handlers';",
  ],
  hookLines: ['const handlers = useHomeV3Handlers();'],
  ready: 'true',
};

const PRICING = {
  text: { 'Provisional pricing and features — final content pending client approval.': 'V3_ANNOTATIONS.provisionalPricing' },
  replace: [
    { match: (n) => n.tagName === 'article' && hasClass(n, 'pp-card') && !hasClass(n, 'pp-pending'), jsx: (n, i) => (i === 0 ? '<PricingPageCards packages={packages} />' : '') },
  ],
  imports: [
    "import { PricingPageCards, usePublicPackages } from '@/components/v3/PricingCards';",
    "import { V3_ANNOTATIONS } from '@/data/v3-content-flags';",
  ],
  hookLines: ['const { packages, settled } = usePublicPackages();'],
  ready: 'settled',
};

const MODULES = {
  imports: [], hookLines: [], ready: 'true',
  propsMatch: [{
    match: n => n.tagName === 'article' && hasClass(n, 'mp-card') &&
      norm(textOf(find(n, child => child.tagName === 'h3') || {})) === 'Performance',
    props: () => 'id="performance"',
  }],
};

const DEMO = {
  // The design's step script is replaced by an API-bound port (src/lib/v3/demo-runtime.ts).
  dropScripts: true,
  // Keep API runtime hooks in their own React boundary. Regenerating the page
  // must not insert their query hooks ahead of useV3Page's router/tracking hooks.
  imports: ["import { DemoRuntime } from '@/components/v3/DemoRuntime';"],
  hookLines: [],
  runtime: '<DemoRuntime rootRef={rootRef} />',
  ready: 'true',
};

const FOOTER = {
  props: { newsletterForm: 'onSubmit={onNewsletterSubmit}' },
};

/* ---------------------------------------------------------------- output */
const BANNER = (src) => `// AUTO-GENERATED by scripts/port-v3.mjs from design-reference/genius-v3/${src}.\n// Do not edit by hand: change the design file or the generator INTEGRATIONS and re-run.\n`;

function writeScript(name, scripts) {
  const body = scripts.join('\n;\n').replace(/'assets\/img\/([^']+)'/g, (_, f) => `v3img(${JSON.stringify(f)})`);
  const out = `${BANNER(name)}// Inline <script> blocks, verbatim. Globals are injected by runV3Script (src/lib/v3/sandbox.ts)\n// so listeners, timers, frames and observers are torn down on React unmount.\n/* eslint-disable */\n// @ts-nocheck\nexport default function run(window, document, setTimeout, clearTimeout, setInterval, clearInterval, requestAnimationFrame, IntersectionObserver, performance, v3img) {\n${body}\n}\n`;
  fs.writeFileSync(path.join(OUT_SCRIPTS, `${name}.script.ts`), out);
}

function genPage({ file, comp, cfg, scriptName, pageClass }) {
  const page = load(file);
  const ctx = { file, ids: page.ids, integrations: cfg, shared: false };
  const children = page.body.childNodes.map((c) => {
    if (c === page.header) return `<HeaderV3 variant=${JSON.stringify(scriptName)} active=${JSON.stringify(page.active)} />`;
    if (c === page.footer) return '<FooterV3 />';
    return convert(c, ctx);
  }).join('');
  const hasScript = !cfg.dropScripts && page.scripts.some((s) => s.trim());
  if (hasScript) writeScript(scriptName, page.scripts);
  const lines = [
    BANNER(file),
    '// @refresh reset',
    "import type { CSSProperties } from 'react';",
    "import { useRef } from 'react';",
    ctx.usesLink ? "import { Link } from 'wouter';" : '',
    "import HeaderV3 from '@/components/v3/HeaderV3';",
    "import FooterV3 from '@/components/v3/FooterV3';",
    "import { useV3Page } from '@/lib/v3/sandbox';",
    ctx.usesImg ? "import { v3img } from '@/lib/v3/assets';" : '',
    hasScript ? `import runPageScript from './scripts/${scriptName}.script';` : '',
    ...cfg.imports,
    '',
    `export default function ${comp}() {`,
    '  const rootRef = useRef<HTMLDivElement>(null);',
    ...cfg.hookLines.map((l) => '  ' + l),
    `  useV3Page(rootRef, ${hasScript ? 'runPageScript' : 'null'}, ${cfg.ready});`,
    '  return (',
    `    <div className="v3 ${pageClass}" ref={rootRef}>`,
    cfg.runtime ? `      ${cfg.runtime}` : '',
    `      ${children}`,
    '    </div>',
    '  );',
    '}',
    '',
  ].filter((l) => l !== '');
  fs.writeFileSync(path.join(OUT_PAGES, `${comp}.tsx`), lines.join('\n'));
}

function headerMarkup(file) {
  const page = load(file);
  const ctx = { file: 'index.html (header)', ids: new Set(), shared: true, integrations: {} };
  const withHref = (n, href) => convert({ ...n, attrs: n.attrs.map((a) => (a.name === 'href' ? { ...a, value: href } : a)) }, ctx);
  // Header link routing per brief.
  const jsx = convert(page.header, {
    ...ctx,
    integrations: {
      replace: [
        {
          match: (n) => n.tagName === 'a' && hasClass(n, 'nav-link'),
          jsx: (n) => {
            const t = norm(textOf(n));
            return `<Link className={active === ${JSON.stringify(t)} ? "nav-link active" : "nav-link"} href=${JSON.stringify(HEADER_ROUTES[t] || '/')}>{${JSON.stringify(t)}}</Link>`;
          },
        },
        {
          match: (n) => n.tagName === 'a' && hasClass(n, 'btn-support'),
          jsx: (n) => withHref(n, '/demo'),
        },
        {
          match: (n) => n.tagName === 'a' && hasClass(n, 'btn-signin'),
          jsx: (n) => withHref(n, '/portal/login'),
        },
        {
          match: (n) => n.tagName === 'a' && hasClass(n, 'btn-signup'),
          jsx: (n) => withHref(n, '/pricing'),
        },
        {
          match: (n) => n.tagName === 'a' && hasClass(n, 'navbar-brand'),
          jsx: (n) => withHref(n, '/'),
        },
      ],
    },
  });
  return jsx;
}

function genHeader() {
  const variants = { home: 'index.html', modules: 'modules.html', pricing: 'pricing.html', demo: 'BookDemo.html' };
  const markup = Object.entries(variants).map(([name, file]) => `    case ${JSON.stringify(name)}: return (${headerMarkup(file)});`).join('\n');
  const out = [
    BANNER('index.html (<header class="site-header">)'),
    "import { Link } from 'wouter';",
    "import { v3img } from '@/lib/v3/assets';",
    "import { useEffect, useRef } from 'react';",
    "import { useLocation } from 'wouter';",
    "import Collapse from 'bootstrap/js/dist/collapse';",
    '',
    '/** Shared design header. `active` = nav-link text marked active in each design file. */',
    'export default function HeaderV3({ active = "", variant = "home" }: { active?: string; variant?: "home" | "modules" | "pricing" | "demo" }) {',
    '  const ref = useRef<HTMLDivElement>(null);',
    '  const [location] = useLocation();',
    '  useEffect(() => { const el = ref.current?.querySelector(".navbar-collapse"); if (el) Collapse.getInstance(el)?.hide(); }, [location]);',
    '  return <div ref={ref} className="v3-header-boundary">{renderHeader(variant, active)}</div>;',
    '}',
    'function renderHeader(variant: string, active: string) {',
    '  switch (variant) {',
    markup,
    '  }',
    '  return null;',
    '}',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(OUT_COMP, 'HeaderV3.tsx'), out);
}

function genFooter() {
  const page = load('index.html');
  const ctx = { file: 'index.html (footer)', ids: new Set(), shared: true, integrations: FOOTER };
  const jsx = convert(page.footer, ctx);
  const out = [
    BANNER('index.html (<footer class="ft">)'),
    ctx.usesLink ? "import { Link } from 'wouter';" : '',
    "import { v3img } from '@/lib/v3/assets';",
    "import { useNewsletterSubmit } from '@/lib/v3/home-handlers';",
    '',
    'export default function FooterV3() {',
    '  const onNewsletterSubmit = useNewsletterSubmit();',
    `  return (${jsx});`,
    '}',
    '',
  ].filter((l, i) => !(i === 1 && l === '')).join('\n');
  fs.writeFileSync(path.join(OUT_COMP, 'FooterV3.tsx'), out);
}

fs.mkdirSync(OUT_SCRIPTS, { recursive: true });
fs.mkdirSync(OUT_COMP, { recursive: true });
genHeader();
genFooter();
genPage({ file: 'index.html', comp: 'HomeV3', cfg: HOME, scriptName: 'home', pageClass: 'v3-home' });
genPage({ file: 'modules.html', comp: 'ModulesV3', cfg: MODULES, scriptName: 'modules', pageClass: 'v3-modules' });
genPage({ file: 'pricing.html', comp: 'PricingV3', cfg: PRICING, scriptName: 'pricing', pageClass: 'v3-pricing' });
genPage({ file: 'BookDemo.html', comp: 'DemoV3', cfg: DEMO, scriptName: 'demo', pageClass: 'v3-demo' });
generatePortal();
if (unmapped.length) console.log('Links left as href="#" (no route in design):\n  ' + [...new Set(unmapped)].join('\n  '));
console.log('port-v3: generated 4 marketing pages, 2 portal documents, header variants and footer.');
