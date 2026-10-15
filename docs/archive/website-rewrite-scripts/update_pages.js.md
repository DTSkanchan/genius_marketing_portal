# Retired script: update_pages.js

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

  // Add import
  if (!content.includes('useTheme')) {
    content = content.replace("import { cn }", "import { useTheme } from '@/components/ThemeProvider';\nimport { cn }");
  }
  
  // Inject hooks
  const functionMatch = content.match(/export default function [A-Za-z]+\(\) \{/);
  if (functionMatch) {
    const hookCode = `\n  const { theme } = useTheme();\n  const isKaleido = theme === 'kaleido';\n  const isHuman = theme === 'human';\n  const isPrism = theme === 'prism';\n`;
    if (!content.includes("const { theme } = useTheme();")) {
      content = content.replace(functionMatch[0], functionMatch[0] + hookCode);
    }
  }

  // Common replacements for Hero sections across inner pages
  // Container match (flex col center)
  content = content.replace(
    /<div className="container mx-auto px-4 md:px-6 relative z-10 flex flex-col items-center text-center">/g,
    `<div className={cn("container mx-auto px-4 md:px-6 relative z-10 flex flex-col", isPrism ? "items-start text-left max-w-7xl" : "items-center text-center", isHuman && "max-w-4xl")}>`
  );
  
  content = content.replace(
    /<div className="container mx-auto px-4 md:px-6 text-center max-w-4xl relative z-10">/g,
    `<div className={cn("container mx-auto px-4 md:px-6 relative z-10 flex flex-col", isPrism ? "items-start text-left max-w-7xl" : "items-center text-center max-w-4xl")}>`
  );

  content = content.replace(
    /<div className="container mx-auto px-4 md:px-6 text-center max-w-3xl relative z-10">/g,
    `<div className={cn("container mx-auto px-4 md:px-6 relative z-10 flex flex-col", isPrism ? "items-start text-left max-w-7xl" : "items-center text-center max-w-3xl")}>`
  );

  content = content.replace(
    /<div className="container mx-auto px-4 md:px-6 relative z-10">/g,
    `<div className={cn("container mx-auto px-4 md:px-6 relative z-10", isPrism ? "max-w-7xl" : "max-w-5xl")}>`
  );

  // General layout for cards (e.g., pricing cards, module cards)
  content = content.replace(
    /className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto"/g,
    `className={cn("grid gap-8 mx-auto", isPrism ? "md:grid-cols-3 max-w-7xl" : isHuman ? "md:grid-cols-2 lg:grid-cols-3 max-w-5xl" : "md:grid-cols-3 max-w-6xl")}`
  );

  content = content.replace(
    /className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto items-end"/g,
    `className={cn("grid gap-8 mx-auto items-end", isPrism ? "md:grid-cols-3 max-w-7xl" : isHuman ? "md:grid-cols-3 max-w-5xl" : "md:grid-cols-3 max-w-6xl")}`
  );

  // Compare table
  content = content.replace(
    /<div className="overflow-x-auto">/g,
    `<div className={cn("overflow-x-auto rounded-xl", isPrism ? "border border-border shadow-sm" : isKaleido ? "shadow-2xl shadow-purple-500/10" : "")}>`
  );

  fs.writeFileSync(filePath, content);
});

console.log("Pages updated!");
