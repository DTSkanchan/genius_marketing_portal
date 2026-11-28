import { chromium } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',args:['--no-sandbox','--allow-file-access-from-files']});
for(const kind of ['design','app']){
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const sheets=[];
  page.on('response',async response=>{if(response.url().includes('fonts.googleapis.com'))sheets.push(await response.text());});
  await page.goto(kind==='app'?'http://localhost:80/demo':pathToFileURL(path.resolve('design-reference/genius-v3/BookDemo.html')).href,{waitUntil:'networkidle'});
  await page.evaluate(()=>document.fonts.ready);
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');await cdp.send('CSS.enable');
  const {root}=await cdp.send('DOM.getDocument');
  const data={};
  for(const selector of ['.hero .lead','.ft-col h6']){
    const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector});
    data[selector]=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
  }
  data.rects=await page.locator('.ft-col h6').evaluateAll(els=>els.map(el=>({rect:el.getBoundingClientRect().toJSON(),font:getComputedStyle(el).font,spacing:getComputedStyle(el).letterSpacing,variation:getComputedStyle(el).fontVariationSettings,features:getComputedStyle(el).fontFeatureSettings,optsizing:getComputedStyle(el).fontOpticalSizing})));
  console.log(kind,JSON.stringify(data,null,2));
  if(kind==='app'){
    const after=await page.locator('.ico path').first().evaluate(el=>({d:getComputedStyle(el).getPropertyValue('d'),stroke:getComputedStyle(el).stroke}));
    const reset=await page.addStyleTag({content:'@layer v3-reset {.v3 :where(svg, svg *) {all:revert;}}'});
    const before=await page.locator('.ico path').first().evaluate(el=>({d:getComputedStyle(el).getPropertyValue('d'),stroke:getComputedStyle(el).stroke}));
    await page.locator('.feat').first().screenshot({path:'generated-artifacts/v3-visual-diff/demo-reset-bug.png'});
    await reset.evaluate(el=>el.remove());
    await page.locator('.feat').first().screenshot({path:'generated-artifacts/v3-visual-diff/demo-reset-fixed.png'});
    await fs.writeFile('generated-artifacts/v3-visual-diff/demo-root-causes.json',JSON.stringify({svgReset:{before,after},fonts:data},null,2));
  }
  await fs.writeFile(`generated-artifacts/${kind}-fonts.css`,sheets.join('\n'));
  await page.close();
}
await browser.close();
