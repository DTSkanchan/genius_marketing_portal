# Retired script: fix_hooks.js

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

  // If it has useTheme but not isPrism
  if (content.includes('const { theme } = useTheme();') && !content.includes('const isPrism')) {
    content = content.replace(
      'const { theme } = useTheme();',
      "const { theme } = useTheme();\n  const isKaleido = theme === 'kaleido';\n  const isHuman = theme === 'human';\n  const isPrism = theme === 'prism';"
    );
  }

  fs.writeFileSync(filePath, content);
});

console.log("Hooks fixed!");
