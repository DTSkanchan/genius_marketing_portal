# Retired script: fix_state.js

Historical source only. **Do not run against the current site.** See [archive policy](README.md).

```javascript
const fs = require('fs');

const files = ['artifacts/selling-website/src/pages/HomeKaleido.tsx', 'artifacts/selling-website/src/pages/HomeHuman.tsx'];

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');

  // Add useCreateLead to imports
  if(!content.includes('useCreateLead')) {
    content = content.replace('useGetPackages', 'useGetPackages, useCreateLead');
  }

  // Add missing lucide-react imports if any
  const requiredIcons = ['ArrowRight', 'PlayCircle', 'ShieldCheck', 'Clock', 'Users', 'Building', 'Globe', 'Zap', 'BarChart3', 'FileText', 'CheckCircle2', 'Star', 'ChevronLeft', 'ChevronRight', 'Phone', 'Mail', 'MessageCircle', 'ChevronDown', 'Check', 'ArrowUpRight', 'Briefcase', 'MessageSquare', 'FileSpreadsheet', 'Video', 'Layout', 'Cloud', 'Box'];
  
  // Replace the lucide-react import completely
  const importMatch = content.match(/import\s+{([^}]+)}\s+from\s+'lucide-react';/);
  if(importMatch) {
    content = content.replace(importMatch[0], `import { ${requiredIcons.join(', ')} } from 'lucide-react';`);
  }

  // Add toast import
  if(!content.includes('sonner')) {
    content = content.replace(/import { useGetPackages.*?;/, `$& \nimport { toast } from 'sonner';`);
  }

  // Add state and handlers to component body
  const bodyStart = content.indexOf('const [isAnnual, setIsAnnual] = useState(false);');
  if(bodyStart !== -1 && !content.includes('activeTestimonialIdx')) {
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
    content = content.substring(0, bodyStart + 48) + '\n' + handler + content.substring(bodyStart + 48);
  }

  // Run the theme replace regexes on this file again since we appended sections
  content = content.replace(/bg-slate-50 dark:bg-slate-900\/50/g, 'bg-muted');
  content = content.replace(/bg-slate-50 dark:bg-slate-900/g, 'bg-muted');
  content = content.replace(/bg-slate-50 dark:bg-slate-950/g, 'bg-muted');
  content = content.replace(/bg-slate-100 dark:bg-slate-900/g, 'bg-muted');
  content = content.replace(/bg-slate-100 dark:bg-slate-800/g, 'bg-muted');
  content = content.replace(/bg-slate-100 dark:bg-slate-800\/50/g, 'bg-muted');
  content = content.replace(/bg-slate-50/g, 'bg-muted');
  
  content = content.replace(/bg-white dark:bg-slate-950/g, 'bg-card');
  content = content.replace(/bg-white dark:bg-slate-900/g, 'bg-card');
  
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

  content = content.replace(/rounded-\[2\.5rem\]/g, 'rounded-3xl');
  content = content.replace(/rounded-\[2rem\]/g, 'rounded-3xl');
  content = content.replace(/rounded-\[3rem\]/g, 'rounded-3xl');
  content = content.replace(/rounded-2xl/g, 'rounded-2xl');

  // And make Accordion imports exist!
  if(!content.includes('Accordion')) {
    content = content.replace(/import { Button } from '@\/components\/ui\/button';/, `import { Button } from '@/components/ui/button';\nimport { Input } from '@/components/ui/input';\nimport { Textarea } from '@/components/ui/textarea';\nimport { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';`);
  }

  fs.writeFileSync(file, content);
});
