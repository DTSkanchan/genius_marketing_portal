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
import { installPortalFixture } from './portal-visual-fixture.mjs';

const root = process.cwd();
const out = path.join(root, 'generated-artifacts/v3-visual-diff');
const base = (process.env.APP_URL || 'http://127.0.0.1:80').replace(/\/$/, '');
const pages = [
  { name: 'home', file: 'index.html', route: '/' },
  { name: 'modules', file: 'modules.html', route: '/modules' },
  { name: 'pricing', file: 'pricing.html', route: '/pricing' },
  { name: 'demo', file: 'BookDemo.html', route: '/demo' },
  { name: 'portal-login', file: 'CustomerPortal.html', route: '/portal/login' },
  ...['dashboard', 'invoices', 'subscription', 'users', 'logout'].map(view => ({
    name: `portal-${view}`, file: 'CustomerPortalDashboard.html',
    route: '/portal/' + (view === 'logout' ? 'dashboard' : view), portal: true, view,
  })),
];
const only = process.argv.find(arg => arg.startsWith('--page='))?.split('=')[1];
const unaffected = ['/compare', '/contact', '/trial', '/checkout?packageId=pkg-starter&cycle=monthly', '/portal/login'];
await fs.mkdir(out, { recursive: true });
const replitBrowser = '/repl/tools/bin/chromium';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ||
  (await fs.access(replitBrowser).then(() => replitBrowser).catch(() => undefined));
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--allow-file-access-from-files'] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const reportOnly = process.argv.includes('--report-only');
const portalOnly = process.argv.includes('--portal');
const saved = reportOnly || portalOnly ? JSON.parse(await fs.readFile(path.join(out, only ? `${only}-measurements.json` : 'measurements.json'), 'utf8')) : null;
if (portalOnly && saved) saved.results = saved.results.filter(r => !r.page.startsWith('portal-'));
const results = saved?.results ?? [];
const errors = saved?.errors ?? [];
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
    const root = document.querySelector('.v3-portal-dash') || document.querySelector('[data-v3-page]') || document.querySelector('.v3-page') || document;
    const candidates = [...root.querySelectorAll('header.site-header, .hero-section, section, .stats-section, .page-wrap, footer.ft, .app > aside, .view:not([hidden]) > header')].filter(el => el.getBoundingClientRect().height > 0 && !el.closest('[hidden]'));
    const elements = candidates.filter(el => !candidates.some(parent => parent !== el && parent.contains(el)));
    return {
      pageHeight: document.documentElement.scrollHeight,
      pageWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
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
    for (const config of pages.filter(item => !reportOnly && (!portalOnly || item.name.startsWith('portal-')) && (!only || item.name === only))) {
      for (const width of [1440, 375]) {
        const result = { page: config.name, route: config.route, width, captures: {} };
        for (const kind of ['design', 'app']) {
          const page = await context.newPage();
          await page.setViewportSize({ width, height: 1000 });
          if (kind === 'app' && config.portal) await installPortalFixture(page);
          page.on('pageerror', e => errors.push({ page: config.name, width, kind, type: 'exception', message: e.message }));
          page.on('console', message => {
            if (message.type() === 'error') errors.push({ page: config.name, width, kind, type: 'console', message: message.text() });
          });
          const url = kind === 'design'
            ? pathToFileURL(path.join(root, 'design-reference/genius-v3', config.file)).href
            : base + config.route;
          await page.goto(url, { waitUntil: 'networkidle' });
          if (config.portal) {
            if (kind === 'design') await page.evaluate(view => {
              document.querySelectorAll('.view').forEach(el => { el.hidden = el.id !== `view-${view}`; });
              document.querySelectorAll('[data-tab]').forEach(el => {
                if (el.dataset.tab === view) el.setAttribute('aria-current','page');
                else el.removeAttribute('aria-current');
              });
            }, config.view);
            else {
              await page.locator('.crumbs').waitFor();
              if (config.view === 'logout') await page.getByTestId('link-nav-logout').click();
            }
          }
          await settle(page);
          result[kind] = await measurements(page);
          // Header closeups include the expanded mobile menu; full-page captures
          // below remain in their original collapsed state for geometry parity.
          if (await page.locator('.site-header').count()) {
            const toggler = page.locator('.navbar-toggler');
            if (width === 375) {
              if (kind === 'design') await page.evaluate(() => { document.querySelector('.navbar-collapse')?.classList.add('show'); });
              else { await toggler.click(); await page.waitForTimeout(400); }
            }
            const headerPath = path.join(out, `${config.name}-${width}-${kind}-header.png`);
            await page.locator('.site-header').screenshot({path:headerPath});
            result.captures[`${kind}Header`] = path.relative(root, headerPath);
            if (width === 375) {
              if (kind === 'design') await page.evaluate(() => { document.querySelector('.navbar-collapse')?.classList.remove('show'); });
              else { await toggler.click(); await page.waitForTimeout(400); }
            }
          }
          if (config.name === 'demo') {
            for (let i=0;i<3;i++) {
              const cardPath = path.join(out, `demo-${width}-${kind}-card-${i+1}.png`);
              await page.locator('.feat').nth(i).screenshot({path:cardPath});
              result.captures[`${kind}Card${i+1}`] = path.relative(root, cardPath);
            }
            for (const [key,selector] of [['HeroText','.hero .lead'],['FooterHeading1','.ft-col:nth-of-type(1) h6'],['FooterHeading2','.ft-col:nth-of-type(2) h6'],['FooterHeading3','.ft-col:nth-of-type(3) h6']]) {
              const target=page.locator(selector);
              if(await target.count()){
                const file=path.join(out,`demo-${width}-${kind}-${key}.png`);
                await target.screenshot({path:file});
                result.captures[`${kind}${key}`]=path.relative(root,file);
              }
            }
          }
          // Embed a side-by-side capture for every measured section, not just paths.
          const sectionCaptures = [];
          const selectors = 'header.site-header, .hero-section, section, .stats-section, .page-wrap, footer.ft, .app > aside, .view:not([hidden]) > header';
          const visible = await page.locator(selectors).evaluateAll(elements =>
            elements.filter(el=>el.getBoundingClientRect().height>0 && !el.closest('[hidden]'))
              .filter(el=>!elements.some(parent=>parent!==el&&parent.contains(el))).map(el => {
                const r=el.getBoundingClientRect(); return {x:Math.max(0,r.x), y:r.y+scrollY, width:Math.min(r.width,innerWidth),height:r.height};
              }));
          for (const [i, clip] of visible.entries()) {
            if (clip.width<=0||clip.height<=0) continue;
            const sectionPath=path.join(out,`${config.name}-${width}-${kind}-section-${i+1}.png`);
            await page.screenshot({path:sectionPath,clip,fullPage:true});
            sectionCaptures.push(path.relative(root,sectionPath));
          }
          result.captures[`${kind}Sections`]=sectionCaptures;
          await page.evaluate(()=>scrollTo(0,0));
          const capture = path.join(out, `${config.name}-${width}-${kind}.png`);
          await page.screenshot({ path: capture, fullPage: true });
          result.captures[kind] = path.relative(root, capture);
          if (kind === 'design' && config.name.startsWith('portal-')) {
            // SECONDARY baseline only: preserve the untouched source capture and
            // raw measurements above. Apply only explicitly required removals/
            // wording changes, never app CSS or app wrappers, to isolate defects.
            await page.evaluate(() => {
              document.querySelectorAll('.notice').forEach(el => el.remove());
              document.querySelectorAll('.badge-muted').forEach(el => {
                if (el.textContent.trim()==='Not Started') el.textContent='Under Review';
              });
              const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
              while(walker.nextNode()){
                const n=walker.currentNode;
                if(n.parentElement?.tagName==='SCRIPT')continue;
                n.textContent=n.textContent.replace('Sample data only.','').replace(/\s+or the demo\s+account\./,'.').replace(/ x /g,' × ');
              }
            });
            result.designRequired = await measurements(page);
            const required=path.join(out,`${config.name}-${width}-design-required.png`);
            await page.screenshot({path:required,fullPage:true});
            result.captures.designRequired=path.relative(root,required);
          }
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
        result.detailDiffs={};
        for(const key of ['Header','Card1','Card2','Card3','HeroText','FooterHeading1','FooterHeading2','FooterHeading3']){
          if(result.captures[`design${key}`]&&result.captures[`app${key}`]){
            result.detailDiffs[key]=await comparePng(path.join(root,result.captures[`design${key}`]),path.join(root,result.captures[`app${key}`]),path.join(out,`${config.name}-${width}-${key}-diff.png`));
          }
        }
        if (result.designRequired) {
          const requiredDiff=path.join(out,`${config.name}-${width}-required-diff.png`);
          result.requiredDifferenceDiff=await comparePng(path.join(root,result.captures.designRequired),path.join(root,result.captures.app),requiredDiff);
          result.captures.requiredDiff=path.relative(root,requiredDiff);
          result.requiredSections=result.designRequired.sections.map((design,i)=>{
            const app=result.app.sections[i];
            return {section:design.key,designHeight:design.height,appHeight:app?.height??null,heightDelta:app?round(app.height-design.height):null,designTop:design.top,appTop:app?.top??null,topDelta:app?round(app.top-design.top):null,within2px:!!app&&Math.abs(app.height-design.height)<=2&&Math.abs(app.top-design.top)<=2};
          });
        }
        result.heightDelta = result.app.pageHeight - result.design.pageHeight;
        results.push(result);
        // Save incrementally so evidence remains available after any later failure.
        await fs.writeFile(path.join(out, only ? `${only}-measurements.json` : 'measurements.json'), JSON.stringify({ results, errors }, null, 2));
        console.log(`${config.name} ${width}: design ${result.design.pageHeight}px / app ${result.app.pageHeight}px; ${result.sections.filter(s => !s.within2px).length} section gaps; diff ${result.pixelDiff.percent}%; required-only baseline ${result.requiredDifferenceDiff?.percent ?? 'n/a'}%`);
      }
    }
    const embed = async file => {
      // Keep original PNG evidence intact. The portable report embeds legible
      // JPEG previews rather than tens of megabytes of repeated PNG pixels.
      const jpg=execFileSync('magick',['png:-','-resize','900x>','-quality','78','jpeg:-'],{input:await fs.readFile(path.join(root,file)),maxBuffer:20*1024*1024});
      return `data:image/jpeg;base64,${jpg.toString('base64')}`;
    };
    const pair = async (a,b,label) => !a || !b ? '' : `<h3>${html(label)}</h3><div class="pair"><figure><figcaption>Source</figcaption><img src="${await embed(a)}"></figure><figure><figcaption>App</figcaption><img src="${await embed(b)}"></figure></div>`;
    for (const r of results) {
      r.embedded = await pair(r.captures.designHeader,r.captures.appHeader,'Header (mobile links expanded)');
      for(let i=1;i<=3;i++)r.embedded+=await pair(r.captures[`designCard${i}`],r.captures[`appCard${i}`],`Original Demo icon card ${i}`);
      for(let i=0;i<Math.max(r.captures.designSections.length,r.captures.appSections.length);i++)r.embedded+=await pair(r.captures.designSections[i],r.captures.appSections[i],`Section ${i+1}: ${r.sections[i]?.section ?? ''}`);
    }
    const report = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Genius V3 Visual Comparison</title>
<style>body{font:14px/1.5 system-ui;max-width:1400px;margin:32px auto;padding:0 20px;color:#172554}h1,h2{color:#102049}table{border-collapse:collapse;width:100%;margin:20px 0 36px;font-size:12px}th,td{text-align:left;border:1px solid #cbd5e1;padding:7px}th{background:#eff6ff}.fail{background:#fff1f2}.pass{background:#ecfdf5}code{overflow-wrap:anywhere}pre{white-space:pre-wrap}</style>
<style>.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start}.pair figure{margin:0;min-width:0}.pair img{width:100%;height:auto;border:1px solid #ddd}.pair figcaption{font-weight:bold}</style>
<h1>Genius V3 — reference versus app</h1><p>Generated ${html(new Date().toISOString())}. Viewports 1440×1000 and 375×1000. Original HTML loaded directly from disk; app from ${html(base)}. Both scrolled to trigger reveals, waited for fonts and counters, and CSS animations frozen at a consistent endpoint (repeaters at zero). Screenshots include the whole document. Portal fixtures exist only in this test harness and match the source company, user, invoice, dates, employee count, rate and modules. No marketing wrappers are added to portal baselines. Original prototype notices remain in source screenshots; their required removal, HRMS label correction, × formatting and added Invite form are disclosed differences, not silently excluded pixels.</p>
${results.map(r => `<h2>${html(r.route)} — ${r.width}px</h2><p>Total height: design <b>${r.design.pageHeight}px</b>; app <b>${r.app.pageHeight}px</b>; delta <b>${r.heightDelta}px</b>. Different pixels: ${r.pixelDiff.percent}%.</p>
<p>Document width ${r.app.pageWidth}px / client ${r.app.clientWidth}px. ${r.app.pageWidth > r.app.clientWidth ? 'OVERFLOW' : 'No horizontal overflow'}.</p>
${r.designRequired ? `<h3>Separate required-differences baseline</h3><p>The raw source comparison above is retained. This secondary comparison removes only the prohibited prototype notices, changes Not Started to Under Review, removes demo-account wording and uses ×. No app markup, wrappers, layout or CSS is injected. Difference: <b>${r.requiredDifferenceDiff?.percent}%</b>. ${r.page==='portal-users'?'The source has no Invite form; the extra app section is an explicitly permitted addition.':''}</p><table><tr><th>Section</th><th>Source height</th><th>App height</th><th>Δ height</th><th>Source top</th><th>App top</th><th>Δ top</th><th>Within 2px</th></tr>${(r.requiredSections??[]).map(s=>`<tr class="${s.within2px?'pass':'fail'}"><td>${html(s.section)}</td><td>${s.designHeight}</td><td>${s.appHeight}</td><td>${s.heightDelta}</td><td>${s.designTop}</td><td>${s.appTop}</td><td>${s.topDelta}</td><td>${s.within2px?'Yes':'No'}</td></tr>`).join('')}</table>`:''}
${r.page==='home'&&r.width===375?'<p><b>Required mobile correction:</b> source scrollWidth is 387px, app is 375px. The source contact row’s 48px Bootstrap gutter exceeds container padding; app uses a 24px gutter and scales the complete hero brand to fit. This intentionally changes pixels and is not described as identity.</p>':''}
${r.detailDiffs?`<p>Closeup pixel differences: ${Object.entries(r.detailDiffs).map(([key,value])=>`${html(key)} ${value.percent}%`).join('; ')}.</p>`:''}
<p>${Object.entries(r.captures).map(([name, file]) => `${html(name)}: <code>${html(Array.isArray(file)?file.join(', '):file)}</code>`).join('<br>')}</p>
<table><thead><tr><th>Section</th><th>Design height</th><th>App height</th><th>Δ height</th><th>Design top</th><th>App top</th><th>Δ top</th><th>Within 2px</th></tr></thead><tbody>${r.sections.map(s => `<tr class="${s.within2px ? 'pass' : 'fail'}"><td>${html(s.section)}</td><td>${s.designHeight}</td><td>${s.appHeight}</td><td>${s.heightDelta}</td><td>${s.designTop}</td><td>${s.appTop}</td><td>${s.topDelta}</td><td>${s.within2px ? 'Yes' : 'No'}</td></tr>`).join('')}</tbody></table>${r.embedded}`).join('')}
<h2>Browser errors</h2><pre>${html(JSON.stringify(errors, null, 2))}</pre>
<p>This is measured evidence, not a claim of pixel identity. See the acceptance report for functionality checks and any unresolved limitations.</p></html>`;
    await fs.writeFile(path.join(out, only ? `${only}-report.html` : 'visual-diff-report.html'), report);
  }
} finally {
  await browser.close();
}
