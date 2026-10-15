# Retired script: fix_home.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const extractRegex = (pattern, content, replacement) => {
  return content.replace(pattern, replacement);
};

const homeStr = fs.readFileSync('artifacts/selling-website/src/pages/Home.tsx', 'utf8');

// We will just copy the entire `return (` from Home.tsx and adapt it for Kaleido and Human, 
// OR we can make a SharedHome component!
