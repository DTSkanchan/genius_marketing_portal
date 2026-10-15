# Retired script: fix_all.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

// Fix AppLayout
let appLayout = fs.readFileSync('artifacts/selling-website/src/components/layout/AppLayout.tsx', 'utf8');
if(!appLayout.includes('import { cn }')) {
  appLayout = "import { cn } from '@/lib/utils';\n" + appLayout;
  fs.writeFileSync('artifacts/selling-website/src/components/layout/AppLayout.tsx', appLayout);
}

// Fix HomeKaleido and HomeHuman
['artifacts/selling-website/src/pages/HomeKaleido.tsx', 'artifacts/selling-website/src/pages/HomeHuman.tsx'].forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  // Add missing imports
  if(!content.includes('Accordion')) {
    content = content.replace(/import { Button } from '@\/components\/ui\/button';/, `import { Button } from '@/components/ui/button';\nimport { Input } from '@/components/ui/input';\nimport { Textarea } from '@/components/ui/textarea';\nimport { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';\nimport { cn } from '@/lib/utils';`);
  } else {
    // If Accordion is there, maybe Input/Textarea are missing
    if(!content.includes('import { Input }')) {
      content = content.replace(/import { Button } from '@\/components\/ui\/button';/, `import { Button } from '@/components/ui/button';\nimport { Input } from '@/components/ui/input';\nimport { Textarea } from '@/components/ui/textarea';\nimport { cn } from '@/lib/utils';`);
    }
  }
  
  // Ensure state exists
  if(!content.includes('const [activeTestimonialIdx, setActiveTestimonialIdx] = useState(0);')) {
    const handler = `
  const createLead = useCreateLead();
  const [activeTestimonialIdx, setActiveTestimonialIdx] = useState(0);

  const handleContactSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createLead.mutate({
      data: {
        contactName: formData.get('name') as string,
        email: formData.get('email') as string,
        phone: 'Not provided',
        company: formData.get('company') as string,
        notes: formData.get('message') as string,
        entryPoint: 'Contact Form'
      }
    }, {
      onSuccess: () => {
        toast.success("Message sent! Our team will reach out shortly.");
        (e.target as HTMLFormElement).reset();
      },
      onError: () => toast.error("Failed to send message. Please try again.")
    });
  };
`;
    // Find the first useState
    content = content.replace(/const \[isAnnual, setIsAnnual\] = useState\(false\);/, 'const [isAnnual, setIsAnnual] = useState(false);\n' + handler);
  }

  fs.writeFileSync(file, content);
});
