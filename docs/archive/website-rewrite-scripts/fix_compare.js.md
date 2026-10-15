# Retired script: fix_compare.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const comparePath = 'artifacts/selling-website/src/pages/Compare.tsx';
if (fs.existsSync(comparePath)) {
  let content = fs.readFileSync(comparePath, 'utf8');

  content = content.replace(
    /className="bg-card rounded-3xl border border-border shadow-xl overflow-hidden relative z-10"/g,
    `className={cn("bg-card overflow-hidden relative z-10", isPrism ? "rounded-none border-y border-border" : isHuman ? "rounded-[3rem] border-0 shadow-2xl" : "rounded-3xl border border-border shadow-2xl shadow-cyan-500/10")}`
  );

  content = content.replace(
    /className="bg-muted py-24 pb-32 overflow-x-auto relative"/g,
    `className={cn("py-24 pb-32 overflow-x-auto relative", isPrism ? "bg-background border-t border-border" : isHuman ? "bg-[#F9F7F4] dark:bg-slate-900" : "bg-muted")}`
  );

  fs.writeFileSync(comparePath, content);
}
console.log("Compare fixed!");
