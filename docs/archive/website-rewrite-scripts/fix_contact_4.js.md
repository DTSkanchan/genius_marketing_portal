# Retired script: fix_contact_4.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const contactPath = 'artifacts/selling-website/src/pages/Contact.tsx';
let content = fs.readFileSync(contactPath, 'utf8');

if (!content.includes('import { cn }')) {
  content = "import { cn } from '@/lib/utils';\n" + content;
}

fs.writeFileSync(contactPath, content);
