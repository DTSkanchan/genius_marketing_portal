/**
 * Repeatable reference/app comparison. Run from the workspace root:
 * node scripts/visual-diff.mjs
 * APP_URL=http://127.0.0.1:80 node scripts/visual-diff.mjs --page=home
 * node scripts/visual-diff.mjs --baseline-unaffected
 * node scripts/visual-diff.mjs --check-unaffected
 * Browser: PLAYWRIGHT_CHROMIUM_EXECUTABLE, bundled Chromium, or Replit Chromium.
 * Outputs are deliberately outside Git under generated-artifacts/v3-visual-diff.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { chromium } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const root = process.cwd();
const out = path.join(root, 'generated-artifacts/v3-visual-diff');
const base = (process.env.APP_URL || 'http://127.0.0.1:80').replace(/\/$/, '');
const pages = [
  { name: 'home', file: 'index.html', route: '/' },
  { name: 'modules', file: 'modules.html', route: '/modules' },
  { name: 'pricing', file: 'pricing.html', route: '/pricing' },
  { name: 'demo', file: 'BookDemo.html', route: '/demo' },
];
const only = process.argv.find(arg => arg.startsWith('--page='))?.split('=')[1];
const unaffected = ['/compare', '/contact', '/trial', '/checkout?packageId=pkg-starter&cycle=monthly', '/portal/login'];
await fs.mkdir(out, { recursive: true });
const replitBrowser = '/repl/tools/bin/chromium';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
  (await fs.access(replitBrowser).then(() => replitBrowser).catch(() => undefined));
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--allow-file-access-from-files'] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const results = [];
const errors = [];
const round = n => Math.round(n * 100) / 100;
const html = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 650) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise(resolve => setTimeout(resolve, 45));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    await Promise.all([...document.images].map(image =>
      image.decode().catch(() => undefined)));
  });
  await page.waitForTimeout(2300);
  // Freeze CSS animation at completed state, repeaters at time zero, equally
  // for source and app. This avoids comparing different marquee/GIF moments.
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      const timing = animation.effect?.getComputedTiming();
      if (!timing) continue;
      animation.currentTime = Number.isFinite(timing.endTime) ? timing.endTime : 0;
      animation.pause();
    }
  });
}

async function measurements(page) {
  return page.evaluate(() => {
    const round = n => Math.round(n * 100) / 100;
    const root = document.querySelector('[data-v3-page]') || document.querySelector('.v3-page') || document;
    const candidates = [...root.querySelectorAll('header.site-header, .hero-section, section, .stats-section, .page-wrap, footer.ft')];
    const elements = candidates.filter(el => !candidates.some(parent => parent !== el && parent.contains(el)));
    return {
      pageHeight: document.documentElement.scrollHeight,
      pageWidth: document.documentElement.scrollWidth,
      sections: elements.map(el => {
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return {
          key: `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : '.' + [...el.classList].filter(c => !['v3', 'in', 'is-ready'].includes(c)).join('.')}`,
          heading: el.querySelector('h1,h2,h3,h4')?.textContent?.trim().replace(/\s+/g, ' ') || '',
          height: round(rect.height),
          top: round(rect.top + scrollY),
          display: style.display,
        };
      }),
      icons: [...root.querySelectorAll('i.bi')].map(el => ({
        classes: el.className,
        glyph: getComputedStyle(el, '::before').content,
        family: getComputedStyle(el, '::before').fontFamily,
      })),
      images: [...root.querySelectorAll('img')].map(el => ({
        file: el.getAttribute('src')?.split('/').pop(),
        loaded: el.complete && el.naturalWidth > 0,
      })),
      fonts: [...new Set([...root.querySelectorAll('h1,h2,p,a')].map(el => getComputedStyle(el).fontFamily))],
      headerPosition: getComputedStyle(root.querySelector('.site-header') || document.body).position,
    };
  });
}

async function comparePng(aPath, bPath, diffPath) {
  const a = PNG.sync.read(await fs.readFile(aPath));
  const b = PNG.sync.read(await fs.readFile(bPath));
  const width = Math.max(a.width, b.width), height = Math.max(a.height, b.height);
  const pad = image => {
    const result = new PNG({ width, height, fill: true });
    result.data.fill(255);
    PNG.bitblt(image, result, 0, 0, image.width, image.height, 0, 0);
    return result;
  };
  const diff = new PNG({ width, height });
  const count = pixelmatch(pad(a).data, pad(b).data, diff.data, width, height, { threshold: 0.1 });
  await fs.writeFile(diffPath, PNG.sync.write(diff));
  return { differentPixels: count, percent: round(100 * count / (width * height)), width, height };
}

try {
  if (process.argv.includes('--baseline-unaffected') || process.argv.includes('--check-unaffected')) {
    const baselineMode = process.argv.includes('--baseline-unaffected');
    const values = [];
    for (const route of unaffected) {
      const page = await context.newPage();
      if (!baselineMode && route === '/compare') {
        // Exercise actual SPA unmount cleanup, not only independent page loads.
        await page.goto(base + '/', { waitUntil: 'networkidle' });
        await page.locator('.site-header a[href="/compare"]').click();
        await page.waitForURL(url => url.pathname === route);
        await page.waitForLoadState('networkidle');
        const canvasRestored = await page.evaluate(() => document.body.style.background === '');
        if (!canvasRestored) throw new Error('Home canvas background leaked after navigation to Compare');
      } else {
        await page.goto(base + route, { waitUntil: 'networkidle' });
      }
      if (baselineMode && process.argv.includes('--from-git-shell')) {
        // Reconstruct the pre-port shell on the unchanged page bodies. Only the
        // root scope token changes; descendant class names must remain intact.
        const original = execFileSync('git', ['show', 'HEAD:artifacts/selling-website/src/styles/v3/shell.css'], { encoding: 'utf8' });
        await page.addStyleTag({ content: original.replace(/\.v3(?![\w-])/g, '.legacy-v3') });
      }
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      const fingerprint = await page.evaluate(() => {
        const selectors = ['body', 'h1', 'h2', 'p', 'input', 'button', 'header', 'footer', 'main'];
        return Object.fromEntries(selectors.map(selector => {
          const el = document.querySelector(selector);
          if (!el) return [selector, null];
          const s = getComputedStyle(el), r = el.getBoundingClientRect();
          return [selector, {
            font: s.font, color: s.color, background: s.backgroundColor,
            padding: s.padding, margin: s.margin, border: s.border, width: r.width, height: r.height,
          }];
        }));
      });
      const slug = route.split('?')[0].replaceAll('/', '-') || 'home';
      await page.screenshot({ path: path.join(out, `${baselineMode ? 'before' : 'after'}${slug}.png`), fullPage: true });
      values.push({ route, fingerprint });
      await page.close();
    }
    const file = path.join(out, 'unaffected-before.json');
    if (baselineMode) await fs.writeFile(file, JSON.stringify(values, null, 2));
    else {
      const before = JSON.parse(await fs.readFile(file, 'utf8'));
      const comparison = values.map((item, i) => ({
        route: item.route,
        // Checkout deliberately gains the selector; no claim of pixel identity there.
        expectedChange: item.route.startsWith('/checkout') || item.route === '/compare',
        changeReason: item.route === '/compare' ? 'User-approved shared V3 feature text can change content height, not CSS' : item.route.startsWith('/checkout') ? 'Billing-cycle selector' : null,
        sameComputedStyles: JSON.stringify(item.fingerprint) === JSON.stringify(before[i].fingerprint),
        sameNonGeometricStyles: Object.keys(item.fingerprint).every(selector => {
          const withoutSize = value => value && Object.fromEntries(Object.entries(value).filter(([key]) => !['width', 'height'].includes(key)));
          return JSON.stringify(withoutSize(item.fingerprint[selector])) === JSON.stringify(withoutSize(before[i].fingerprint[selector]));
        }),
        before: before[i].fingerprint, after: item.fingerprint,
      }));
      await fs.writeFile(path.join(out, 'unaffected-comparison.json'), JSON.stringify(comparison, null, 2));
      console.log(JSON.stringify(comparison.map(({ before, after, ...item }) => item), null, 2));
    }
  } else {
    for (const config of pages.filter(item => !only || item.name === only)) {
      for (const width of [1440, 375]) {
        const result = { page: config.name, route: config.route, width, captures: {} };
        for (const kind of ['design', 'app']) {
          const page = await context.newPage();
          await page.setViewportSize({ width, height: 1000 });
          page.on('pageerror', e => errors.push({ page: config.name, width, kind, type: 'exception', message: e.message }));
          page.on('console', message => {
            if (message.type() === 'error') errors.push({ page: config.name, width, kind, type: 'console', message: message.text() });
          });
          const url = kind === 'design'
            ? pathToFileURL(path.join(root, 'design-reference/genius-v3', config.file)).href
            : base + config.route;
          await page.goto(url, { waitUntil: 'networkidle' });
          await settle(page);
          result[kind] = await measurements(page);
          const capture = path.join(out, `${config.name}-${width}-${kind}.png`);
          await page.screenshot({ path: capture, fullPage: true });
          result.captures[kind] = path.relative(root, capture);
          await page.close();
        }
        const length = Math.max(result.design.sections.length, result.app.sections.length);
        result.sections = Array.from({ length }, (_, i) => {
          const design = result.design.sections[i], app = result.app.sections[i];
          return {
            section: design?.key || app?.key,
            designHeight: design?.height ?? null, appHeight: app?.height ?? null,
            heightDelta: design && app ? round(app.height - design.height) : null,
            designTop: design?.top ?? null, appTop: app?.top ?? null,
            topDelta: design && app ? round(app.top - design.top) : null,
            within2px: !!design && !!app && Math.abs(app.height - design.height) <= 2 && Math.abs(app.top - design.top) <= 2,
          };
        });
        const diff = path.join(out, `${config.name}-${width}-diff.png`);
        result.pixelDiff = await comparePng(path.join(root, result.captures.design), path.join(root, result.captures.app), diff);
        result.captures.diff = path.relative(root, diff);
        result.heightDelta = result.app.pageHeight - result.design.pageHeight;
        results.push(result);
        // Save incrementally so evidence remains available after any later failure.
        await fs.writeFile(path.join(out, only ? `${only}-measurements.json` : 'measurements.json'), JSON.stringify({ results, errors }, null, 2));
        console.log(`${config.name} ${width}: design ${result.design.pageHeight}px / app ${result.app.pageHeight}px; ${result.sections.filter(s => !s.within2px).length} section gaps; diff ${result.pixelDiff.percent}%`);
      }
    }
    const report = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Genius V3 Visual Comparison</title>
<style>body{font:14px/1.5 system-ui;max-width:1400px;margin:32px auto;padding:0 20px;color:#172554}h1,h2{color:#102049}table{border-collapse:collapse;width:100%;margin:20px 0 36px;font-size:12px}th,td{text-align:left;border:1px solid #cbd5e1;padding:7px}th{background:#eff6ff}.fail{background:#fff1f2}.pass{background:#ecfdf5}code{overflow-wrap:anywhere}pre{white-space:pre-wrap}</style>
<h1>Genius V3 — reference versus app</h1><p>Generated ${html(new Date().toISOString())}. Viewports 1440×1000 and 375×1000. Original HTML loaded directly from disk; app from ${html(base)}. Both scrolled to trigger reveals, waited for fonts and counters, and CSS animations frozen at a consistent endpoint (repeaters at zero). Screenshots include the whole document. Image differences include explicitly requested API content and shared-header/footer changes; they are not automatically waived.</p>
${results.map(r => `<h2>${html(r.route)} — ${r.width}px</h2><p>Total height: design <b>${r.design.pageHeight}px</b>; app <b>${r.app.pageHeight}px</b>; delta <b>${r.heightDelta}px</b>. Different pixels: ${r.pixelDiff.percent}%.</p>
<p>${Object.entries(r.captures).map(([name, file]) => `${html(name)}: <code>${html(file)}</code>`).join('<br>')}</p>
<table><thead><tr><th>Section</th><th>Design height</th><th>App height</th><th>Δ height</th><th>Design top</th><th>App top</th><th>Δ top</th><th>Within 2px</th></tr></thead><tbody>${r.sections.map(s => `<tr class="${s.within2px ? 'pass' : 'fail'}"><td>${html(s.section)}</td><td>${s.designHeight}</td><td>${s.appHeight}</td><td>${s.heightDelta}</td><td>${s.designTop}</td><td>${s.appTop}</td><td>${s.topDelta}</td><td>${s.within2px ? 'Yes' : 'No'}</td></tr>`).join('')}</tbody></table>`).join('')}
<h2>Browser errors</h2><pre>${html(JSON.stringify(errors, null, 2))}</pre>
<p>This is measured evidence, not a claim of pixel identity. See the acceptance report for functionality checks and any unresolved limitations.</p></html>`;
    await fs.writeFile(path.join(out, only ? `${only}-report.html` : 'visual-diff-report.html'), report);
  }
} finally {
  await browser.close();
}
