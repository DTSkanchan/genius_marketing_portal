# Retired script: append_sections.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

let homeContent = fs.readFileSync('artifacts/selling-website/src/pages/Home.tsx', 'utf8');

// The marker for where to start copying from Home.tsx is "10 & 11"
const splitIndex = homeContent.indexOf('THE GENIUSPAYHR DIFFERENCE + STAT STRIP');
if(splitIndex === -1) throw new Error("Could not find split point");

// We want to grab everything from the <section> before that comment
const sectionStart = homeContent.lastIndexOf('<section', splitIndex);
const sectionEnd = homeContent.lastIndexOf('</AppLayout>');
const restOfContent = homeContent.substring(sectionStart, sectionEnd);

// For Kaleido
let kaleidoContent = fs.readFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', 'utf8');
const kaleidoEnd = kaleidoContent.lastIndexOf('</AppLayout>');
let newKaleido = kaleidoContent.substring(0, kaleidoEnd) + restOfContent + '\n    </AppLayout>\n  );\n}\n';
fs.writeFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', newKaleido);

// For Human
let humanContent = fs.readFileSync('artifacts/selling-website/src/pages/HomeHuman.tsx', 'utf8');
const humanEnd = humanContent.lastIndexOf('</AppLayout>');
let newHuman = humanContent.substring(0, humanEnd) + restOfContent + '\n    </AppLayout>\n  );\n}\n';
fs.writeFileSync('artifacts/selling-website/src/pages/HomeHuman.tsx', newHuman);
