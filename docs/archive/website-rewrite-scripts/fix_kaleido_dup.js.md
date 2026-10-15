# Retired script: fix_kaleido_dup.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

let kaleido = fs.readFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', 'utf8');

kaleido = kaleido.replace(
  /<section className="py-24 bg-muted">\s*<div className="container mx-auto px-4 md:px-6">\s*<div className="text-center max-w-3xl mx-auto mb-16">\s*<div className="text-sm font-bold tracking-wider text-\[var\(--color-recruitment\)\] uppercase mb-4">\{HOME_CONTENT\.whyChooseUs\.kicker\}[\s\S]*?<\/section>\s*\{\/\* 10 & 11\. THE GENIUSPAYHR DIFFERENCE \+ STAT STRIP \*\/\}/,
  `{/* 10 & 11. THE GENIUSPAYHR DIFFERENCE + STAT STRIP */}`
);

fs.writeFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', kaleido);
