# Retired script: fix_module_cards.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const path = 'artifacts/selling-website/src/pages/Modules.tsx';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(
  /className="bg-card rounded-3xl border border-border shadow-sm flex flex-col relative overflow-hidden group hover:shadow-xl transition-shadow"/g,
  `className={cn("bg-card flex flex-col relative overflow-hidden group transition-all", isPrism ? "rounded-none border border-b-4 shadow-sm hover:-translate-y-0.5" : isHuman ? "rounded-[2.5rem] border-0 bg-muted/40 shadow-md hover:shadow-xl" : "rounded-3xl border border-border shadow-sm hover:shadow-2xl hover:-translate-y-1 bg-white/60 backdrop-blur-md")}`
);

fs.writeFileSync(path, content);
console.log("Module cards fixed!");
