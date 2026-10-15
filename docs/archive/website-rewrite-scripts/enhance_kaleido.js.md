# Retired script: enhance_kaleido.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const pages = [
  'Modules.tsx',
  'Pricing.tsx',
  'Compare.tsx',
  'Resources.tsx',
  'Demo.tsx',
  'Trial.tsx',
  'Checkout.tsx',
  'Contact.tsx',
  'Legal.tsx'
];

pages.forEach(page => {
  const filePath = `artifacts/selling-website/src/pages/${page}`;
  if (!fs.existsSync(filePath)) return;
  
  let content = fs.readFileSync(filePath, 'utf8');

  // Enhance Kaleido cards
  content = content.replace(
    /isHuman \? "rounded-\[2rem\] border-0 bg-muted\/30" : "rounded-3xl border border-border"/g,
    `isHuman ? "rounded-[2rem] border-0 bg-muted/30" : "rounded-3xl border border-border shadow-2xl shadow-purple-500/5 hover:-translate-y-1 transition-transform bg-white/50 backdrop-blur-xl"`
  );

  content = content.replace(
    /isHuman \? "rounded-\[2\.5rem\] border-0 shadow-lg" : "rounded-3xl border border-border"/g,
    `isHuman ? "rounded-[2.5rem] border-0 shadow-lg" : "rounded-3xl border border-border shadow-2xl shadow-pink-500/10 hover:scale-[1.01] transition-transform"`
  );

  // Kaleido Hero wrappers
  content = content.replace(
    /isHuman \? "pt-32 pb-32 border-none" : "pt-32 pb-24 border-b"/g,
    `isHuman ? "pt-32 pb-32 border-none" : "pt-32 pb-24 border-b border-border bg-gradient-to-b from-purple-500/5 to-transparent"`
  );

  fs.writeFileSync(filePath, content);
});

console.log("Kaleido enhanced!");
