# Retired script: fix_forms.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const formPages = ['Demo.tsx', 'Trial.tsx', 'Contact.tsx'];

formPages.forEach(page => {
  const filePath = `artifacts/selling-website/src/pages/${page}`;
  if (!fs.existsSync(filePath)) return;
  
  let content = fs.readFileSync(filePath, 'utf8');

  // Fix hardcoded bg-slate-950 in the left column
  content = content.replace(
    /className="hidden lg:flex w-1\/2 bg-slate-950 text-white flex-col justify-between p-12 xl:p-20 relative overflow-hidden"/g,
    `className={cn("hidden lg:flex w-1/2 flex-col justify-between p-12 xl:p-20 relative overflow-hidden", isPrism ? "bg-slate-950 text-white border-r border-slate-800" : isHuman ? "bg-[#F9F7F4] dark:bg-slate-900 text-slate-900 dark:text-white" : "bg-slate-950 text-white")}`
  );
  
  // Fix text-slate-300 in the left column
  content = content.replace(
    /className="text-slate-300 text-lg mb-16 max-w-md leading-relaxed"/g,
    `className={cn("text-lg mb-16 max-w-md leading-relaxed", isHuman ? "text-slate-600 dark:text-slate-400" : "text-slate-300")}`
  );

  // Fix form container background
  content = content.replace(
    /className="w-full lg:w-1\/2 flex flex-col justify-center px-6 py-12 lg:px-20 xl:px-32 bg-white dark:bg-slate-950"/g,
    `className={cn("w-full lg:w-1/2 flex flex-col justify-center px-6 py-12 lg:px-20 xl:px-32", isPrism ? "bg-background" : isHuman ? "bg-card" : "bg-white dark:bg-slate-950")}`
  );
  
  content = content.replace(
    /className="w-full max-w-md mx-auto"/g,
    `className={cn("w-full mx-auto", isPrism ? "max-w-lg" : isHuman ? "max-w-md" : "max-w-md")}`
  );

  fs.writeFileSync(filePath, content);
});

// Checkout specific
const checkoutPath = 'artifacts/selling-website/src/pages/Checkout.tsx';
if (fs.existsSync(checkoutPath)) {
  let checkout = fs.readFileSync(checkoutPath, 'utf8');
  checkout = checkout.replace(
    /className="bg-muted min-h-screen pb-24"/g,
    `className={cn("min-h-screen pb-24", isPrism ? "bg-background" : isHuman ? "bg-[#F9F7F4] dark:bg-slate-900" : "bg-muted")}`
  );
  fs.writeFileSync(checkoutPath, checkout);
}

// Compare specific
const comparePath = 'artifacts/selling-website/src/pages/Compare.tsx';
if (fs.existsSync(comparePath)) {
  let compare = fs.readFileSync(comparePath, 'utf8');
  compare = compare.replace(
    /className="relative overflow-hidden bg-background pt-32 pb-24 border-b border-border"/g,
    `className={cn("relative overflow-hidden bg-background border-border", isPrism ? "pt-40 pb-20 border-b-4 border-b-primary/10" : isHuman ? "pt-32 pb-32 border-none" : "pt-32 pb-24 border-b")}`
  );
  fs.writeFileSync(comparePath, compare);
}

console.log("Form and layout backgrounds updated!");
