# Retired script: fix_home_content.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');
let content = fs.readFileSync('artifacts/selling-website/src/data/homeContent.ts', 'utf8');

const pricingStr = `,
  pricing: {
    kicker: "Simple, Transparent Pricing",
    title: "Choose the right plan for your team"
  }
};`;

content = content.replace(/\n\};\s*$/, pricingStr);
fs.writeFileSync('artifacts/selling-website/src/data/homeContent.ts', content);
