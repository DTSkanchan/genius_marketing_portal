# Retired script: fix_contact_2.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const contactPath = 'artifacts/selling-website/src/pages/Contact.tsx';
let content = fs.readFileSync(contactPath, 'utf8');

// I might have broken the string concatenation for `cn`. Let's just fix it.
// I will replace `className={cn("w-16 h-16 flex items-center justify-center shrink-0 backdrop-blur-sm", isHuman ? "bg-black/5 border border-black/10 rounded-[1.5rem]" : "bg-white/5 border border-white/10 rounded-2xl" group-hover:...`

content = content.replace(
  /className=\{cn\("w-16 h-16 flex items-center justify-center shrink-0 backdrop-blur-sm", isHuman \? "bg-black\/5 border border-black\/10 rounded-\[1\.5rem\]" : "bg-white\/5 border border-white\/10 rounded-2xl" group-hover:bg-\[var\(--color-core-hr\)\]\/20 group-hover:border-\[var\(--color-core-hr\)\]\/50 transition-all duration-300"\}/g,
  `className={cn("w-16 h-16 flex items-center justify-center shrink-0 backdrop-blur-sm transition-all duration-300 group-hover:bg-[var(--color-core-hr)]/20 group-hover:border-[var(--color-core-hr)]/50", isHuman ? "bg-black/5 border border-black/10 rounded-[1.5rem]" : "bg-white/5 border border-white/10 rounded-2xl")}`
);

content = content.replace(
  /className=\{cn\("w-16 h-16 flex items-center justify-center shrink-0 backdrop-blur-sm", isHuman \? "bg-black\/5 border border-black\/10 rounded-\[1\.5rem\]" : "bg-white\/5 border border-white\/10 rounded-2xl" group-hover:bg-pink-500\/20 group-hover:border-pink-500\/50 transition-all duration-300"\}/g,
  `className={cn("w-16 h-16 flex items-center justify-center shrink-0 backdrop-blur-sm transition-all duration-300 group-hover:bg-pink-500/20 group-hover:border-pink-500/50", isHuman ? "bg-black/5 border border-black/10 rounded-[1.5rem]" : "bg-white/5 border border-white/10 rounded-2xl")}`
);

content = content.replace(
  /className=\{cn\("w-16 h-16 flex items-center justify-center shrink-0 backdrop-blur-sm", isHuman \? "bg-black\/5 border border-black\/10 rounded-\[1\.5rem\]" : "bg-white\/5 border border-white\/10 rounded-2xl" group-hover:bg-amber-500\/20 group-hover:border-amber-500\/50 transition-all duration-300"\}/g,
  `className={cn("w-16 h-16 flex items-center justify-center shrink-0 backdrop-blur-sm transition-all duration-300 group-hover:bg-amber-500/20 group-hover:border-amber-500/50", isHuman ? "bg-black/5 border border-black/10 rounded-[1.5rem]" : "bg-white/5 border border-white/10 rounded-2xl")}`
);


fs.writeFileSync(contactPath, content);
