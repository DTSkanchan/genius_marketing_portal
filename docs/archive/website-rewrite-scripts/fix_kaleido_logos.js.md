# Retired script: fix_kaleido_logos.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');
let kaleido = fs.readFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', 'utf8');
kaleido = kaleido.replace(/LOGOS\.slice\(0, 4\)\.map/g, 'LOGOS.map');
fs.writeFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', kaleido);
