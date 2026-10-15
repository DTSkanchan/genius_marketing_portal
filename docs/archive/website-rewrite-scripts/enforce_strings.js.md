# Retired script: enforce_strings.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const data = {
  hero: {
    titlePrefix: "Transform Your ",
    titleHighlight: "HR Operations",
    titleSuffix: " with AI-Powered ERP",
    subtitle: "Unify your workforce, automate complex payroll compliance, and drive performance with a platform that adapts to your growth.",
    trust1: "SOC 2 Compliant",
    trust2: "99.9% Uptime SLA",
  },
  logos: { kicker: "Powering HR for 500+ Companies Worldwide" },
  banner: { title: "Empower your workforce to do their best work" },
  everythingYouNeed: {
    kicker: "Complete HR Suite",
    title: "Everything You Need to Manage Your Workforce",
    subtitle: "A unified platform built for speed, accuracy, and employee satisfaction.",
  },
  explore: {
    kicker: "Powered by AI",
    title: "Explore Our HRMS Modules"
  },
  whyChooseUs: {
    kicker: "Why Choose Us",
    title: "Built to Scale With You",
  },
  pricing: {
    kicker: "Simple, Transparent Pricing",
    title: "Choose the right plan for your team"
  }
};

const replaceStrings = (file) => {
  let content = fs.readFileSync(file, 'utf8');

  // Hero - Kaleido
  content = content.replace(/Transform Your <br \/>/g, '{HOME_CONTENT.hero.titlePrefix} <br />');
  // Hero - Human (Put your people first -> Transform Your)
  content = content.replace(/Put your people first, <br\/>/g, '{HOME_CONTENT.hero.titlePrefix} <br/>');
  content = content.replace(/we'll handle the rest\./g, '{HOME_CONTENT.hero.titleHighlight}</span> {HOME_CONTENT.hero.titleSuffix}');
  content = content.replace(/GeniusPayHR is the human-centered platform that automates payroll and compliance so you can focus on building a great culture\./g, '{HOME_CONTENT.hero.subtitle}');
  
  // Banner
  content = content.replace(/Empower your workforce to do their best work/g, '{HOME_CONTENT.banner.title}');
  content = content.replace(/Built for humans, <br\/>\s*<span className="italic font-light text-muted">powered by AI\.<\/span>/g, '{HOME_CONTENT.banner.title}');
  content = content.replace(/While our AI handles the complex calculations, compliance updates, and data entry, your team gets their time back to focus on strategy, culture, and growth\./g, '{HOME_CONTENT.everythingYouNeed.subtitle}'); // Human used this for banner text

  // Everything You Need
  content = content.replace(/Complete HR Suite/g, '{HOME_CONTENT.everythingYouNeed.kicker}');
  content = content.replace(/Everything You Need to Manage Your Workforce/g, '{HOME_CONTENT.everythingYouNeed.title}');
  content = content.replace(/A unified platform built for speed, accuracy, and employee satisfaction\./g, '{HOME_CONTENT.everythingYouNeed.subtitle}');
  
  content = content.replace(/Everything you need, <br\/>\s*<span className="italic font-light opacity-80">nothing you don't\.<\/span>/g, '{HOME_CONTENT.everythingYouNeed.title}');
  content = content.replace(/We've stripped away the complexity of legacy ERPs to bring you a beautifully simple platform that your team will actually love using\./g, '{HOME_CONTENT.everythingYouNeed.subtitle}');

  // Explore Modules
  content = content.replace(/Powered by AI/g, '{HOME_CONTENT.explore.kicker}');
  content = content.replace(/Explore Our HRMS Modules/g, '{HOME_CONTENT.explore.title}');
  content = content.replace(/The complete toolkit for modern HR teams/g, '{HOME_CONTENT.explore.title}'); // Human used this

  // Why Choose Us
  content = content.replace(/Why Choose Us/g, '{HOME_CONTENT.whyChooseUs.kicker}');
  content = content.replace(/Built to Scale With You/g, '{HOME_CONTENT.whyChooseUs.title}');
  content = content.replace(/Join thousands of high-growth companies that trust GeniusPayHR\./g, '');
  content = content.replace(/Empower your team to do their best work/g, '{HOME_CONTENT.whyChooseUs.title}');

  // Pricing
  content = content.replace(/Simple, Transparent Pricing/g, '{HOME_CONTENT.pricing.kicker}');
  content = content.replace(/Choose the right plan for your team/g, '{HOME_CONTENT.pricing.title}');
  
  content = content.replace(/Simple pricing, no surprises/g, '{HOME_CONTENT.pricing.title}');
  content = content.replace(/Pay only for what you need\. Switch to annual billing anytime to save 20%\./g, '');

  fs.writeFileSync(file, content);
}

replaceStrings('artifacts/selling-website/src/pages/HomeKaleido.tsx');
replaceStrings('artifacts/selling-website/src/pages/HomeHuman.tsx');
