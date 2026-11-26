/**
 * Build-time scoping of the Genius V3 design CSS (unchanged files) and Bootstrap / Bootstrap Icons.
 * Every selector is prefixed with the page scope; `html`, `body` and `:root` map onto the scope element
 * itself (e.g. `body.is-ready .pp-card` -> `.v3-pricing.is-ready .pp-card`), and selectors starting
 * with a body-only state class (`.is-ready`, `.pr-open`) attach to the scope element as well.
 */
import prefixer from 'postcss-prefix-selector';

const SCOPES = [
  { test: /[\\/]bootstrap[\\/]dist[\\/]css[\\/]bootstrap(\.min)?\.css$/, prefix: '.v3' },
  { test: /[\\/]bootstrap-icons[\\/]font[\\/]bootstrap-icons(\.min)?\.css$/, prefix: '.v3' },
  { test: /[\\/]styles[\\/]v3[\\/]original[\\/]style\.css$/, prefix: '.v3' },
  { test: /[\\/]styles[\\/]v3[\\/]original[\\/]pricing\.css$/, prefix: '.v3-pricing' },
  { test: /[\\/]styles[\\/]v3[\\/]original[\\/]modules\.css$/, prefix: '.v3-modules' },
  { test: /[\\/]styles[\\/]v3[\\/]original[\\/]bookdemo\.css$/, prefix: '.v3-demo' },
];

function transform(prefix, selector) {
  const s = selector.trim();
  // html / body / :root (optionally compound or combined, e.g. `html body`, `body.pr-open .x`)
  const m = s.match(/^(?:(?:html|:root)(?=$|[\s.:#[>~+])\s*)?(?:body(?=$|[\s.:#[>~+]))?/);
  if (m && m[0]) {
    const rest = s.slice(m[0].length);
    if (!rest) return prefix;
    return /^[\s>~+]/.test(rest) || /^\s/.test(m[0].slice(-1)) ? `${prefix} ${rest.trim()}` : `${prefix}${rest}`;
  }
  // Classes the design scripts add to <body> (document.body maps to the page root at runtime).
  if (/^\.(is-ready|pr-open)(?=$|[\s.:#[>~+])/.test(s)) return `${prefix}${s}`;
  if (s === '*' || s.startsWith('*') || s.startsWith('::')) return `${prefix} ${s}`;
  return `${prefix} ${s}`;
}

export function v3ScopePlugins() {
  // Selector prefixing alone cannot isolate globally named keyframes. Preserve
  // every animation's frames/timing while preventing names like `pulse` from
  // replacing Tailwind animations on the untouched routes.
  const keyframes = {
    postcssPlugin: 'v3-keyframe-isolation',
    Once(root, { result }) {
      const file = result.opts.from || '';
      if (!SCOPES.some(({ test }) => test.test(file))) return;
      const names = new Set();
      root.walkAtRules(/keyframes$/, rule => {
        names.add(rule.params);
        rule.params = `v3-${rule.params}`;
      });
      if (!names.size) return;
      const escape = name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const tokens = new RegExp(`(?<![\\w-])(${[...names].map(escape).join('|')})(?![\\w-])`, 'g');
      root.walkDecls(decl => {
        if (/(?:^|-)animation(?:-name)?$/.test(decl.prop)) {
          decl.value = decl.value.replace(tokens, name => `v3-${name}`);
        }
      });
    },
  };
  return [keyframes, ...SCOPES.map(({ test, prefix }) =>
    prefixer({
      prefix,
      includeFiles: [test],
      transform: (pfx, selector) => transform(pfx, selector),
    }),
  )];
}
