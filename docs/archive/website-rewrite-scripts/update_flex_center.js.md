# Retired script: update_flex_center.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const pages = [
  'Modules.tsx',
  'Pricing.tsx',
  'Compare.tsx',
  'Resources.tsx',
  'Demo.tsx',
  'Trial.tsx',
  'Checkout.tsx',
  'Contact.tsx',
  'Privacy.tsx',
  'Terms.tsx'
];

pages.forEach(page => {
  const filePath = `artifacts/selling-website/src/pages/${page}`;
  if (!fs.existsSync(filePath)) return;
  
  let content = fs.readFileSync(filePath, 'utf8');

  // Fix button container alignment
  content = content.replace(
    /className="flex flex-col sm:flex-row gap-4 w-full justify-center max-w-md"/g,
    `className={cn("flex flex-col sm:flex-row gap-4 w-full max-w-md", isPrism ? "justify-start" : "justify-center")}`
  );

  // General text center replacements for generic sections
  content = content.replace(
    /className="text-center max-w-3xl mx-auto mb-16"/g,
    `className={cn("max-w-3xl mb-16", isPrism ? "text-left" : "text-center mx-auto")}`
  );

  content = content.replace(
    /className="text-center max-w-2xl mx-auto mb-12"/g,
    `className={cn("max-w-2xl mb-12", isPrism ? "text-left" : "text-center mx-auto")}`
  );

  content = content.replace(
    /className="text-center mb-16"/g,
    `className={cn("mb-16", isPrism ? "text-left" : "text-center")}`
  );

  // Cards layout logic 
  // e.g. <div className="bg-card rounded-3xl p-8 border border-border shadow-sm">
  content = content.replace(
    /className="bg-card rounded-3xl p-8 border border-border shadow-sm(.*)"/g,
    `className={cn("bg-card p-8 shadow-sm", isPrism ? "rounded-none border-b border-r" : isHuman ? "rounded-[2rem] border-0 bg-muted/30" : "rounded-3xl border border-border", "$1")}`
  );
  
  content = content.replace(
    /className="bg-white dark:bg-slate-950 rounded-3xl p-8 border border-border shadow-sm(.*)"/g,
    `className={cn("bg-card p-8 shadow-sm", isPrism ? "rounded-xl border border-border" : isHuman ? "rounded-[2rem] border-0 bg-muted/30" : "rounded-3xl border border-border", "$1")}`
  );

  content = content.replace(
    /className="bg-muted rounded-3xl p-10(.*)"/g,
    `className={cn("bg-muted p-10", isPrism ? "rounded-none border-t-4 border-t-primary" : isHuman ? "rounded-[2.5rem]" : "rounded-3xl", "$1")}`
  );

  fs.writeFileSync(filePath, content);
});

console.log("Flex and card geometry updated!");
