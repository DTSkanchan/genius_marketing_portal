import { AppLayout } from '@/components/layout/AppLayout';
import { useCreateLead } from '@workspace/api-client-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FileText, Download, Lock, CheckCircle2 } from 'lucide-react';

const leadSchema = z.object({
  contactName: z.string().min(2, "Name required"),
  email: z.string().email("Valid email required"),
  company: z.string().min(2, "Company required"),
  phone: z.string().min(10, "Phone required")
});

const resources = [
  { id: '1', title: 'The Ultimate Guide to Indian Payroll Compliance 2026', type: 'E-Book', desc: 'Everything you need to know about PF, ESI, PT, and TDS in one comprehensive guide.' },
  { id: '2', title: 'How AcmeCorp Reduced HR Admin Time by 40%', type: 'Case Study', desc: 'Learn how a 500-employee manufacturing firm automated their entire leave and attendance workflow.' },
  { id: '3', title: 'HRMS ROI Calculator Template', type: 'Toolkit', desc: 'A ready-to-use Excel template to calculate the exact ROI of implementing a modern HRMS.' }
];

export default function Resources() {
  const [selectedResource, setSelectedResource] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const createLead = useCreateLead();

  const form = useForm<z.infer<typeof leadSchema>>({
    resolver: zodResolver(leadSchema),
    defaultValues: { contactName: '', email: '', company: '', phone: '' }
  });

  const onSubmit = (data: z.infer<typeof leadSchema>) => {
    createLead.mutate({
      data: {
        ...data,
        entryPoint: 'Gated Content',
        interestModule: selectedResource || 'Resources',
      }
    }, {
      onSuccess: () => {
        setIsSuccess(true);
      }
    });
  };

  return (
    <AppLayout>
      <div className="bg-primary/5 py-20 border-b border-primary/10">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h1 className="font-display text-4xl md:text-5xl font-bold mb-6">HR Resources & Insights</h1>
          <p className="text-muted-foreground text-lg">Expert guides, templates, and case studies to help you build a better workplace.</p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-16">
        <div className="grid md:grid-cols-3 gap-8">
          {resources.map(res => (
            <div key={res.id} className="bg-card border border-border rounded-3xl p-8 flex flex-col hover:border-primary transition-colors">
              <div className="bg-primary/10 text-primary w-max px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-6">
                {res.type}
              </div>
              <h3 className="font-display text-xl font-bold mb-3">{res.title}</h3>
              <p className="text-muted-foreground text-sm mb-8 flex-1">{res.desc}</p>
              
              <Button onClick={() => { setSelectedResource(res.id); setIsSuccess(false); form.reset(); }} variant="outline" className="w-full">
                <Lock className="w-4 h-4 mr-2" /> Download Access
              </Button>
            </div>
          ))}
        </div>
      </div>

      {selectedResource && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border shadow-2xl rounded-3xl p-8 max-w-md w-full relative">
            <button onClick={() => setSelectedResource(null)} className="absolute top-6 right-6 text-muted-foreground hover:text-foreground">✕</button>
            
            {isSuccess ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-success/20 text-success rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="font-display text-2xl font-bold mb-2">Success!</h3>
                <p className="text-muted-foreground mb-8">Your resource has been sent to your email.</p>
                <Button className="w-full" onClick={() => setSelectedResource(null)}>Close</Button>
              </div>
            ) : (
              <>
                <h3 className="font-display text-2xl font-bold mb-2">Unlock Resource</h3>
                <p className="text-muted-foreground text-sm mb-6">Enter your details to download {resources.find(r => r.id === selectedResource)?.title}.</p>
                
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField control={form.control} name="contactName" render={({ field }) => (
                      <FormItem>
                        <FormControl><Input placeholder="Full Name *" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormControl><Input type="email" placeholder="Work Email *" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="company" render={({ field }) => (
                      <FormItem>
                        <FormControl><Input placeholder="Company Name *" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="phone" render={({ field }) => (
                      <FormItem>
                        <FormControl><Input placeholder="Phone Number *" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <Button type="submit" className="w-full" disabled={createLead.isPending}>
                      {createLead.isPending ? "Processing..." : <><Download className="w-4 h-4 mr-2" /> Download Now</>}
                    </Button>
                  </form>
                </Form>
              </>
            )}
          </div>
        </div>
      )}
    </AppLayout>
  );
}
