import { AppLayout } from '@/components/layout/AppLayout';
import { useCreateLead } from '@workspace/api-client-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FileText, Download, Lock, CheckCircle2, ArrowUpRight } from 'lucide-react';

const leadSchema = z.object({
  contactName: z.string().min(2, "Name required"),
  email: z.string().email("Valid email required"),
  company: z.string().min(2, "Company required"),
  phone: z.string().min(10, "Phone required")
});

const resources = [
  { id: '1', title: 'The Ultimate Guide to Indian Payroll Compliance 2026', type: 'E-Book', desc: 'Everything you need to know about PF, ESI, PT, and TDS in one comprehensive guide.', color: 'from-[var(--color-core-hr)] to-[var(--color-compliance)]' },
  { id: '2', title: 'How AcmeCorp Reduced HR Admin Time by 40%', type: 'Case Study', desc: 'Learn how a 500-employee manufacturing firm automated their entire leave and attendance workflow.', color: 'from-[var(--color-payroll)] to-[var(--color-performance)]' },
  { id: '3', title: 'HRMS ROI Calculator Template', type: 'Toolkit', desc: 'A ready-to-use Excel template to calculate the exact ROI of implementing a modern HRMS.', color: 'from-[var(--color-highlight)] to-orange-500' },
  { id: '4', title: 'State of Employee Engagement in IT', type: 'Report', desc: 'Original research on retention strategies for Indian IT services firms.', color: 'from-[var(--color-recruitment)] to-[var(--color-attendance)]' }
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
      <div className="relative overflow-hidden bg-background pt-24 pb-20 border-b border-border">
        <div className="absolute inset-0 bg-dot-pattern opacity-40 pointer-events-none" />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-br from-indigo-100 via-pink-50 to-transparent rounded-full blur-[80px] opacity-50 -translate-y-1/2 translate-x-1/3" />
        <div className="container mx-auto px-4 text-center max-w-3xl relative z-10">
          <div className="text-sm font-bold tracking-wider text-[var(--color-compliance)] uppercase mb-4">Insights & Tools</div>
          <h1 className="font-display text-5xl md:text-6xl font-bold mb-6 text-slate-800">
            Expert <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-compliance)] to-[var(--color-core-hr)]">HR Resources</span>
          </h1>
          <p className="text-slate-600 text-lg md:text-xl">
            Guides, templates, and case studies to help you build a better workplace.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-16 pb-32 max-w-6xl">
        <div className="grid md:grid-cols-2 gap-8">
          {resources.map(res => (
            <div key={res.id} className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row gap-8 hover:shadow-xl transition-shadow group">
              <div className={`w-full md:w-48 h-48 rounded-2xl bg-gradient-to-br ${res.color} p-4 flex flex-col justify-between shrink-0 relative overflow-hidden`}>
                <div className="absolute inset-0 opacity-20 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSJub25lIi8+CjxjaXJjbGUgY3g9IjEiIGN5PSIxIiByPSIxIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4=')]"></div>
                <div className="bg-white/20 text-white backdrop-blur-sm w-max px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider relative z-10 border border-white/30">
                  {res.type}
                </div>
                <FileText className="w-12 h-12 text-white/50 relative z-10 self-end" />
              </div>
              <div className="flex flex-col flex-1">
                <h3 className="font-display text-2xl font-bold mb-3 text-slate-800 group-hover:text-[var(--color-core-hr)] transition-colors">{res.title}</h3>
                <p className="text-slate-500 text-sm mb-6 flex-1 leading-relaxed">{res.desc}</p>
                
                <Button 
                  onClick={() => { setSelectedResource(res.id); setIsSuccess(false); form.reset(); }} 
                  variant="outline" 
                  className="w-full sm:w-auto rounded-full font-bold border-slate-200 text-slate-700 hover:text-[var(--color-core-hr)] hover:bg-indigo-50 mt-auto"
                >
                  <Lock className="w-4 h-4 mr-2" /> Download Access
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedResource && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white border border-slate-200 shadow-2xl rounded-3xl p-8 max-w-md w-full relative animate-in zoom-in-95">
            <button onClick={() => setSelectedResource(null)} className="absolute top-6 right-6 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition-colors">✕</button>
            
            {isSuccess ? (
              <div className="text-center py-8">
                <div className="w-20 h-20 bg-green-100 text-[var(--color-payroll)] rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h3 className="font-display text-3xl font-bold mb-2 text-slate-800">Success!</h3>
                <p className="text-slate-500 mb-8 text-lg">Your resource has been sent to your email.</p>
                <Button className="w-full rounded-full h-12 font-bold bg-slate-800 hover:bg-slate-900 text-white" onClick={() => setSelectedResource(null)}>Close</Button>
              </div>
            ) : (
              <>
                <h3 className="font-display text-2xl font-bold mb-2 text-slate-800">Unlock Resource</h3>
                <p className="text-slate-500 text-sm mb-8 leading-relaxed">Enter your details to download <strong className="text-slate-800">{resources.find(r => r.id === selectedResource)?.title}</strong>.</p>
                
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                    <FormField control={form.control} name="contactName" render={({ field }) => (
                      <FormItem>
                        <FormControl><Input className="h-12 bg-slate-50" placeholder="Full Name *" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormControl><Input className="h-12 bg-slate-50" type="email" placeholder="Work Email *" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="company" render={({ field }) => (
                      <FormItem>
                        <FormControl><Input className="h-12 bg-slate-50" placeholder="Company Name *" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="phone" render={({ field }) => (
                      <FormItem>
                        <FormControl><Input className="h-12 bg-slate-50" placeholder="Phone Number *" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <Button type="submit" className="w-full rounded-full h-12 font-bold mt-4 bg-[var(--color-compliance)] hover:bg-[var(--color-compliance)]/90 text-white border-0" disabled={createLead.isPending}>
                      {createLead.isPending ? "Processing..." : <><Download className="w-5 h-5 mr-2" /> Download Now</>}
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
