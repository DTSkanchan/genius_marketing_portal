# Retired script: fix_contact.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const contactPath = 'artifacts/selling-website/src/pages/Contact.tsx';
if (fs.existsSync(contactPath)) {
  let content = fs.readFileSync(contactPath, 'utf8');

  // Insert useTheme
  if (!content.includes('useTheme')) {
    content = content.replace("import { cn }", "import { useTheme } from '@/components/ThemeProvider';\nimport { cn }");
  }
  
  const functionMatch = content.match(/export default function [A-Za-z]+\(\) \{/);
  if (functionMatch && !content.includes("const { theme } = useTheme();")) {
    const hookCode = `\n  const { theme } = useTheme();\n  const isKaleido = theme === 'kaleido';\n  const isHuman = theme === 'human';\n  const isPrism = theme === 'prism';\n`;
    content = content.replace(functionMatch[0], functionMatch[0] + hookCode);
  }

  content = content.replace(
    /className="relative overflow-hidden bg-slate-950 text-white pt-32 pb-24 border-b border-white\/10"/g,
    `className={cn("relative overflow-hidden pt-32 pb-24", isPrism ? "bg-slate-950 text-white border-b-4 border-b-primary/20" : isHuman ? "bg-[#F9F7F4] dark:bg-slate-900 text-slate-900 dark:text-white border-none" : "bg-slate-950 text-white border-b border-white/10")}`
  );
  
  content = content.replace(
    /className="text-slate-300 text-lg md:text-xl mb-16 leading-relaxed max-w-lg"/g,
    `className={cn("text-lg md:text-xl mb-16 leading-relaxed max-w-lg", isHuman ? "text-slate-600 dark:text-slate-400" : "text-slate-300")}`
  );

  content = content.replace(
    /className="bg-card border border-border p-8 md:p-12 lg:p-16 rounded-3xl shadow-2xl shadow-black\/50 text-foreground relative"/g,
    `className={cn("bg-card p-8 md:p-12 lg:p-16 text-foreground relative", isPrism ? "rounded-none border-t-8 border-t-primary border-x border-b border-border shadow-xl" : isHuman ? "rounded-[3rem] border-0 shadow-2xl" : "rounded-3xl border border-border shadow-2xl shadow-purple-500/10")}`
  );

  content = content.replace(
    /className="w-16 h-16 bg-white\/5 border border-white\/10 rounded-2xl flex items-center justify-center shrink-0 backdrop-blur-sm/g,
    `className={cn("w-16 h-16 flex items-center justify-center shrink-0 backdrop-blur-sm", isHuman ? "bg-black/5 border border-black/10 rounded-[1.5rem]" : "bg-white/5 border border-white/10 rounded-2xl"`
  );
  // Add closing bracket for the cn call
  content = content.replace(
    /rounded-\[1\.5rem\]" : "bg-white\/5 border border-white\/10 rounded-2xl" group-hover/g,
    `rounded-[1.5rem]" : "bg-white/5 border border-white/10 rounded-2xl", "group-hover`
  );
  // Actually, let's just do a simpler replace for the icon circles
  
  fs.writeFileSync(contactPath, content);
}
console.log("Contact updated!");
