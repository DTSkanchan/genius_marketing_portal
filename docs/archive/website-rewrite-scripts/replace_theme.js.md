# Retired script: replace_theme.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');
const path = require('path');

const files = [
  'Pricing.tsx',
  'Modules.tsx',
  'Compare.tsx',
  'Resources.tsx',
  'Demo.tsx',
  'Trial.tsx',
  'Checkout.tsx',
  'Contact.tsx',
  'Home.tsx'
];

files.forEach(file => {
  const filePath = path.join('artifacts/selling-website/src/pages', file);
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, 'utf8');

  // Colors
  content = content.replace(/bg-slate-50 dark:bg-slate-900\/50/g, 'bg-muted');
  content = content.replace(/bg-slate-50 dark:bg-slate-900/g, 'bg-muted');
  content = content.replace(/bg-slate-50 dark:bg-slate-950/g, 'bg-muted');
  content = content.replace(/bg-slate-100 dark:bg-slate-900/g, 'bg-muted');
  content = content.replace(/bg-slate-100 dark:bg-slate-800/g, 'bg-muted');
  content = content.replace(/bg-slate-100 dark:bg-slate-800\/50/g, 'bg-muted');
  content = content.replace(/bg-slate-50/g, 'bg-muted');
  
  content = content.replace(/bg-white dark:bg-slate-950/g, 'bg-card');
  content = content.replace(/bg-white dark:bg-slate-900/g, 'bg-card');
  content = content.replace(/bg-white dark:bg-background/g, 'bg-background');
  
  content = content.replace(/border-slate-200 dark:border-slate-800/g, 'border-border');
  content = content.replace(/border-slate-200 dark:border-slate-700/g, 'border-border');
  content = content.replace(/border-slate-100 dark:border-slate-800/g, 'border-border');
  content = content.replace(/border-slate-100/g, 'border-border');
  
  content = content.replace(/text-slate-900 dark:text-white/g, 'text-foreground');
  content = content.replace(/text-slate-800 dark:text-slate-200/g, 'text-foreground');
  content = content.replace(/text-slate-800/g, 'text-foreground');
  content = content.replace(/text-slate-900/g, 'text-foreground');
  
  content = content.replace(/text-slate-600 dark:text-slate-400/g, 'text-muted-foreground');
  content = content.replace(/text-slate-500 dark:text-slate-400/g, 'text-muted-foreground');
  content = content.replace(/text-slate-500 dark:text-slate-500/g, 'text-muted-foreground');
  content = content.replace(/text-slate-700 dark:text-slate-300/g, 'text-foreground');
  content = content.replace(/text-slate-600/g, 'text-muted-foreground');
  content = content.replace(/text-slate-500/g, 'text-muted-foreground');
  content = content.replace(/text-slate-400/g, 'text-muted-foreground');

  // Radiuses
  content = content.replace(/rounded-\[2\.5rem\]/g, 'rounded-3xl');
  content = content.replace(/rounded-\[2rem\]/g, 'rounded-3xl');
  content = content.replace(/rounded-\[3rem\]/g, 'rounded-3xl');
  content = content.replace(/rounded-2xl/g, 'rounded-2xl');
  
  fs.writeFileSync(filePath, content);
});
