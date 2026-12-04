#!/usr/bin/env node
/**
 * portal-generator.mjs — mechanical HTML -> TSX conversion of the customer portal designs.
 *
 *   design-reference/genius-v3/CustomerPortal.html          -> src/pages/v3/PortalLoginV3.tsx
 *   design-reference/genius-v3/CustomerPortalDashboard.html -> src/pages/v3/PortalDashboardV3.tsx
 *   assets/css/{customerportal,CustomerPortalDashboard}.css -> src/styles/v3/original/ (byte copy)
 *
 * Same conversion semantics as scripts/port-v3.mjs. The ONLY deviations from the markup are the
 * declared LOGIN / DASHBOARD integration rules (data bindings `f.*` / `b.*` from
 * src/lib/v3/portal-bindings.tsx, routes, removal of prototype notices).
 * Standalone: `node scripts/portal-generator.mjs`, or import { generatePortal } from another generator.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'parse5';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(ROOT, '../../design-reference/genius-v3');
const OUT_PAGES = path.join(ROOT, 'src/pages/v3');
const OUT_CSS = path.join(ROOT, 'src/styles/v3/original');

/* ------------------------------------------------------------------ helpers */
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const ATTR_MAP = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly', maxlength: 'maxLength',
  minlength: 'minLength', autocomplete: 'autoComplete', autofocus: 'autoFocus', novalidate: 'noValidate',
  crossorigin: 'crossOrigin', colspan: 'colSpan', rowspan: 'rowSpan', inputmode: 'inputMode', srcset: 'srcSet',
  'xlink:href': 'xlinkHref', spellcheck: 'spellCheck',
};
const BOOL = new Set(['required', 'disabled', 'hidden', 'checked', 'selected', 'novalidate', 'open', 'multiple', 'readonly', 'autofocus']);
const NUMERIC = new Set(['rows', 'cols', 'size', 'tabIndex', 'maxLength', 'minLength', 'colSpan', 'rowSpan']);
const NO_WS_TEXT = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr', 'select', 'colgroup']);
export const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
export const cls = (n) => ((n.attrs || []).find((a) => a.name === 'class')?.value || '').split(/\s+/).filter(Boolean);
export const attr = (n, k) => (n.attrs || []).find((a) => a.name === k)?.value;
export const isEl = (n) => !!n.tagName;
export const textOf = (n) => (n.nodeName === '#text' ? n.value : (n.childNodes || []).map(textOf).join(''));
export const norm = (s) => s.replace(/\s+/g, ' ').trim();
export const hasClass = (n, c) => isEl(n) && cls(n).includes(c);
export const find = (n, pred) => { if (isEl(n) && pred(n)) return n; for (const c of n.childNodes || []) { const r = find(c, pred); if (r) return r; } return null; };
export const findAll = (n, pred, acc = []) => { if (isEl(n) && pred(n)) acc.push(n); for (const c of n.childNodes || []) findAll(c, pred, acc); return acc; };
const elKids = (n) => (n.childNodes || []).filter(isEl);
const prevEl = (n) => { const s = elKids(n.parentNode); return s[s.indexOf(n) - 1]; };
const ancestor = (n, pred) => { for (let p = n.parentNode; p; p = p.parentNode) if (isEl(p) && pred(p)) return p; return null; };

export function styleObj(css) {
  const out = [];
  for (const decl of css.split(';')) {
    const i = decl.indexOf(':');
    if (i < 0) continue;
    const k = decl.slice(0, i).trim();
    if (!k) continue;
    out.push(`${JSON.stringify(k.startsWith('--') ? k : camel(k))}: ${JSON.stringify(decl.slice(i + 1).trim())}`);
  }
  return `{{ ${out.join(', ')} } as CSSProperties}`;
}

