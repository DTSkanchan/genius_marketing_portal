# Retired script: fix_icons.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const formPages = ['Demo.tsx', 'Trial.tsx', 'Contact.tsx'];

formPages.forEach(page => {
  const filePath = `artifacts/selling-website/src/pages/${page}`;
  if (!fs.existsSync(filePath)) return;
  
  let content = fs.readFileSync(filePath, 'utf8');

  // Fix left col icons
  content = content.replace(
    /className="w-12 h-12 rounded-2xl bg-white\/10 flex items-center justify-center shrink-0 backdrop-blur-md border border-white\/20"/g,
    `className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 backdrop-blur-md border", isHuman ? "bg-black/5 border-black/10" : "bg-white/10 border-white/20")}`
  );
  
  content = content.replace(
    /className="text-sm font-medium text-slate-300"/g,
    `className={cn("text-sm font-medium", isHuman ? "text-slate-600 dark:text-slate-400" : "text-slate-300")}`
  );

  fs.writeFileSync(filePath, content);
});

console.log("Icons updated!");
