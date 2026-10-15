# Retired script: fix_home_files.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const kpiBand = `
      {/* 6. GRADIENT KPI BAND */}
      <section className="py-20 bg-gradient-to-r from-blue-600 via-purple-600 via-pink-500 to-orange-500 text-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 text-center">
            {HOME_CONTENT.kpi.map((kpi, i) => (
              <div key={i} className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20 transform md:-translate-y-6">
                <div className="text-5xl md:text-6xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-br from-white to-white/70 mb-4">{kpi.value}</div>
                <div className="text-lg font-medium text-white/90">{kpi.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
`;

const statsRow = `
      {/* 4. QUICK STATS ROW */}
      <section className="py-16 bg-muted">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center md:divide-x divide-slate-200">
            {HOME_CONTENT.stats.map((stat, i) => (
              <div key={i}>
                <div className="font-display text-4xl font-bold text-foreground mb-2">{stat.value}</div>
                <div className="text-muted-foreground font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
`;

// ==================== KALEIDO ====================
let kaleido = fs.readFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', 'utf8');

// Insert KPI Band after Banner
kaleido = kaleido.replace(
  /<\/section>\s*<section className="py-24 bg-muted">\s*<div className="container mx-auto px-4 md:px-6">\s*<div className="text-center max-w-3xl mx-auto mb-20">\s*<div className="text-sm font-bold tracking-widest text-purple-600 uppercase mb-4">\{HOME_CONTENT.everythingYouNeed.kicker\}/,
  `</section>\n${kpiBand}\n      <section className="py-24 bg-muted">\n        <div className="container mx-auto px-4 md:px-6">\n          <div className="text-center max-w-3xl mx-auto mb-20">\n            <div className="text-sm font-bold tracking-widest text-purple-600 uppercase mb-4">{HOME_CONTENT.everythingYouNeed.kicker}`
);

// Remove duplicate "Why Choose Us" and "Pricing" BEFORE section 10
// The real "Why Choose Us" in Kaleido was at line 270: `<section className="py-24 bg-slate-900 text-white"> ... Built to Scale With You`
// The real "Pricing" in Kaleido was at line 292: `<section className="py-24 bg-white"> ... Simple, Transparent Pricing`
// And then at line 343 there is the appended duplicate `Why Choose Us` and `Difference` and `Pricing`.
// Wait, the easiest way to remove the DUPLICATES is to replace everything from the END of the real "Explore Modules" up to "Difference" with the proper sequence.
// Actually, Kaleido has a gorgeous dark mode "Why Choose Us" and a beautiful custom Pricing layout.
// So I should KEEP Kaleido's custom Why Choose Us and Pricing, and REMOVE the appended ones!
// The appended ones start at ` <section className="py-24 bg-muted"> ... Why Choose Us` and go to `<section className="py-24 bg-white"> ... PRICING`.
// BUT WAIT! The prompt said "same section inventory, ... prices from the same API ...".
// The Difference section is section 10.
kaleido = kaleido.replace(
  /<section className="py-24 bg-muted">\s*<div className="container mx-auto px-4 md:px-6">\s*<div className="text-center max-w-3xl mx-auto mb-16">\s*<div className="text-sm font-bold tracking-wider text-\[var\(--color-recruitment\)\] uppercase mb-4">\{HOME_CONTENT.whyChooseUs.kicker\}[\s\S]*?{HOME_CONTENT.whyChooseUs.items.map[\s\S]*?<\/section>\s*\{\/\* 10 & 11\. THE GENIUSPAYHR DIFFERENCE \+ STAT STRIP \*\/\}/,
  `{/* 10 & 11. THE GENIUSPAYHR DIFFERENCE + STAT STRIP */}`
);

// We also need to remove the appended Pricing (sec 12) from Kaleido, because Kaleido already has Pricing!
kaleido = kaleido.replace(
  /\{\/\* 12\. PRICING \*\/\}[\s\S]*?<\/section>\s*\{\/\* 13\. FAQ ACCORDION \*\/\}/,
  `{/* 13. FAQ ACCORDION */}`
);

fs.writeFileSync('artifacts/selling-website/src/pages/HomeKaleido.tsx', kaleido);

// ==================== HUMAN ====================
let human = fs.readFileSync('artifacts/selling-website/src/pages/HomeHuman.tsx', 'utf8');

// 1. Insert Stats Row after Logos
human = human.replace(
  /<\/section>\s*\{\/\* EVERYTHING YOU NEED \*\/\}/,
  `</section>\n${statsRow}\n      {/* EVERYTHING YOU NEED */}`
);

// 2. Insert KPI Band after Mid-page Banner
human = human.replace(
  /<\/section>\s*\{\/\* MODULES DEEP DIVE \*\/\}/,
  `</section>\n${kpiBand}\n      {/* MODULES DEEP DIVE */}`
);

// 3. Fix "Everything You Need" to map over HOME_CONTENT instead of the hardcoded 4 items
human = human.replace(
  /\{\[\s*\{\s*title:\s*'Core HR',[\s\S]*?\]\.map\(\(mod, i\) => \(/,
  `{HOME_CONTENT.everythingYouNeed.modules.map((mod, i) => (`
);
// Inside the map, human used `mod.desc`. But HOME_CONTENT uses `mod.desc`? No, it doesn't have a desc in everythingYouNeed.modules. wait.
// In HOME_CONTENT.everythingYouNeed.modules, it is just title, icon, color, bg. The desc in Home is hardcoded inside the loop: "Automate and streamline your daily operations with AI."
// So I will change mod.desc to that string.
human = human.replace(
  /<p className="text-muted-foreground font-sans font-light leading-relaxed">\{mod\.desc\}<\/p>/,
  `<p className="text-muted-foreground font-sans font-light leading-relaxed">Automate and streamline your daily operations with AI.</p>`
);

// 4. Fix Pricing to slice(0, 3) instead of slice(0, 2), and fix the grid
human = human.replace(
  /packages\?\.filter\(p => p\.isPubliclyListed\)\.slice\(0, 2\)/,
  `packages?.filter(p => p.isPubliclyListed).slice(0, 3)`
);
human = human.replace(
  /<div className="grid md:grid-cols-2 gap-8 text-left">/,
  `<div className="grid md:grid-cols-3 gap-8 text-left">`
);

// 5. Remove appended Duplicate Why Choose Us
human = human.replace(
  /<section className="py-24 bg-muted">\s*<div className="container mx-auto px-4 md:px-6">\s*<div className="text-center max-w-3xl mx-auto mb-16">\s*<div className="text-sm font-bold tracking-wider text-\[var\(--color-recruitment\)\] uppercase mb-4">\{HOME_CONTENT.whyChooseUs.kicker\}[\s\S]*?{HOME_CONTENT.whyChooseUs.items.map[\s\S]*?<\/section>\s*\{\/\* 10 & 11\. THE GENIUSPAYHR DIFFERENCE \+ STAT STRIP \*\/\}/,
  `{/* 10 & 11. THE GENIUSPAYHR DIFFERENCE + STAT STRIP */}`
);

// 6. We also need to remove the appended Pricing from Human, since Human has "Pricing Preview"!
human = human.replace(
  /\{\/\* 12\. PRICING \*\/\}[\s\S]*?<\/section>\s*\{\/\* 13\. FAQ ACCORDION \*\/\}/,
  `{/* 13. FAQ ACCORDION */}`
);


fs.writeFileSync('artifacts/selling-website/src/pages/HomeHuman.tsx', human);

