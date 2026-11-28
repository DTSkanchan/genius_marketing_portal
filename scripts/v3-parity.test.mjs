import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const frontend='artifacts/selling-website';
const read=file=>fs.readFileSync(file,'utf8');

test('all reference CSS copies stay byte-identical',()=>{
  for(const file of ['style.css','modules.css','pricing.css','bookdemo.css','customerportal.css','CustomerPortalDashboard.css']){
    assert.equal(read(`${frontend}/src/styles/v3/original/${file}`),read(`design-reference/genius-v3/assets/css/${file}`),file);
  }
});

test('generated header variants preserve each source navigation list and order',()=>{
  const generated=read(`${frontend}/src/components/v3/HeaderV3.tsx`);
  for(const [variant,file] of Object.entries({home:'index.html',modules:'modules.html',pricing:'pricing.html',demo:'BookDemo.html'})){
    const source=read(`design-reference/genius-v3/${file}`).split('</header>')[0];
    const expected=[...source.matchAll(/class="nav-link[^"]*"[^>]*>([^<]+)<\/a>/g)].map(m=>m[1]);
    const block=generated.split(`case "${variant}":`)[1].split(/case "|return null;/)[0];
    const actual=[...block.matchAll(/active === "([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(actual,expected,variant);
  }
});

test('Demo booking hooks cannot shift tracking hook slots in the generated page',()=>{
  const demo=read(`${frontend}/src/pages/v3/DemoV3.tsx`);
  assert.match(demo,/<DemoRuntime rootRef=\{rootRef\}/);
  assert.doesNotMatch(demo,/useDemoV3Runtime\(/);
  assert.match(demo,/\/\/ @refresh reset/);
});

test('scope resets exclude SVG geometry and paint presentation attributes',()=>{
  for(const file of ['v3-reset.css','portal-additions.css']){
    assert.match(read(`${frontend}/src/styles/v3/${file}`),/:not\(svg, svg \*\)/);
  }
});

test('portal routes keep the standalone layout boundary',()=>{
  const layout=read(`${frontend}/src/pages/portal/PortalLayout.tsx`);
  assert.doesNotMatch(layout,/AppLayout|HeaderV3|FooterV3|lucide/);
  const portal=read(`${frontend}/src/pages/v3/PortalDashboardV3.tsx`);
  assert.doesNotMatch(portal,/HeaderV3|FooterV3|lucide|Browser-only prototype|Reset demo data/);
  const login=read(`${frontend}/src/pages/v3/PortalLoginV3.tsx`);
  assert.match(login,/HeaderV3/);
  assert.doesNotMatch(login,/FooterV3|Browser-only prototype|Reset demo data/);
});
