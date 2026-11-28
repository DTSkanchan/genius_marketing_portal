/**
 * Start after a fresh managed workflow restart, then apply a whitespace-only
 * edit with the editor. This process observes that edit; it never edits code.
 */
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
const out='generated-artifacts/v3-visual-diff';
await fs.mkdir(out,{recursive:true});
const source='artifacts/selling-website/src/pages/v3/DemoV3.tsx';
const before=await fs.readFile(source,'utf8');
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[], consoleMessages=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{consoleMessages.push({type:m.type(),text:m.text()});if(m.type()==='error')errors.push(m.text());});
await page.goto('http://localhost:80/demo',{waitUntil:'networkidle'});
await page.screenshot({path:`${out}/demo-fresh-server.png`,fullPage:true});
const initial={errors:[...errors],overlay:await page.locator('vite-error-overlay, #error-overlay').count()};
console.log('READY_FOR_WHITESPACE_EDIT');
let after=before;
for(let i=0;i<180 && after===before;i++){await page.waitForTimeout(500);after=await fs.readFile(source,'utf8');}
if(after===before) throw new Error('No source edit observed within 90 seconds');
await page.waitForTimeout(2500);
await page.screenshot({path:`${out}/demo-after-whitespace-refresh.png`,fullPage:true});
const result={whitespaceOnly:before.replace(/\s/g,'')===after.replace(/\s/g,''),initial,after:{errors,overlay:await page.locator('vite-error-overlay, #error-overlay').count()},consoleMessages};
await fs.writeFile(`${out}/demo-refresh.json`,JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
await browser.close();
