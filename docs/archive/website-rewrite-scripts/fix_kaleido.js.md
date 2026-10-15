# Retired script: fix_kaleido.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

let content = fs.readFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', 'utf8');

// Add import
content = content.replace(
  "import { useGetPackages, useCreateLead } from '@workspace/api-client-react';",
  "import { useGetPackages, useCreateLead } from '@workspace/api-client-react';\nimport { HOME_CONTENT, EXPLORE_MODULES, LOGOS } from '@/data/homeContent';"
);

// Remove the local LOGOS and EXPLORE_MODULES
content = content.replace(/const LOGOS = \[.*?\];/s, '');
content = content.replace(/const EXPLORE_MODULES = \[.*?\];/s, '');

// Hero
content = content.replace(/AI-Powered ERP/g, HOME_CONTENT.hero.titleSuffix.trim().replace(' with ', ''));
content = content.replace(/Transform Your <br \/>/g, `{HOME_CONTENT.hero.titlePrefix} <br />`);
content = content.replace(/<span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500">HR Operations<\/span>/g, `<span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500">{HOME_CONTENT.hero.titleHighlight}</span>`);
content = content.replace(/Unify your workforce.*?growth\./g, `{HOME_CONTENT.hero.subtitle}`);

// Powering HR for 500+ ...
content = content.replace(/Powering HR for 500\+ Companies Worldwide/g, `{HOME_CONTENT.logos.kicker}`);

// Stats
content = content.replace(/\{\[\s*\{\s*value:\s*'500\+',\s*label:\s*'Companies'\s*\},[\s\S]*?\]/s, '{HOME_CONTENT.stats');

// Mid banner
content = content.replace(/Empower your workforce/g, '{HOME_CONTENT.banner.title}');

// Everything you need
content = content.replace(/Complete HR Suite/g, '{HOME_CONTENT.everythingYouNeed.kicker}');
content = content.replace(/Everything You Need to Manage Your Workforce/g, '{HOME_CONTENT.everythingYouNeed.title}');
content = content.replace(/A unified platform built for speed, accuracy, and employee satisfaction\./g, '{HOME_CONTENT.everythingYouNeed.subtitle}');
content = content.replace(/\{\[\s*\{\s*title:\s*'Employee Management'[\s\S]*?\]/s, '{HOME_CONTENT.everythingYouNeed.modules');

// Explore
content = content.replace(/Powered by AI/g, '{HOME_CONTENT.explore.kicker}');
content = content.replace(/Explore Our HRMS Modules/g, '{HOME_CONTENT.explore.title}');

// Why choose us
content = content.replace(/Built to Scale With You/g, '{HOME_CONTENT.whyChooseUs.title}');
content = content.replace(/Join thousands of high-growth companies that trust GeniusPayHR\./g, '{HOME_CONTENT.whyChooseUs.kicker}');
content = content.replace(/\{\[\s*\{\s*title:\s*'AI-Powered Automation'[\s\S]*?\]/s, '{HOME_CONTENT.whyChooseUs.items');

fs.writeFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', content);
