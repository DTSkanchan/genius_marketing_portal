# Retired script: fix_kaleido_suffix.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');
let kaleido = fs.readFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', 'utf8');
kaleido = kaleido.replace(
  /<span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500">\{HOME_CONTENT.hero.titleHighlight\}<\/span>/,
  `<span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500">{HOME_CONTENT.hero.titleHighlight}</span>{HOME_CONTENT.hero.titleSuffix}`
);
fs.writeFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', kaleido);
