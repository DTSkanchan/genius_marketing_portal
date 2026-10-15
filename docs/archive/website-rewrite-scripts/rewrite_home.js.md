# Retired script: rewrite_home.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

let home = fs.readFileSync('artifacts/selling-website/src/pages/Home.tsx', 'utf8');

home = home.replace(
  "import { toast } from 'sonner';",
  "import { toast } from 'sonner';\nimport { HOME_CONTENT, EXPLORE_MODULES, LOGOS } from '@/data/homeContent';"
);

home = home.replace(/const LOGOS = \[.*?\];/s, '');
home = home.replace(/const EXPLORE_MODULES = \[.*?\];/s, '');

home = home.replace(
  /Transform Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-\[var\(--color-core-hr\)\] via-\[var\(--color-compliance\)\] to-\[var\(--color-recruitment\)\]">HR Operations<\/span> with AI-Powered ERP/,
  `{HOME_CONTENT.hero.titlePrefix}<span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-core-hr)] via-[var(--color-compliance)] to-[var(--color-recruitment)]">{HOME_CONTENT.hero.titleHighlight}</span>{HOME_CONTENT.hero.titleSuffix}`
);
home = home.replace(
  /Unify your workforce, automate complex payroll compliance, and drive performance with a platform that adapts to your growth\./,
  `{HOME_CONTENT.hero.subtitle}`
);
home = home.replace(
  /Powering HR for 500\+ Companies Worldwide/,
  `{HOME_CONTENT.logos.kicker}`
);

home = home.replace(
  /\{\[\s*\{\s*title:\s*'Employee Management',[\s\S]*?\]\.map/,
  `{HOME_CONTENT.everythingYouNeed.modules.map`
);

home = home.replace(
  /\{\[\s*\{\s*title:\s*'AI-Powered Automation',[\s\S]*?\]\.map/,
  `{HOME_CONTENT.whyChooseUs.items.map`
);

fs.writeFileSync('artifacts/selling-website/src/pages/Home.tsx', home);
