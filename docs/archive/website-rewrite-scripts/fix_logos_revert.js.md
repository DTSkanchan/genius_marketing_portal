# Retired script: fix_logos_revert.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

['artifacts/selling-website/src/pages/HomeKaleido.tsx', 'artifacts/selling-website/src/pages/HomeHuman.tsx'].forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  // the second occurrence of LOGOS.map is in testimonials.
  // Actually, we can just replace `<div className="flex flex-wrap justify-center items-center gap-8 mt-12 opacity-50 grayscale">\n              {LOGOS.map`
  // with slice(0, 4)
  content = content.replace(
    /<div className="flex flex-wrap justify-center items-center gap-8 mt-12 opacity-50 grayscale">\s*\{LOGOS\.map/g,
    `<div className="flex flex-wrap justify-center items-center gap-8 mt-12 opacity-50 grayscale">\n              {LOGOS.slice(0, 4).map`
  );
  fs.writeFileSync(file, content);
});
