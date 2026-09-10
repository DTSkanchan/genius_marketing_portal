const fs = require('fs');

['artifacts/selling-website/src/pages/HomeKaleido.tsx', 'artifacts/selling-website/src/pages/HomeHuman.tsx'].forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  if(!content.includes('AccordionContent')) {
    content = "import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';\n" + content;
  }
  fs.writeFileSync(file, content);
});
