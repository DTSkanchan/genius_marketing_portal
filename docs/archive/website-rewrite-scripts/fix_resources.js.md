# Retired script: fix_resources.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const filePath = 'artifacts/selling-website/src/pages/Resources.tsx';
if (fs.existsSync(filePath)) {
  let content = fs.readFileSync(filePath, 'utf8');

  // Insert useTheme
  if (!content.includes('useTheme')) {
    content = content.replace("import { cn }", "import { useTheme } from '@/components/ThemeProvider';\nimport { cn }");
  }
  
  const functionMatch = content.match(/export default function [A-Za-z]+\(\) \{/);
  if (functionMatch && !content.includes("const { theme } = useTheme();")) {
    const hookCode = `\n  const { theme } = useTheme();\n  const isKaleido = theme === 'kaleido';\n  const isHuman = theme === 'human';\n  const isPrism = theme === 'prism';\n`;
    content = content.replace(functionMatch[0], functionMatch[0] + hookCode);
  }

  // Hero backgrounds
  content = content.replace(
    /className="relative overflow-hidden bg-slate-950 pt-32 pb-32 border-b border-border text-white"/g,
    `className={cn("relative overflow-hidden pt-32 pb-32 border-border", isPrism ? "bg-background text-foreground border-b-4 border-b-primary/10" : isHuman ? "bg-[#F9F7F4] dark:bg-slate-900 text-slate-900 dark:text-white border-none" : "bg-slate-950 text-white border-b")}`
  );

  content = content.replace(
    /className="container mx-auto px-4 text-center max-w-4xl relative z-10"/g,
    `className={cn("container mx-auto px-4 relative z-10", isPrism ? "text-left max-w-7xl" : "text-center max-w-4xl")}`
  );
  
  content = content.replace(
    /className="font-display text-5xl md:text-7xl font-extrabold mb-8 leading-\[1\.1\]"/g,
    `className={cn("font-display font-extrabold mb-8 leading-[1.1]", isPrism ? "text-5xl md:text-6xl tracking-tight" : isHuman ? "text-5xl md:text-7xl tracking-normal" : "text-5xl md:text-7xl tracking-tight")}`
  );

  content = content.replace(
    /className="text-slate-300 text-lg md:text-2xl max-w-3xl mx-auto leading-relaxed"/g,
    `className={cn("text-lg md:text-2xl leading-relaxed", isPrism ? "text-muted-foreground max-w-2xl mx-0" : isHuman ? "text-slate-600 dark:text-slate-400 max-w-3xl mx-auto" : "text-slate-300 max-w-3xl mx-auto")}`
  );

  content = content.replace(
    /className="grid lg:grid-cols-2 gap-8"/g,
    `className={cn("grid gap-8", isPrism ? "lg:grid-cols-3" : isHuman ? "lg:grid-cols-2 max-w-5xl mx-auto gap-12" : "lg:grid-cols-2")}`
  );

  content = content.replace(
    /className="bg-card border border-border rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row gap-8 hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 group"/g,
    `className={cn("bg-card p-6 sm:p-8 flex gap-8 transition-all duration-300 group hover:-translate-y-1", isPrism ? "flex-col rounded-none border border-l-4 border-l-primary hover:shadow-lg" : isHuman ? "flex-col md:flex-row rounded-[2.5rem] border-0 bg-muted/40 backdrop-blur-md hover:shadow-xl" : "flex-col md:flex-row border border-border rounded-3xl hover:shadow-2xl")}`
  );
  
  content = content.replace(
    /className={cn\("w-full md:w-56 h-56 rounded-3xl bg-gradient-to-br p-6 flex flex-col justify-between shrink-0 relative overflow-hidden", res.color\)}/g,
    `className={cn("w-full h-56 bg-gradient-to-br p-6 flex flex-col justify-between shrink-0 relative overflow-hidden", res.color, isPrism ? "rounded-none md:w-full" : isHuman ? "rounded-3xl md:w-64" : "rounded-3xl md:w-56")}`
  );

  fs.writeFileSync(filePath, content);
  console.log("Resources page updated!");
}
