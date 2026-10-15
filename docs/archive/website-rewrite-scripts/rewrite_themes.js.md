# Retired script: rewrite_themes.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

// We will fetch the contents of both files, and rewrite them to use the imported HOME_CONTENT.

// Kaleido
let kaleido = fs.readFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', 'utf8');

// Insert imports
kaleido = kaleido.replace(
  "import { toast } from 'sonner';",
  "import { toast } from 'sonner';\nimport { HOME_CONTENT, EXPLORE_MODULES, LOGOS } from '@/data/homeContent';"
);

// Remove the local constants
kaleido = kaleido.replace(/const LOGOS = \[.*?\];/s, '');
kaleido = kaleido.replace(/const EXPLORE_MODULES = \[.*?\];/s, '');

// Update Hero text
kaleido = kaleido.replace(
  /Transform Your <br \/>\s*<span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500">HR Operations<\/span>/,
  `{HOME_CONTENT.hero.titlePrefix} <br />\n            <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500">{HOME_CONTENT.hero.titleHighlight}</span>`
);
kaleido = kaleido.replace(
  /Unify your workforce, automate complex payroll compliance, and drive performance with a platform that adapts to your growth\./,
  `{HOME_CONTENT.hero.subtitle}`
);

// Update logos kicker
kaleido = kaleido.replace(
  /Powering HR for 500\+ Companies Worldwide/,
  `{HOME_CONTENT.logos.kicker}`
);

// Update stats
kaleido = kaleido.replace(
  /\{\[\s*\{\s*value:\s*'500\+',\s*label:\s*'Companies'\s*\},[\s\S]*?\]\.map/,
  `{HOME_CONTENT.stats.map`
);

// Update mid banner
kaleido = kaleido.replace(
  /Empower your workforce to do their best work/,
  `{HOME_CONTENT.banner.title}`
);

// Update Everything You Need
kaleido = kaleido.replace(
  /<div className="text-sm font-bold tracking-wider text-\[var\(--color-core-hr\)\] uppercase mb-4">Complete HR Suite<\/div>\s*<h2 className="font-display text-4xl md:text-5xl font-bold mb-6 text-foreground">Everything You Need to Manage Your Workforce<\/h2>\s*<p className="text-lg text-muted-foreground">A unified platform built for speed, accuracy, and employee satisfaction\.<\/p>/,
  `<div className="text-sm font-bold tracking-wider text-[var(--color-core-hr)] uppercase mb-4">{HOME_CONTENT.everythingYouNeed.kicker}</div>
            <h2 className="font-display text-4xl md:text-5xl font-bold mb-6 text-foreground">{HOME_CONTENT.everythingYouNeed.title}</h2>
            <p className="text-lg text-muted-foreground">{HOME_CONTENT.everythingYouNeed.subtitle}</p>`
);

kaleido = kaleido.replace(
  /\{\[\s*\{\s*title:\s*'Employee Management',[\s\S]*?\]\.map/,
  `{HOME_CONTENT.everythingYouNeed.modules.map`
);

// Explore
kaleido = kaleido.replace(
  /<div className="text-sm font-bold tracking-wider text-\[var\(--color-compliance\)\] uppercase mb-4">Powered by AI<\/div>\s*<h2 className="font-display text-4xl md:text-5xl font-bold text-foreground">Explore Our HRMS Modules<\/h2>/,
  `<div className="text-sm font-bold tracking-wider text-[var(--color-compliance)] uppercase mb-4">{HOME_CONTENT.explore.kicker}</div>
            <h2 className="font-display text-4xl md:text-5xl font-bold text-foreground">{HOME_CONTENT.explore.title}</h2>`
);

// Why choose us
kaleido = kaleido.replace(
  /<div className="text-sm font-bold tracking-wider text-\[var\(--color-recruitment\)\] uppercase mb-4">Why Choose Us<\/div>\s*<h2 className="font-display text-4xl md:text-5xl font-bold text-foreground">Built to Scale With You<\/h2>\s*<p className="text-lg text-muted-foreground mt-4">Join thousands of high-growth companies that trust GeniusPayHR\.<\/p>/,
  `<div className="text-sm font-bold tracking-wider text-[var(--color-recruitment)] uppercase mb-4">{HOME_CONTENT.whyChooseUs.kicker}</div>
            <h2 className="font-display text-4xl md:text-5xl font-bold text-foreground">{HOME_CONTENT.whyChooseUs.title}</h2>`
);

kaleido = kaleido.replace(
  /\{\[\s*\{\s*title:\s*'AI-Powered Automation',[\s\S]*?\]\.map/,
  `{HOME_CONTENT.whyChooseUs.items.map`
);

fs.writeFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', kaleido);


// Human
let human = fs.readFileSync('artifacts/selling-website/src/pages/HomeHuman.tsx', 'utf8');

human = human.replace(
  "import { toast } from 'sonner';",
  "import { toast } from 'sonner';\nimport { HOME_CONTENT, EXPLORE_MODULES, LOGOS } from '@/data/homeContent';"
);

human = human.replace(/const LOGOS = \[.*?\];/s, '');
human = human.replace(/const EXPLORE_MODULES = \[.*?\];/s, '');

// Hero
human = human.replace(
  /Put your people first, <br\/>\s*<span className="italic font-light opacity-90 text-\[var\(--color-core-hr\)\]">we'll handle the rest\.<\/span>/,
  `{HOME_CONTENT.hero.titlePrefix} <br/>
              <span className="italic font-light opacity-90 text-[var(--color-core-hr)]">{HOME_CONTENT.hero.titleHighlight}</span> {HOME_CONTENT.hero.titleSuffix}`
);
human = human.replace(
  /GeniusPayHR is the human-centered platform that automates payroll and compliance so you can focus on building a great culture\./,
  `{HOME_CONTENT.hero.subtitle}`
);

human = human.replace(
  /Trusted by forward-thinking teams/,
  `{HOME_CONTENT.logos.kicker}`
);

// Everything
human = human.replace(
  /Built for humans, powered by AI\./,
  `{HOME_CONTENT.everythingYouNeed.title}`
);

human = human.replace(
  /\{\[\s*\{\s*title:\s*'Employee Management',[\s\S]*?\]\.map/,
  `{HOME_CONTENT.everythingYouNeed.modules.map`
);

human = human.replace(
  /The complete toolkit for modern HR teams/,
  `{HOME_CONTENT.explore.title}`
);

human = human.replace(
  /Empower your team to do their best work/,
  `{HOME_CONTENT.whyChooseUs.title}`
);

human = human.replace(
  /\{\[\s*\{\s*title:\s*'AI-Powered Automation',[\s\S]*?\]\.map/,
  `{HOME_CONTENT.whyChooseUs.items.map`
);


fs.writeFileSync('artifacts/selling-website/src/pages/HomeHuman.tsx', human);
