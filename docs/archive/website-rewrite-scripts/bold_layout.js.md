# Retired script: bold_layout.js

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

  // Hero section container (pt-32 pb-24 border-b border-border)
  content = content.replace(
    /className="relative overflow-hidden bg-background pt-32 pb-24 border-b border-border"/g,
    `className={cn("relative overflow-hidden bg-background border-border", isPrism ? "pt-40 pb-20 border-b-4 border-b-primary/10" : isHuman ? "pt-32 pb-32 border-none" : "pt-32 pb-24 border-b")}`
  );

  // Hero content max width and alignment
  // Already replaced previously to `className={cn("container mx-auto px-4 md:px-6 relative z-10 flex flex-col", isPrism ? "items-start text-left max-w-7xl" : "items-center text-center max-w-4xl")}`
  // Let's make them more distinct
  content = content.replace(
    /isPrism \? "items-start text-left max-w-7xl" : "items-center text-center max-w-4xl"/g,
    `isPrism ? "items-start text-left max-w-[1200px] border-l-4 border-primary pl-8" : isHuman ? "items-center text-center max-w-[800px] gap-6" : "items-center text-center max-w-5xl"`
  );
  
  content = content.replace(
    /isPrism \? "items-start text-left max-w-7xl" : "items-center text-center max-w-3xl"/g,
    `isPrism ? "items-start text-left max-w-[1200px] border-l-4 border-primary pl-8" : isHuman ? "items-center text-center max-w-[800px] gap-6" : "items-center text-center max-w-3xl"`
  );
  
  content = content.replace(
    /isPrism \? "items-start text-left max-w-7xl" : "items-center text-center", isHuman && "max-w-4xl"/g,
    `isPrism ? "items-start text-left max-w-[1200px] border-l-4 border-primary pl-8" : "items-center text-center", isHuman ? "max-w-[800px] gap-6" : "max-w-5xl"`
  );

  // Typography scaling for hero headings
  content = content.replace(
    /className="font-display text-5xl md:text-7xl font-extrabold mb-8 text-foreground leading-\[1\.1\]"/g,
    `className={cn("font-display font-extrabold mb-8 text-foreground leading-[1.1]", isPrism ? "text-5xl md:text-6xl tracking-tight" : isHuman ? "text-5xl md:text-7xl tracking-normal" : "text-5xl md:text-7xl tracking-tight")}`
  );
  content = content.replace(
    /className="font-display text-5xl md:text-7xl font-extrabold mb-8 text-foreground max-w-5xl leading-\[1\.1\]"/g,
    `className={cn("font-display font-extrabold mb-8 text-foreground leading-[1.1]", isPrism ? "text-5xl md:text-6xl tracking-tight max-w-4xl" : isHuman ? "text-5xl md:text-7xl tracking-normal max-w-3xl mx-auto" : "text-5xl md:text-7xl tracking-tight max-w-5xl")}`
  );

  // Form wrappers (Demo, Trial, Contact)
  // E.g. <div className="bg-card rounded-3xl p-8 border border-border shadow-xl">
  content = content.replace(
    /className="bg-card rounded-3xl p-8 border border-border shadow-xl"/g,
    `className={cn("bg-card p-8 shadow-xl", isPrism ? "rounded-none border-t-8 border-t-primary border-l border-r border-b border-border" : isHuman ? "rounded-[2rem] border-0 bg-muted/40 backdrop-blur-md" : "rounded-3xl border border-border")}`
  );
  
  content = content.replace(
    /className="bg-white dark:bg-slate-950 rounded-3xl p-8 sm:p-12 shadow-2xl border border-border relative z-10"/g,
    `className={cn("bg-card p-8 sm:p-12 shadow-2xl relative z-10", isPrism ? "rounded-none border-t-8 border-t-primary border-x border-b border-border" : isHuman ? "rounded-[2.5rem] border-0 shadow-lg" : "rounded-3xl border border-border")}`
  );

  // Backgrounds of inner sections
  content = content.replace(
    /className="py-24 bg-muted"/g,
    `className={cn("py-24", isPrism ? "bg-background border-t border-border" : isHuman ? "bg-[#F9F7F4] dark:bg-slate-900" : "bg-muted")}`
  );
  content = content.replace(
    /className="bg-muted py-24 pb-32"/g,
    `className={cn("py-24 pb-32", isPrism ? "bg-background border-t border-border" : isHuman ? "bg-[#F9F7F4] dark:bg-slate-900" : "bg-muted")}`
  );

  fs.writeFileSync(filePath, content);
});

console.log("Bold layout classes applied!");
