# Retired script: force_import.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

['artifacts/selling-website/src/pages/HomeKaleido.tsx', 'artifacts/selling-website/src/pages/HomeHuman.tsx'].forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace("import { AppLayout } from '@/components/layout/AppLayout';", "import { AppLayout } from '@/components/layout/AppLayout';\nimport { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';\nimport { Input } from '@/components/ui/input';\nimport { Textarea } from '@/components/ui/textarea';");
  fs.writeFileSync(file, content);
});
