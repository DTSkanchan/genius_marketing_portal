const fs = require('fs');
let kaleido = fs.readFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', 'utf8');
kaleido = kaleido.replace(/LOGOS\.slice\(0, 4\)\.map/g, 'LOGOS.map');
fs.writeFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', kaleido);
