/**
 * Prompt R visual regression evidence (no form submissions or payments).
 * node scripts/verify-prompt-r.mjs before|after
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { chromium } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { installPortalFixture } from './portal-visual-fixture.mjs';

const phase = process.argv[2];
if (!['before', 'after'].includes(phase)) throw new Error('Expected before or after');
const out = path.resolve('generated-artifacts/prompt-r');
await fs.mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/repl/tools/bin/chromium', args: ['--no-sandbox'] });
const shellRoutes = ['/compare', '/contact', '/resources', '/trial', '/checkout?packageId=pkg-starter&cycle=monthly', '/privacy', '/terms'];
const designRoutes = ['/', '/modules', '/pricing', '/demo', '/portal/login', '/portal/dashboard'];
const results = [];
const designOnly = phase === 'after' && process.argv.includes('--design-only');
if (designOnly) {
  const saved = JSON.parse(await fs.readFile(path.join(out, 'after.json'), 'utf8'));
  results.push(...saved.results.filter(result => shellRoutes.includes(result.route)));
}
const errors = [];
const fontRequests = new Set();
const hashes = {};
for (const name of await fs.readdir('artifacts/selling-website/src/styles/v3/original')) {
  hashes[name] = crypto.createHash('sha256').update(await fs.readFile(`artifacts/selling-website/src/styles/v3/original/${name}`)).digest('hex');
}
for (const width of [1440, 375]) {
  for (const route of [...(designOnly ? [] : shellRoutes), ...designRoutes]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    if (phase === 'after') await context.route(/https?:\/\/([^/]+\.)?(googleapis\.com|gstatic\.com)\//, request => request.abort());
    const page = await context.newPage();
    page.on('pageerror', error => errors.push({ route, width, error: error.message }));
    page.on('request', request => {
      if (/fonts\.|\.woff2|\.ttf/.test(request.url())) fontRequests.add(request.url());
    });
    if (route === '/portal/dashboard') await installPortalFixture(page);
    await page.goto(`http://localhost:80${route}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 650) {
        scrollTo({ top: y, behavior: 'instant' });
        await new Promise(resolve => setTimeout(resolve, 45));
      }
      scrollTo({ top: 0, behavior: 'instant' });
      await Promise.all([...document.images].map(image => image.decode().catch(() => {})));
    });
    await page.waitForTimeout(2400);
    await page.evaluate(() => {
      for (const animation of document.getAnimations()) {
        const timing = animation.effect?.getComputedTiming();
        animation.currentTime = Number.isFinite(timing?.endTime) ? timing.endTime : 0;
        animation.pause();
      }
    });
    const measurement = await page.evaluate(() => {
      const header = document.querySelector('.site-header');
      const main = document.querySelector('main.legacy-v3');
      const footer = document.querySelector('footer.ft');
      const rect = el => el ? { top: el.getBoundingClientRect().top + scrollY, bottom: el.getBoundingClientRect().bottom + scrollY, height: el.getBoundingClientRect().height } : null;
      return {
        height: document.documentElement.scrollHeight, width: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth, header: rect(header), main: rect(main), footer: rect(footer),
        chromeHeights: [...document.querySelectorAll('.v3-site-chrome')].map(el => el.getBoundingClientRect().height),
        overflows: [...document.querySelectorAll('body *')].filter(el => {
          const r = el.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1);
        }).slice(0, 30).map(el => ({ tag: el.tagName, class: el.className?.baseVal ?? el.className, width: el.getBoundingClientRect().width, right: el.getBoundingClientRect().right })),
        fonts: [...document.fonts].filter(font => font.status === 'loaded').map(font => ({ family: font.family, weight: font.weight })),
        prototypeCopy: /Prototype checkout|Prototype only|Accounts reset when the mock API restarts/.test(document.body.innerText),
      };
    });
    const slug = route.split('?')[0].replaceAll('/', '-') || '-home';
    const file = `${phase}${slug}-${width}`;
    await page.screenshot({ path: path.join(out, `${file}-top.png`) });
    const design = designRoutes.includes(route);
    if (design) {
      await page.screenshot({ path: path.join(out, `${file}-full.png`), fullPage: true });
      if (phase === 'after') {
        const before = PNG.sync.read(await fs.readFile(path.join(out, `${file.replace('after', 'before')}-full.png`)));
        const after = PNG.sync.read(await fs.readFile(path.join(out, `${file}-full.png`)));
        const w = Math.max(before.width, after.width), h = Math.max(before.height, after.height);
        const pad = image => {
          const canvas = new PNG({ width: w, height: h, fill: true });
          canvas.data.fill(255);
          PNG.bitblt(image, canvas, 0, 0, image.width, image.height, 0, 0);
          return canvas;
        };
        const diff = new PNG({ width: w, height: h });
        const changed = pixelmatch(pad(before).data, pad(after).data, diff.data, w, h, { threshold: .1 });
        await fs.writeFile(path.join(out, `${slug}-${width}-diff.png`), PNG.sync.write(diff));
        measurement.diff = { changed, percent: 100 * changed / (w * h), sameDimensions: before.width === after.width && before.height === after.height };
      }
    }
    results.push({ route, viewport: width, ...measurement });
    console.log(phase, width, route, measurement.height, measurement.width, measurement.diff ?? '');
    await context.close();
  }
}
await browser.close();
await fs.writeFile(path.join(out, `${phase}.json`), JSON.stringify({ phase, hashes, fontRequests: [...fontRequests], errors, results }, null, 2));
if (phase === 'after') {
  const before = JSON.parse(await fs.readFile(path.join(out, 'before.json'), 'utf8'));
  const after = results;
  const rows = after.filter(r => shellRoutes.includes(r.route)).map(r => {
    const b = before.results.find(b => b.route === r.route && b.viewport === r.viewport);
    return `<tr><td>${r.route.split('?')[0]}</td><td>${r.viewport}</td><td>${b.height}</td><td>${r.height}</td><td>${r.width}</td><td>${r.main?.top} / ${r.header?.height}</td><td>${r.height - r.footer?.bottom}</td></tr>`;
  }).join('');
  const images = [];
  for (const r of after.filter(r => shellRoutes.includes(r.route))) {
    const slug = r.route.split('?')[0].replaceAll('/', '-');
    const pair = await Promise.all(['before','after'].map(async p => `<figure><figcaption>${p}</figcaption><img src="data:image/png;base64,${(await fs.readFile(path.join(out, `${p}${slug}-${r.viewport}-top.png`))).toString('base64')}"></figure>`));
    images.push(`<h3>${r.route.split('?')[0]} · ${r.viewport}px</h3><div class="pair">${pair.join('')}</div>`);
  }
  const diffs = after.filter(r => r.diff).map(r => `<tr><td>${r.route}</td><td>${r.viewport}</td><td>${r.diff.percent.toFixed(5)}%</td><td>${r.diff.sameDimensions}</td></tr>`).join('');
  const checks = {
    originalCssUnchanged: JSON.stringify(before.hashes) === JSON.stringify(hashes),
    shellGeometry: after.filter(r => shellRoutes.includes(r.route)).every(r => r.main.top <= r.header.height + 1 && Math.abs(r.height - r.footer.bottom) <= 1),
    checkoutMobileWidth: after.find(r => r.route.startsWith('/checkout') && r.viewport === 375)?.width === 375,
    noGoogleRequests: ![...fontRequests].some(url => /googleapis\.com|gstatic\.com/.test(url)),
    designDimensionsUnchanged: after.filter(r => r.diff).every(r => r.diff.sameDimensions),
    checkoutCopyRemoved: after.filter(r => r.route.startsWith('/checkout')).every(r => !r.prototypeCopy),
    runtimeErrors: errors,
  };
  const filesChanged = [
    'artifacts/selling-website/index.html',
    'artifacts/selling-website/package.json',
    'artifacts/selling-website/src/main.tsx',
    'artifacts/selling-website/src/index.css',
    'artifacts/selling-website/src/styles/fonts.css',
    'artifacts/selling-website/src/styles/v3/corrections.css',
    'artifacts/selling-website/src/pages/Checkout.tsx',
    'pnpm-lock.yaml',
    'scripts/verify-prompt-r.mjs',
  ];
  const notes = `<h2>Changes and limitations</h2><ul>
    <li>Restricted the minimum-height correction to the two shared chrome wrappers. All six original design CSS files and all ported page bodies remain unchanged.</li>
    <li>Checkout grid children can shrink below their intrinsic content width; narrow flex rows wrap without clipping. Prices, calculations, API calls and payment behaviour were not changed.</li>
    <li>Replaced the portal password explanation with the requested wording, removed the prototype checkout line, and removed prototype wording from the existing checkout success message. Explicit payment test-mode warnings remain truthful; no production payment capability was added.</li>
    <li>Installed the three requested Fontsource packages plus variable Inter to retain Google's variable-font rasterization. Preserved family names and requested weights, Demo's limited-weight aliases and Fraunces optical sizing. The packaged Latin Inter, Jakarta and Fraunces WOFF2 files have identical SHA-256 hashes to the former CDN files.</li>
    <li><strong>Not fully met: exact zero-diff font-delivery acceptance.</strong> Full-page comparisons are reported below: zero means unchanged pixels; any nonzero residual is not claimed as pixel identity. All six page dimensions are preserved, but small raster differences remain. Both continuous and discrete weight declarations were compared; the discrete variant worsened parity and was not retained. No design CSS was adjusted to conceal differences.</li>
    <li>No functional checkout or portal mutation tests were run: this request changes layout, font delivery and wording only. No real charges, external messages, production changes or publishing occurred.</li>
    </ul><h2>Files changed</h2><pre>${filesChanged.join('\n')}</pre>`;
  await fs.writeFile(path.join(out, 'checks.json'), JSON.stringify(checks, null, 2));
  await fs.writeFile(path.resolve('generated-artifacts/Genius-Prompt-R-Report.html'), `<!doctype html><meta charset="utf-8"><title>GeniusPayHR — Prompt R verification</title><style>body{font:15px/1.5 system-ui;max-width:1200px;margin:32px auto;padding:0 20px;color:#14213d}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccd5e0;padding:8px;text-align:left}.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px}figure{margin:0}img{width:100%;border:1px solid #ddd}pre{white-space:pre-wrap}</style><h1>Prompt R — before / after</h1><p>Viewport heights: 900px. After captures block Google font domains. No forms submitted; no payments made. Shell geometry measures the main boundary, not intentional inner-page padding.</p><h2>Checks</h2><pre>${JSON.stringify(checks,null,2)}</pre><h2>Document heights and shell boundaries</h2><table><tr><th>Route</th><th>Width</th><th>Before height</th><th>After height</th><th>Scroll width</th><th>Main top / header height</th><th>Band below footer</th></tr>${rows}</table><h2>Unchanged design-page full-page comparisons</h2><p>Compared live application before versus after with Google domains blocked after. Diff threshold 0.1, antialiasing excluded; dimension equality reported separately. These are not new source-design parity claims.</p><table><tr><th>Page</th><th>Width</th><th>Changed pixels</th><th>Same dimensions</th></tr>${diffs}</table><h2>Top-of-page screenshots</h2>${images.join('')}`);
  const reportPath = path.resolve('generated-artifacts/Genius-Prompt-R-Report.html');
  await fs.appendFile(reportPath, notes);
  console.log(checks);
  if (Object.values(checks).some(value => value === false) || errors.length) process.exitCode = 1;
}
