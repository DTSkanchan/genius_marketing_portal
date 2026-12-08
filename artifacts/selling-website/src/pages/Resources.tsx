import { AppLayout } from '@/components/layout/AppLayout';
import { useCreateLead } from '@workspace/api-client-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FileText, Download, Lock, CheckCircle2, BookOpen, Presentation, Calculator, Mail } from 'lucide-react';
import { cn } from '@/lib/utils';
import { leadAttribution, publicFormError } from '@/lib/public-forms';
import { useToast } from '@/hooks/use-toast';
import { PhoneField, usePhoneCountries } from '@/components/PhoneField';
import { extractPhoneServerError, validateNationalPhone } from '@/lib/phone';
import { useNewsletterForm } from '@/hooks/useNewsletterForm';

const leadSchema = z.object({
  contactName: z.string().min(2, "Name required"),
  email: z.string().email("Valid email required"),
  company: z.string().min(2, "Company required"),
  phone: z.string().trim(),
});

const resources = [
  {
    id: '1',
    title: 'The Ultimate Guide to Indian Payroll Compliance 2026',
    type: 'E-Book',
    icon: BookOpen,
    desc: 'Everything you need to know about PF, ESI, PT, and TDS in one comprehensive, continuously updated guide.',
    color: 'from-[var(--color-core-hr)] to-[var(--color-compliance)]',
    shadow: 'shadow-[var(--color-core-hr)]'
  },
  {
    id: '2',
    title: 'How AcmeCorp Reduced HR Admin Time by 40%',
    type: 'Case Study',
    icon: Presentation,
    desc: 'Learn how a 500-employee manufacturing firm automated their entire leave, attendance, and payroll workflow.',
    color: 'from-[var(--color-payroll)] to-[var(--color-performance)]',
    shadow: 'shadow-[var(--color-payroll)]'
  },
  {
    id: '3',
    title: 'HRMS ROI Calculator Template',
    type: 'Toolkit',
    icon: Calculator,
    desc: 'A ready-to-use Excel template to calculate the exact ROI of implementing a modern HRMS in your organization.',
    color: 'from-[var(--color-highlight)] to-[var(--color-compliance)]',
    shadow: 'shadow-[var(--color-highlight)]'
  },
  {
    id: '4',
    title: 'State of Employee Engagement in IT',
    type: 'Report',
    icon: FileText,
    desc: 'Original research and insights on retention strategies for Indian IT services firms with 100+ employees.',
    color: 'from-[var(--color-recruitment)] to-[var(--color-attendance)]',
    shadow: 'shadow-[var(--color-recruitment)]'
  }
];