export function convertAttrs(n, ctx, extra = '') {
  const svg = n.namespaceURI === 'http://www.w3.org/2000/svg';
  const parts = [];
  for (const { name, value, prefix } of n.attrs || []) {
    const full = prefix ? `${prefix}:${name}` : name;
    if (/^on/i.test(name)) continue;
    if (name === 'style') { parts.push(`style=${styleObj(value)}`); ctx.usesStyle = true; continue; }
    if ((n.tagName === 'input' || n.tagName === 'textarea') && name === 'value') { parts.push(`defaultValue=${JSON.stringify(value)}`); continue; }
    let key = ATTR_MAP[full] || full;
    if (svg && !full.startsWith('data-') && !full.startsWith('aria-') && key.includes('-')) key = camel(key);
    if (BOOL.has(full)) { parts.push(key); continue; }
    if (key === 'src' && /^assets\/img\//.test(value)) { parts.push(`src={v3img(${JSON.stringify(value.replace(/^assets\/img\//, ''))})}`); ctx.usesImg = true; continue; }
    if (NUMERIC.has(key) && /^-?\d+$/.test(value)) { parts.push(`${key}={${value}}`); continue; }
    parts.push(`${key}=${JSON.stringify(value)}`);
  }
  if (extra) parts.push(extra);
  return parts.length ? ' ' + parts.join(' ') : '';
}

/** Converts one node; `ctx.rules` ({match, jsx}) are the declared integrations. */
export function convert(n, ctx) {
  if (n.nodeName === '#comment') return '';
  if (n.nodeName === '#text') {
    if (n.parentNode && NO_WS_TEXT.has(n.parentNode.tagName) && !n.value.trim()) return '';
    let t = n.value.replace(/[ \t\n\r\f]+/g, ' ');
    for (const [from, to] of ctx.strip || []) t = t.replace(from, to);
    if (!t) return '';
    const hit = ctx.text?.[norm(t)];
    if (hit) return `${t.startsWith(' ') ? '{" "}' : ''}{${hit}}${t.endsWith(' ') ? '{" "}' : ''}`;
    return `{${JSON.stringify(t)}}`;
  }
  if (!isEl(n)) return '';
  if (['script', 'link', 'style', 'meta', 'title'].includes(n.tagName)) return '';
  for (const r of ctx.rules || []) if (r.match(n, ctx)) return r.jsx(n, ctx);
  return el(n, ctx);
}
export const kids = (n, ctx) => (n.childNodes || []).map((c) => convert(c, ctx)).join('');
/** Element with optional dropped attrs, extra props, replacement tag/children. */
export function el(n, ctx, o = {}) {
  const tag = o.tag || n.tagName;
  const a = convertAttrs({ ...n, attrs: (n.attrs || []).filter((x) => !(o.drop || []).includes(x.name)) }, ctx, o.props || '');
  if (VOID.has(n.tagName)) return `<${tag}${a} />`;
  const inner = o.children ?? kids(n, ctx);
  return inner ? `<${tag}${a}>${inner}</${tag}>` : `<${tag}${a} />`;
}

function load(file) {
  const doc = parse(fs.readFileSync(path.join(SRC, file), 'utf8'));
  return find(doc, (n) => n.tagName === 'body');
}
const BANNER = (src) => `// AUTO-GENERATED by scripts/portal-generator.mjs from design-reference/genius-v3/${src}.\n// Do not edit by hand: change the design file or the generator integrations and re-run.\n`;

/* ------------------------------------------------------------------ login */
const LOGIN = {
  strip: [],
  text: { 'Sign in': 'f.signInLabel.trim()' },
  rules: [
    // Prototype notice (+ reset demo data) is not rendered.
    { match: (n) => hasClass(n, 'notice'), jsx: () => '' },
    {
      match: (n) => n.tagName === 'form' && attr(n, 'id') === 'login-form',
      jsx: (n, ctx) => el(n, ctx, {
        props: 'onSubmit={f.submit}',
        children: kids(n, ctx) + '{f.error && (<p className="sub" role="alert" style={{ color: "#B42318", fontWeight: 600 }} data-testid="text-login-error">{f.error}</p>)}',
      }),
    },
    { match: (n) => n.tagName === 'input' && attr(n, 'id') === 'email', jsx: (n, ctx) => el(n, ctx, { props: 'value={f.email} onChange={f.onEmail} required data-testid="input-email"' }) },
    { match: (n) => n.tagName === 'input' && attr(n, 'id') === 'password', jsx: (n, ctx) => el(n, ctx, { props: 'value={f.password} onChange={f.onPassword} required data-testid="input-password"' }) },
    { match: (n) => n.tagName === 'button' && hasClass(n, 'signin'), jsx: (n, ctx) => el(n, ctx, { props: 'disabled={f.pending} data-testid="button-login"' }) },
  ],
};

function genLogin() {
  const body = load('CustomerPortal.html');
  const header = find(body, (n) => n.tagName === 'header' && hasClass(n, 'site-header'));
  const active = norm(textOf(find(header, (n) => hasClass(n, 'nav-link') && hasClass(n, 'active')) || { nodeName: '#text', value: '' }));
  const links = findAll(header, (n) => hasClass(n, 'nav-link')).map((n) => norm(textOf(n)));
  // The login design's nav list equals modules.html's (Modules, Pricing, Performance, Compare, Contact).
  const variant = links.join('|') === 'Modules|Pricing|Performance|Compare|Contact' ? 'modules' : 'home';
  const ctx = { ...LOGIN };
  const children = body.childNodes.map((c) => (c === header ? `<HeaderV3 variant=${JSON.stringify(variant)} active=${JSON.stringify(active)} />` : convert(c, ctx))).join('');
  const out = [
    BANNER('CustomerPortal.html'),
    ctx.usesStyle ? "import type { CSSProperties } from 'react';" : '',
    "import { useRef } from 'react';",
    "import HeaderV3 from '@/components/v3/HeaderV3';",
    "import { useV3Page } from '@/lib/v3/sandbox';",
    ctx.usesImg ? "import { v3img } from '@/lib/v3/assets';" : '',
    "import { usePortalLoginV3 } from '@/lib/v3/portal-bindings';",
    '',
    '/** Login: shared V3 header only, no footer (matches CustomerPortal.html). */',
    'export default function PortalLoginV3() {',
    '  const rootRef = useRef<HTMLDivElement>(null);',
    '  const f = usePortalLoginV3();',
    '  useV3Page(rootRef, null, true);',
    '  return (',
    `    <div className="v3 v3-portal-login" ref={rootRef}>${children}</div>`,
    '  );',
    '}',
    '',
  ].filter((l, i) => l !== '' || i > 6).join('\n');
  fs.writeFileSync(path.join(OUT_PAGES, 'PortalLoginV3.tsx'), out);
}

/* -------------------------------------------------------------- dashboard */
const VAL_BIND = {
  'Admin name': 'b.userName', 'Company name': 'b.companyName', 'Payment done date': 'b.paymentDate',
  'Subscription starts': 'b.startDate', 'Subscription ends': 'b.endDate', Employees: 'b.employees',
};
const tabOf = (n) => attr(n, 'data-tab');
const sectionLabel = (n) => n.tagName === 'section' && attr(n, 'aria-label');

function dashboardRules(chipIcons) {
  return [
    { match: (n) => hasClass(n, 'notice'), jsx: () => '' },
    {
      match: (n) => n.tagName === 'a' && tabOf(n),
      jsx: (n, ctx) => {
        const t = tabOf(n);
        const cur = `aria-current={b.tab === ${JSON.stringify(t)} ? "page" : undefined} data-testid="link-nav-${t}"`;
        if (t === 'logout') return el(n, ctx, { drop: ['aria-current'], props: `${cur} onClick={b.openLogout}` });
        ctx.usesLink = true;
        const link = el(n, ctx, { tag: 'Link', drop: ['href', 'aria-current'], props: `href="/portal/${t}" ${cur} onClick={b.closeLogout}` });
        return t === 'users' ? `{b.isAdmin && (${link})}` : link;
      },
    },
    { match: (n) => hasClass(n, 'wrap'), jsx: (n, ctx) => el(n, ctx, { children: `{b.gate ?? (<>${kids(n, ctx)}</>)}` }) },
    {
      match: (n) => hasClass(n, 'view'),
      jsx: (n, ctx) => { const v = attr(n, 'id').replace('view-', ''); ctx.titles[v] = attr(n, 'data-title').replace('&amp;', '&'); ctx.view = v;
        const out = `{b.shown === ${JSON.stringify(v)} && (${el(n, ctx, { drop: ['hidden'] })})}`;
        return v === 'invoices' ? out + invoicePanel(ctx) : out; },
    },
    { match: (n) => hasClass(n, 'crumbs'), jsx: (n, ctx) => el(n, ctx, { children: '{b.crumbs}' }) },
    { match: (n) => n.tagName === 'p' && hasClass(n, 'company'), jsx: (n, ctx) => el(n, ctx, { children: '{b.companyName}' }) },
    { match: (n) => ['Subscription summary', 'Current plan'].includes(sectionLabel(n)), jsx: (n, ctx) => `{b.subGate ?? (${el(n, ctx)})}` },
    { match: (n) => hasClass(n, 'grid') || sectionLabel(n) === 'Modules', jsx: (n, ctx) => `{b.subGate ? null : (${el(n, ctx)})}` },
    { match: (n) => hasClass(n, 'plan-name'), jsx: (n, ctx) => el(n, ctx, { children: '{b.packageName}', props: 'data-testid="text-package-name"' }) },
    { match: (n) => hasClass(n, 'billing'), jsx: (n, ctx) => el(n, ctx, { children: '{b.billingLabel}', props: 'data-testid="text-billing-cycle"' }) },
    { match: (n) => hasClass(n, 'badge-active'), jsx: (n, ctx) => el(n, ctx, { children: convert(elKids(n)[0], ctx) + '{b.subStatus}', props: 'data-testid="status-subscription"' }) },
    {
      match: (n) => hasClass(n, 'chips'),
      jsx: (n, ctx) => {
        const chip = elKids(n)[0];
        const row = el(chip, ctx, { props: 'key={m}', children: `${el(elKids(chip)[0], ctx, { children: '{CHIP_ICONS[m] ?? null}' })}{m}` });
        return el(n, ctx, { props: 'data-testid="list-modules"', children: `{b.modulesGate ?? b.modules.map((m) => (${row}))}` });
      },
    },
    { match: (n) => n.tagName === 'p' && n.parentNode && ancestor(n, (p) => hasClass(p, 'total')), jsx: (n, ctx) => el(n, ctx, { children: ctx.view === 'subscription' ? '{b.renewLine}' : '{b.totalLine}' }) },
    { match: (n) => hasClass(n, 'amount'), jsx: (n, ctx) => el(n, ctx, { children: '{b.totalAmount}' }) },
    { match: (n) => sectionLabel(n) === 'Account' && ctx_view(n) === 'dashboard', jsx: (n, ctx) => el(n, ctx, {
      children: kids(n, ctx) + '<div><div className="eyebrow">Industry</div><div className="val" data-testid="text-company-industry">{b.companyIndustry}</div></div><div><div className="eyebrow">Location</div><div className="val sm" data-testid="text-company-location">{b.companyLocation}</div></div><div><div className="eyebrow">Employees</div><div className="val" data-testid="text-company-employees">{b.employees}</div></div>',
    }) },
    { match: (n) => hasClass(n, 'eyebrow') && norm(textOf(n)) === 'Admin name', jsx: (n, ctx) => el(n, ctx, { children: '{b.nameLabel}' }) },
    { match: (n) => hasClass(n, 'val') && hasClass(n, 'ok'), jsx: (n, ctx) => `{b.outstandingCount === 0 ? (${el(n, ctx, { props: 'data-testid="text-outstanding"' })}) : b.outstandingOther}` },
    {
      match: (n) => hasClass(n, 'val') && prevEl(n) && VAL_BIND[norm(textOf(prevEl(n)))],
      jsx: (n, ctx) => el(n, ctx, { children: `{${VAL_BIND[norm(textOf(prevEl(n)))]}}` }),
    },
    { match: (n) => hasClass(n, 'badge-muted'), jsx: (n, ctx) => el(n, ctx, { children: '{b.hrmsStatus}', props: 'data-testid="status-hrms-setup"' }) },
    { match: (n) => n.tagName === 'p' && n.parentNode && hasClass(n.parentNode, 'hrms'), jsx: (n, ctx) => `{b.hrmsReady ? b.hrmsLink : (${el(n, ctx)})}` },
    { match: (n) => n.tagName === 'thead' && ctx_view(n) === 'invoices', jsx: (n, ctx) => {
      const tr = elKids(n)[0], th = elKids(tr)[0];
      return el(n, ctx, { children: el(tr, ctx, { children: ['Number', 'Date (IST)', 'Gross', 'Discount', 'GST', 'Total', 'Status', 'Receipt'].map(label => el(th, ctx, { children: `{${JSON.stringify(label)}}` })).join('') }) });
    } },
    {
      match: (n) => n.tagName === 'tbody' && ctx_view(n) === 'invoices',
      jsx: (n, ctx) => {
        const tr = elKids(n)[0]; const td = elKids(tr);
        const pill = find(td[4], (x) => hasClass(x, 'pill'));
        const cells = [
          el(td[0], ctx, { children: '{i.invoiceNumber}' }),
          el(td[1], ctx, { children: '{b.fmtDate(i.issuedAt)}' }),
          el(td[2], ctx, { children: '{b.fmtINR(i.gross)}' }),
          el(td[2], ctx, { children: '{b.fmtINR(i.discount)}' }),
          el(td[2], ctx, { children: '{b.fmtINR(i.gst)}' }),
          el(td[3], ctx, { children: el(elKids(td[3])[0], ctx, { children: '{b.fmtINR(i.total)}' }) }),
          el(td[4], ctx, { children: el(pill, ctx, { drop: ['class'], props: 'className={i.status === "Paid" ? "pill paid" : "pill"}', children: '{i.status}' }) }),
        ].join('');
        const receipt = el(td[2], ctx, { children: '<button className="btn ghost" type="button" onClick={() => b.openInvoice(i)}>View receipt</button>' });
        const row = el(tr, ctx, { props: 'key={i.invoiceId} data-testid={"row-invoice-" + i.invoiceId}', children: cells + receipt });
        return el(n, ctx, { children: `{b.invoicesGate ?? b.invoices.map((i) => (${row}))}` });
      },
    },
    {
      match: (n) => n.tagName === 'tbody' && ctx_view(n) === 'users',
      jsx: (n, ctx) => {
        const tr = elKids(n)[0]; const td = elKids(tr);
        const pill = (i) => find(td[i], (x) => hasClass(x, 'pill'));
        const cells = [
          el(td[0], ctx, { children: el(elKids(td[0])[0], ctx, { children: '{u.name}' }) }),
          el(td[1], ctx, { children: '{u.email}' }),
          el(td[2], ctx, { children: el(pill(2), ctx, { children: '{b.roleLabel(u.role)}' }) }),
          el(td[3], ctx, { children: el(pill(3), ctx, { drop: ['class'], props: 'className={u.status === "Active" ? "pill paid" : "pill"}', children: '{u.status}' }) }),
        ].join('');
        const row = el(tr, ctx, { props: 'key={u.id} data-testid={"row-user-" + u.id}', children: cells });
        return el(n, ctx, { children: `{b.usersGate ?? b.users.map((u) => (${row}))}` });
      },
    },
    // Styled addition: the source has no invite UI; admin-only invite card follows the user list.
    { match: (n) => sectionLabel(n) === 'User list', jsx: (n, ctx) => `${el(n, ctx)}{b.inviteForm}` },
    {
      match: (n) => hasClass(n, 'row') && find(n, (x) => attr(x, 'id') === 'renew'),
      jsx: (n, ctx) => `{b.isAdmin ? (${el(n, ctx)}) : (<p className="note" data-testid="text-renew-restricted">{"Renewal can only be started by a Company Admin."}</p>)}`,
    },
    { match: (n) => attr(n, 'id') === 'renew', jsx: (n, ctx) => el(n, ctx, { props: 'onClick={b.renew} disabled={b.renewPending} data-testid="button-renew"', children: '{b.renewLabel}' }) },
    { match: (n) => attr(n, 'id') === 'renew-msg', jsx: (n, ctx) => el(n, ctx, { children: '{b.renewMsg}' }) },
    { match: (n) => attr(n, 'id') === 'confirm-logout', jsx: (n, ctx) => el(n, ctx, { props: 'onClick={b.confirmLogout} data-testid="button-confirm-logout"' }) },
    { match: (n) => n.tagName === 'button' && attr(n, 'data-go'), jsx: (n, ctx) => el(n, ctx, { props: 'onClick={b.closeLogout} data-testid="button-stay-signed-in"' }) },
    { match: (n) => attr(n, 'id') === 'logout-msg', jsx: (n, ctx) => el(n, ctx, { children: '{b.logoutMsg}' }) },
  ];
}
/**
 * Invoice detail. CustomerPortalDashboard.html has no invoice dialog, so the panel is assembled
 * only from the source's own nodes: a .view (logout view), header/crumbs/h1, the "Current plan"
 * card, its .kv grid, the .total block and the logout .row with .btn / .btn.ghost.
 */
function invoicePanel(ctx) {
  const body = ctx.body;
  const byId = (id) => find(body, (n) => attr(n, 'id') === id);
  const logoutView = byId('view-logout');
  const header = find(logoutView, (n) => n.tagName === 'header');
  const [crumbs, h1] = elKids(header);
  const card = find(body, (n) => sectionLabel(n) === 'Current plan');
  const kv = find(card, (n) => hasClass(n, 'kv'));
  const kvItem = elKids(kv)[0];
  const [eyebrow, val] = elKids(kvItem);
  const total = find(card, (n) => hasClass(n, 'total'));
  const [totalText, amount] = elKids(total);
  const [th2, tp] = elKids(totalText);
  const row = find(logoutView, (n) => hasClass(n, 'row'));
  const [btn, ghost] = elKids(row);
  const pill = find(body, (n) => hasClass(n, 'pill') && hasClass(n, 'paid'));
  const item = (label, value) => el(kvItem, ctx, { children: el(eyebrow, ctx, { children: `{${JSON.stringify(label)}}` }) + el(val, ctx, { children: value }) });
  const items = [
    item('Invoice', '{b.sheet.invoiceNo}'), item('Order', '{b.sheet.orderId}'), item('Issued', '{b.sheet.issued}'),
    item('Billed to', '{b.sheet.company}'),
    item('Status', el(pill, ctx, { drop: ['class'], props: 'className={b.sheet.status === "Paid" ? "pill paid" : "pill"}', children: '{b.sheet.status}' })),
  ].join('');
  const section = el(card, ctx, {
    drop: ['aria-label'], props: 'aria-label="Invoice" data-testid="invoice-print"',
    children: '{b.receipt}'
      + el(row, ctx, { children: el(ghost, ctx, { drop: ['data-go'], props: 'onClick={b.closeInvoice} data-testid="button-close-invoice"', children: '{"Back to invoices"}' }) }),
  });
  const headerJsx = el(header, ctx, { children: convert(crumbs, ctx) + el(h1, ctx, { children: '{"Payment receipt"}' }) });
  ctx.titles.invoice = 'Payment receipt';
  return `{b.shown === "invoice" && b.sheet && (${el(logoutView, ctx, { drop: ['id', 'hidden', 'data-title'], props: 'id="view-invoice" data-title="Payment receipt"', children: headerJsx + section })})}`;
}
function ctx_view(n) { const v = ancestor(n, (p) => hasClass(p, 'view')); return v ? attr(v, 'id').replace('view-', '') : ''; }

/** Module chip icons: Dashboard's own chips, completed from the login page's module icons. */
function chipIcons(dashBody, ctx) {
  const map = {};
  for (const chip of findAll(dashBody, (n) => hasClass(n, 'chip'))) {
    const label = norm(textOf(chip));
    if (!map[label]) map[label] = kids(elKids(chip)[0], ctx);
  }
  const template = find(dashBody, (n) => n.tagName === 'svg' && ancestor(n, (p) => hasClass(p, 'chip')));
  const sized = (svg) => ({ ...svg, attrs: svg.attrs.map((a) => (['width', 'height', 'stroke-width'].includes(a.name) ? attr(template, a.name) !== undefined ? { ...a, value: attr(template, a.name) } : a : a)) });
  for (const mod of findAll(load('CustomerPortal.html'), (n) => hasClass(n, 'mod'))) {
    const label = norm(textOf(find(mod, (x) => x.tagName === 'b')));
    if (map[label]) continue;
    const ic = find(mod, (x) => hasClass(x, 'ic'));
    const svg = find(ic, (x) => x.tagName === 'svg');
    map[label] = svg ? convert(sized(svg), ctx) : kids(ic, ctx);
  }
  return map;
}

function genDashboard() {
  const body = load('CustomerPortalDashboard.html');
  const ctx = {
    titles: {}, view: '', body,
    strip: [[' Sample data only.', ''], [' or the demo account.', '.']],
  };
  const icons = chipIcons(body, ctx);
  ctx.rules = dashboardRules(icons);
  const app = find(body, (n) => hasClass(n, 'app'));
  const jsx = convert(app, ctx);
  const iconEntries = Object.entries(icons).map(([k, v]) => `  ${JSON.stringify(k)}: <>${v}</>,`).join('\n');
  const out = [
    BANNER('CustomerPortalDashboard.html'),
    "import { useEffect, useRef, type ReactNode } from 'react';",
    ctx.usesStyle ? "import type { CSSProperties } from 'react';" : '',
    ctx.usesLink ? "import { Link } from 'wouter';" : '',
    "import { useV3Page } from '@/lib/v3/sandbox';",
    ctx.usesImg ? "import { v3img } from '@/lib/v3/assets';" : '',
    "import type { PortalV3Bindings } from '@/lib/v3/portal-bindings';",
    '',
    'const CHIP_ICONS: Record<string, ReactNode> = {',
    iconEntries,
    '};',
    `const TITLES: Record<string, string> = ${JSON.stringify(ctx.titles)};`,
    '',
    '/** Authenticated portal: only the design\'s own sidebar + content (no site header/footer). */',
    'export default function PortalDashboardV3({ b }: { b: PortalV3Bindings }) {',
    '  const rootRef = useRef<HTMLDivElement>(null);',
    '  useV3Page(rootRef, null, true);',
    '  useEffect(() => {',
    "    document.title = `${b.shown === 'logout' ? 'Confirm sign out' : TITLES[b.shown] ?? 'Dashboard'} | Genius Customer Portal`;",
    '    window.scrollTo(0, 0);',
    '  }, [b.shown]);',
    '  return (',
    `    <div className="v3-portal-dash" ref={rootRef}>${jsx}</div>`,
    '  );',
    '}',
    '',
  ].filter((l) => l !== '' || true).join('\n').replace(/\n\n\n+/g, '\n\n');
  fs.writeFileSync(path.join(OUT_PAGES, 'PortalDashboardV3.tsx'), out);
}

export function copyPortalCss() {
  for (const f of ['customerportal.css', 'CustomerPortalDashboard.css']) fs.copyFileSync(path.join(SRC, 'assets/css', f), path.join(OUT_CSS, f));
}

export function generatePortal() {
  fs.mkdirSync(OUT_PAGES, { recursive: true });
  fs.mkdirSync(OUT_CSS, { recursive: true });
  copyPortalCss();
  genLogin();
  genDashboard();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  generatePortal();
  console.log('portal-generator: generated PortalLoginV3, PortalDashboardV3; copied portal CSS.');
}
