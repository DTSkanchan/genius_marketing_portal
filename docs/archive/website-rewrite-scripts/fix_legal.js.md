# Retired script: fix_legal.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const filePath = 'artifacts/selling-website/src/pages/Legal.tsx';
if (fs.existsSync(filePath)) {
  let content = fs.readFileSync(filePath, 'utf8');

  // Add import and hooks
  if (!content.includes('useTheme')) {
    content = content.replace("import { cn }", "import { useTheme } from '@/components/ThemeProvider';\nimport { cn }");
  }
  
  const functionMatch = content.match(/export default function [A-Za-z]+\(\) \{/);
  if (functionMatch) {
    const hookCode = `\n  const { theme } = useTheme();\n  const isKaleido = theme === 'kaleido';\n  const isHuman = theme === 'human';\n  const isPrism = theme === 'prism';\n`;
    if (!content.includes("const { theme } = useTheme();")) {
      content = content.replace(functionMatch[0], functionMatch[0] + hookCode);
    }
  }

  // Structure
  content = content.replace(
    /className="relative overflow-hidden bg-background pt-32 pb-24 border-b border-border"/g,
    `className={cn("relative overflow-hidden bg-background border-border", isPrism ? "pt-40 pb-20 border-b-4 border-b-primary/10" : isHuman ? "pt-32 pb-32 border-none" : "pt-32 pb-24 border-b")}`
  );

  content = content.replace(
    /className="container mx-auto px-4 md:px-6 relative z-10 flex flex-col items-center text-center"/g,
    `className={cn("container mx-auto px-4 md:px-6 relative z-10 flex flex-col", isPrism ? "items-start text-left max-w-[1200px] border-l-4 border-primary pl-8" : "items-center text-center", isHuman ? "max-w-[800px] gap-6" : "max-w-5xl")}`
  );

  content = content.replace(
    /className="container mx-auto px-4 md:px-6 py-24"/g,
    `className={cn("container mx-auto px-4 md:px-6 py-24", isPrism ? "max-w-5xl" : isHuman ? "max-w-3xl" : "max-w-4xl")}`
  );
  
  content = content.replace(
    /className="prose prose-slate dark:prose-invert max-w-4xl mx-auto"/g,
    `className={cn("prose prose-slate dark:prose-invert", isPrism ? "max-w-none text-justify" : isHuman ? "max-w-none prose-lg font-serif" : "max-w-4xl mx-auto")}`
  );

  fs.writeFileSync(filePath, content);
  console.log("Legal page updated!");
}