export default function Resources() {
  const { toast } = useToast();

  const [selectedResource, setSelectedResource] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [phoneCountryId, setPhoneCountryId] = useState<number | null>(null);
  const createLead = useCreateLead();
  const { countries, defaultIndiaId } = usePhoneCountries();
  const newsletter = useNewsletterForm('resources-newsletter');
  const newsletterIsError =
    newsletter.state.status === 'validation_error' ||
    newsletter.state.status === 'rate_limited' ||
    newsletter.state.status === 'network_error';

  const form = useForm<z.infer<typeof leadSchema>>({
    resolver: zodResolver(leadSchema),
    defaultValues: { contactName: '', email: '', company: '', phone: '' }
  });

  const onSubmit = (data: z.infer<typeof leadSchema>) => {
    const resolvedCountryId = phoneCountryId ?? defaultIndiaId;
    const country = countries.find(c => c.id === resolvedCountryId);
    const phoneErr = validateNationalPhone(data.phone, country);
    if (phoneErr || !country) {
      form.setError('phone', { message: phoneErr ?? 'Select a country code for the phone number.' });
      return;
    }
    createLead.mutate({
      data: {
        ...leadAttribution(),
        ...data,
        phone: data.phone.trim(),
        phoneCountryId: country.id,
        entryPoint: 'Gated Content',
        interest: resources.find(r => r.id === selectedResource)?.title || 'Resources',
      }
    }, {
      onSuccess: () => {
        setIsSuccess(true);
      },
      onError: error => {
        const serverPhoneErr = extractPhoneServerError(error);
        if (serverPhoneErr) {
          form.setError('phone', { message: serverPhoneErr });
        } else {
          toast({ title: publicFormError(error), variant: 'destructive' });
        }
      },
    });
  };

  return (
    <AppLayout>
      {/* Hero */}
      <div className="relative overflow-hidden pt-32 pb-32 border-border bg-background text-foreground border-none">
        <div className="absolute inset-0 bg-dot-pattern opacity-20 pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-gradient-to-r from-[var(--color-compliance)]/30 to-[var(--color-core-hr)]/30 rounded-full blur-[120px] pointer-events-none" />

        <div className="absolute top-0 right-0 w-1/3 h-full opacity-10 pointer-events-none mix-blend-multiply hidden lg:block" style={{ backgroundImage: "url('/assets/human-india-hero.webp')", backgroundSize: "cover", backgroundPosition: "center", maskImage: "linear-gradient(to left, black, transparent)", WebkitMaskImage: "linear-gradient(to left, black, transparent)" }} />

        <div className="container mx-auto px-4 relative z-10 text-center max-w-4xl">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 mb-8 backdrop-blur-md">
            <Lock className="w-4 h-4 text-[var(--color-compliance)]" />
            <span className="text-sm font-bold tracking-wide uppercase">Premium Insights</span>
          </div>
          <h1 className="font-display font-extrabold mb-8 leading-[1.1] text-5xl md:text-7xl tracking-normal">
            Expert resources to <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-compliance)] via-[var(--color-core-hr)] to-[var(--color-highlight)]">elevate your HR strategy</span>
          </h1>
          <p className="text-lg md:text-2xl leading-relaxed text-muted-foreground max-w-3xl mx-auto">
            Data-backed reports, practical templates, and deep-dive guides for modern Indian enterprises.
          </p>
        </div>
      </div>

      {/* Grid */}
      <div className="bg-muted dark:bg-background py-24 pb-32">
        <div className="container mx-auto px-4 max-w-7xl">
          <p className="mb-8 text-center text-sm text-muted-foreground">Placeholder resources and case studies — final content and claims pending from Genius HRTech.</p>
          <div className="grid gap-8 lg:grid-cols-2 max-w-5xl mx-auto lg:gap-12">
            {resources.map(res => (
              <div key={res.id} className="bg-card p-6 sm:p-8 flex gap-8 transition-all duration-300 group hover:-translate-y-1 flex-col md:flex-row rounded-[2.5rem] border-0 bg-muted/40 backdrop-blur-md hover:shadow-xl">

                <div className={cn("w-full h-56 bg-gradient-to-br p-6 flex flex-col justify-between shrink-0 relative overflow-hidden rounded-3xl md:w-64", res.color)}>
                  <div className="absolute inset-0 bg-black/10 mix-blend-overlay"></div>
                  <div className="absolute inset-0 opacity-30 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSJub25lIi8+CjxjaXJjbGUgY3g9IjEiIGN5PSIxIiByPSIxIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4=')]"></div>

                  <div className="bg-white/20 text-white backdrop-blur-md w-max px-3 py-1.5 rounded-full text-xs font-black uppercase tracking-widest relative z-10 border border-white/30 shadow-sm">
                    {res.type}
                  </div>
                  <res.icon className="w-16 h-16 text-white/80 relative z-10 self-end drop-shadow-md group-hover:scale-110 transition-transform duration-500" />
                </div>

                <div className="flex flex-col flex-1 py-2">
                  <h3 className="font-display text-2xl font-bold mb-4 text-foreground leading-snug group-hover:text-[var(--color-core-hr)] transition-colors">{res.title}</h3>
                  <p className="text-muted-foreground text-base mb-8 flex-1 leading-relaxed">{res.desc}</p>

                  <Button
                    onClick={() => { setSelectedResource(res.id); setIsSuccess(false); form.reset(); }}
                    className="w-full sm:w-auto rounded-2xl h-14 font-bold bg-muted text-foreground hover:bg-[var(--color-core-hr)] hover:text-white transition-colors border-0"
                  >
                    <Lock className="w-4 h-4 mr-2" /> Unlock & Download
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Newsletter Subscribe */}
          <div className="max-w-3xl mx-auto mt-20 bg-card border border-border rounded-3xl p-8 md:p-12 shadow-xl text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[var(--color-core-hr)]/10 text-[var(--color-core-hr)] mb-5">
              <Mail className="w-6 h-6" />
            </div>
            <h2 className="font-display text-3xl font-bold text-foreground mb-3">
              Stay ahead with our HR newsletter
            </h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
              Monthly payroll compliance updates, HR templates, and practical insights delivered to your inbox.
            </p>
            <form
              onSubmit={newsletter.onSubmit}
              noValidate
              data-entry-point="resources-newsletter"
              className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto"
            >
              <Input
                type="email"
                value={newsletter.email}
                onChange={(e) => newsletter.setEmail(e.target.value)}
                placeholder="you@company.com"
                aria-label="Email address"
                disabled={newsletter.isSubmitting}
                className="h-12 rounded-xl bg-muted border-border flex-1"
                required
              />
              <Button
                type="submit"
                disabled={newsletter.isSubmitting}
                data-testid="button-resources-newsletter"
                className="h-12 px-7 rounded-xl font-bold bg-[var(--color-core-hr)] hover:bg-[var(--color-core-hr)]/90 text-white border-0"
              >
                {newsletter.isSubmitting ? 'Subscribing…' : 'Subscribe'}
              </Button>
            </form>
            {newsletter.state.message && (
              <p
                role={newsletterIsError ? 'alert' : 'status'}
                aria-live="polite"
                data-testid="status-resources-newsletter"
                className={cn(
                  'mt-4 text-sm font-semibold',
                  newsletterIsError ? 'text-red-600' : 'text-emerald-700',
                )}
              >
                {newsletter.state.message}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Modal */}
      {selectedResource && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-card border border-border shadow-2xl rounded-3xl p-8 md:p-12 max-w-lg w-full relative animate-in zoom-in-95 duration-300">
            <button
              onClick={() => setSelectedResource(null)}
              className="absolute top-6 right-6 w-10 h-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >✕</button>

            {isSuccess ? (
              <div className="text-center py-8">
                <div className="w-24 h-24 bg-[var(--color-attendance)]/10 text-[var(--color-attendance)] rounded-full flex items-center justify-center mx-auto mb-8 border border-[var(--color-attendance)]/20 relative">
                  <div className="absolute inset-0 border-4 border-green-100 dark:border-green-800 rounded-full animate-ping opacity-50"></div>
                  <CheckCircle2 className="w-12 h-12 relative z-10" />
                </div>
                <h3 className="font-display text-4xl font-bold mb-4 text-foreground">Success!</h3>
                <p className="text-muted-foreground mb-10 text-lg">Request received. Our team will contact you about this resource.</p>
                <Button className="w-full rounded-2xl h-14 font-bold bg-slate-900 dark:bg-white text-white dark:text-foreground text-lg" onClick={() => setSelectedResource(null)}>Close</Button>
              </div>
            ) : (
              <>
                <div className="mb-8">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[var(--color-core-hr)]/10 text-[var(--color-core-hr)] mb-6">
                    <Download className="w-6 h-6" />
                  </div>
                  <h3 className="font-display text-3xl font-bold mb-3 text-foreground">Get this resource</h3>
                  <p className="text-muted-foreground text-base leading-relaxed">Fill in your details to request <strong className="text-foreground">{resources.find(r => r.id === selectedResource)?.title}</strong>.</p>
                </div>

                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                    <FormField control={form.control} name="contactName" render={({ field }) => (
                      <FormItem>
                        <FormControl><Input className="h-14 rounded-xl bg-muted border-border" placeholder="Full Name *" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormControl><Input className="h-14 rounded-xl bg-muted border-border" type="email" placeholder="Work Email *" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="company" render={({ field }) => (
                      <FormItem>
                        <FormControl><Input className="h-14 rounded-xl bg-muted border-border" placeholder="Company Name *" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="phone" render={({ field, fieldState }) => (
                      <PhoneField
                        value={field.value}
                        countryId={phoneCountryId}
                        onValueChange={v => { field.onChange(v); form.clearErrors('phone'); }}
                        onCountryChange={id => { setPhoneCountryId(id); form.clearErrors('phone'); }}
                        error={fieldState.error?.message}
                        disabled={createLead.isPending}
                      />
                    )} />
                    <Button type="submit" className="w-full rounded-2xl h-14 text-lg font-bold mt-6 bg-[var(--color-compliance)] hover:bg-[var(--color-compliance)]/90 text-white border-0 shadow-lg shadow-[var(--color-compliance)]/20" disabled={createLead.isPending}>
                      {createLead.isPending ? "Processing..." : "Download Now"}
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
