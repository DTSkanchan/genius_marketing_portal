import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { installPortalFixture } from './portal-visual-fixture.mjs';
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',args:['--no-sandbox','--allow-file-access-from-files']});
const results=[];
for(const kind of ['design','app']){
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  if(kind==='app')await installPortalFixture(page);
  await page.goto(kind==='app'?'http://localhost:80/portal/dashboard':pathToFileURL(path.resolve('design-reference/genius-v3/CustomerPortalDashboard.html')).href,{waitUntil:'networkidle'});
  await page.evaluate(()=>document.fonts.ready);
  results.push(await page.evaluate(()=>{
    const props=['font-family','font-size','font-weight','line-height','letter-spacing','margin-top','margin-bottom','padding-top','padding-bottom','box-sizing'];
    return Object.fromEntries(['.app','aside','nav a','.view header','h1','.company','.plan-name','.billing','.card','.eyebrow','.val','.total h2','.total p'].map(sel=>{
      const el=document.querySelector(sel),s=getComputedStyle(el);
      return [sel,Object.fromEntries(props.map(p=>[p,s.getPropertyValue(p)]))];
    }));
  }));
  await page.close();
}
for(const selector of Object.keys(results[0]))for(const prop of Object.keys(results[0][selector]))if(results[0][selector][prop]!==results[1][selector][prop])console.log(selector,prop,results[0][selector][prop],'->',results[1][selector][prop]);
await browser.close();
