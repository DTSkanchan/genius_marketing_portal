const fs = require('fs');
let human = fs.readFileSync('artifacts/selling-website/src/pages/HomeHuman.tsx', 'utf8');
human = human.replace(/LOGOS\.slice\(0, 4\)\.map/g, 'LOGOS.map');
fs.writeFileSync('artifacts/selling-website/src/pages/HomeHuman.tsx', human);
