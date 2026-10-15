# Retired script: fix_contact_3.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const contactPath = 'artifacts/selling-website/src/pages/Contact.tsx';
let content = fs.readFileSync(contactPath, 'utf8');

content = content.replace(/duration-300">/g, 'duration-300")} >');

// Also the bottom bracket mismatch
// line 166:
// Error: TS17002: Expected corresponding JSX closing tag...
// Let's see what's around line 166
fs.writeFileSync(contactPath, content);
