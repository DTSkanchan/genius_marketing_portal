# Retired script: fix_dupes.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

['artifacts/selling-website/src/pages/HomeKaleido.tsx', 'artifacts/selling-website/src/pages/HomeHuman.tsx'].forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace("import { Input } from '@/components/ui/input';\n", "");
  content = content.replace("import { Textarea } from '@/components/ui/textarea';\n", "");
  fs.writeFileSync(file, content);
});
