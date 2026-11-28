/** Geometry + visual evidence only. No form submissions or payment mutations. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from '@playwright/test';
const out='generated-artifacts/v3-visual-diff';
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',args:['--no-sandbox']});
const errors=[],results=[];
const context=await browser.newContext();
for(const route of ['/compare','/contact','/resources','/privacy','/terms','/trial','/checkout?packageId=pkg-starter&cycle=monthly']){
  for(const width of [1440,375]){
    const page=await context.newPage();
    await page.setViewportSize({width,height:1000});
    page.on('pageerror',e=>errors.push({route,width,message:e.message}));
    await page.goto('http://localhost:80'+route,{waitUntil:'networkidle'});
    await page.evaluate(()=>document.fonts.ready);
    const data=await page.evaluate(()=>{
      const h=document.querySelector('.site-header'),r=h.getBoundingClientRect();
      return {headerHeight:r.height,scrollWidth:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,headerCount:document.querySelectorAll('.site-header').length,footerCount:document.querySelectorAll('footer.ft').length,nav:[...h.querySelectorAll('.nav-link')].map(el=>({text:el.textContent,href:el.getAttribute('href'),y:el.getBoundingClientRect().y})),legacyHeader:!!document.querySelector('.v3-header')};
    });
    if(width===375){await page.getByRole('button',{name:'Toggle navigation'}).click();await page.waitForTimeout(400);data.mobileExpanded=await page.locator('.navbar-collapse').evaluate(el=>el.classList.contains('show'));}
    const slug=route.split('?')[0].slice(1);
    const header=`${out}/shell-${slug}-${width}-header.png`;
    await page.locator('.site-header').screenshot({path:header});
    results.push({route,width,...data,header,sourceHeader:`${out}/home-${width}-design-header.png`});
    await page.close();
  }
}
const page=await context.newPage();
await page.goto('http://localhost:80/',{waitUntil:'networkidle'});
await page.locator('.site-header a[href="/compare"]').click();
await page.waitForURL('**/compare');
const transition={route:page.url(),homeBackgroundRestored:await page.evaluate(()=>document.body.style.background==='')};
await fs.writeFile(`${out}/shell-checks.json`,JSON.stringify({results,errors,transition},null,2));
const image=async file=>`data:image/jpeg;base64,${execFileSync('magick',['png:-','-resize','900x>','-quality','80','jpeg:-'],{input:await fs.readFile(file),maxBuffer:10e6}).toString('base64')}`;
let html=`<!doctype html><meta charset="utf-8"><title>Shared website shell checks</title><style>body{font:14px/1.5 system-ui;margin:32px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px}img{width:100%}pre{white-space:pre-wrap}</style><h1>Home-derived shared header and footer</h1><p>Expected desktop height: 89px (source 88.78px), one navigation row. Mobile menus are expanded in every closeup. Website bodies and checkout calculations are not compared against Home.</p>`;
for(const r of results)html+=`<h2>${r.route} — ${r.width}px</h2><pre>${JSON.stringify(r,null,2)}</pre><div class="pair"><div>Home source<img src="${await image(r.sourceHeader)}"></div><div>App<img src="${await image(r.header)}"></div></div>`;
html+=`<h2>Client-side transition and errors</h2><pre>${JSON.stringify({transition,errors},null,2)}</pre>`;
await fs.writeFile(`${out}/website-shell-report.html`,html);
console.log(JSON.stringify({results,errors,transition},null,2));
await browser.close();
