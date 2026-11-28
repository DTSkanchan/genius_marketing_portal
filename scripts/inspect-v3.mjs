import { chromium } from '@playwright/test';
const browser = await chromium.launch({ executablePath: '/repl/tools/bin/chromium', args: ['--no-sandbox'] });
const page = await browser.newPage();
page.on('pageerror', error => console.log('ERROR', error.message));
page.on('console', msg => { if (msg.type() === 'error') console.log('CONSOLE', msg.text()); });
for (const route of ['/demo', '/', '/modules', '/pricing']) {
  await page.setViewportSize({width:375,height:1000});
  await page.goto('http://localhost:80'+route, {waitUntil:'networkidle'});
  await page.waitForTimeout(2200);
  console.log(route, JSON.stringify(await page.evaluate(() => ({
    width:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,
    overflow:[...document.querySelectorAll('body *')].filter(el=>{const r=el.getBoundingClientRect(); if(!r.width || (r.right<=376 && r.left >= -1))return false; for(let p=el;p&&p!==document.body;p=p.parentElement){const s=getComputedStyle(p);if(s.position==='fixed'||(p!==el&&['hidden','clip','auto','scroll'].includes(s.overflowX)))return false;} return true;}).map(el=>({tag:el.tagName,cls:el.getAttribute('class'),x:el.getBoundingClientRect().x,w:el.getBoundingClientRect().width})),
    icons:[...document.querySelectorAll('.ico svg,.ico path')].map(el=>({tag:el.tagName,html:el.outerHTML,rect:el.getBoundingClientRect().toJSON(),styles:Object.fromEntries(['display','visibility','stroke','fill','stroke-width','d','color'].map(k=>[k,getComputedStyle(el).getPropertyValue(k)]))})),
    lead:document.querySelector('.hero .lead') && getComputedStyle(document.querySelector('.hero .lead')).font,
  })), null, 2));
}
await browser.close();
