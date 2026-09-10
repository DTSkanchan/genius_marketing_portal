import { AppLayout } from '@/components/layout/AppLayout';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useCreateLead } from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { Mail, MapPin, Phone, MessageSquare } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { analyticsTheme, trackAnalyticsEvent } from '@/lib/tracking';

const contactSchema = z.object({
  contactName: z.string().min(2, "Name is required"),
  email: z.string().email("Valid email required"),
  company: z.string().min(2, "Company name required"),
  phone: z.string().min(10, "Valid phone required"),
  notes: z.string().min(10, "Please provide more details"),
});

export default function Contact() {
  const createLead = useCreateLead();
  const { toast } = useToast();
  const { theme } = useTheme();

  const form = useForm<z.infer<typeof contactSchema>>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      contactName: '',
      email: '',
      company: '',
      phone: '',
      notes: ''
    }
  });

  const onSubmit = (data: z.infer<typeof contactSchema>) => {
    createLead.mutate({
      data: {
        ...data,
        entryPoint: 'Contact Form'
      }
    }, {
      onSuccess: () => {
        trackAnalyticsEvent('contact_submitted', {
          theme: analyticsTheme(theme),
          location: 'contact_form',
        });
        toast({ title: "Message Sent", description: "Our team will reach out to you shortly." });
        form.reset();
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to send message. Please try again.", variant: "destructive" });
      }
    });
  };

  return (
    <AppLayout>
      <div className="relative overflow-hidden bg-background pt-24 pb-20 border-b border-border">
        <div className="absolute inset-0 bg-dot-pattern opacity-40 pointer-events-none" />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-br from-indigo-100 via-purple-50 to-transparent rounded-full blur-[80px] opacity-50 -translate-y-1/2 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-gradient-to-tr from-[var(--color-core-hr)]/10 to-transparent rounded-full blur-[80px] translate-y-1/3 -translate-x-1/4" />
        
        <div className="container mx-auto px-4 py-12 max-w-6xl relative z-10">
          <div className="grid lg:grid-cols-2 gap-16 items-start">
            <div>
              <div className="text-sm font-bold tracking-wider text-[var(--color-core-hr)] uppercase mb-4 flex items-center gap-2">
                <MessageSquare className="w-4 h-4" /> Get in touch
              </div>
              <h1 className="font-display text-5xl md:text-6xl font-bold mb-6 text-slate-800 leading-tight">
                Let's talk about your <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-core-hr)] to-[var(--color-recruitment)]">HR transformation</span>
              </h1>
              <p className="text-slate-600 text-lg mb-12">
                Whether you have a question about features, trials, pricing, or need a custom implementation, our team is ready to answer all your questions.
              </p>

              <div className="space-y-8">
                <div className="flex gap-6 group">
                  <div className="w-14 h-14 bg-indigo-50 border border-indigo-100 text-[var(--color-core-hr)] rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-sm">
                    <MapPin className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl mb-2 text-slate-800">Corporate HQ</h3>
                    <p className="text-slate-600 leading-relaxed">Genius HRTech Limited<br/>Sector 5, Salt Lake<br/>Kolkata, West Bengal 700091</p>
                  </div>
                </div>
                <div className="flex gap-6 group">
                  <div className="w-14 h-14 bg-pink-50 border border-pink-100 text-pink-600 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-sm">
                    <Mail className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl mb-2 text-slate-800">Email Us</h3>
                    <p className="text-slate-600 leading-relaxed"><a href="mailto:hello@geniuspayhr.com" className="hover:text-pink-600 transition-colors">hello@geniuspayhr.com</a><br/><a href="mailto:support@geniuspayhr.com" className="hover:text-pink-600 transition-colors">support@geniuspayhr.com</a></p>
                  </div>
                </div>
                <div className="flex gap-6 group">
                  <div className="w-14 h-14 bg-amber-50 border border-amber-100 text-amber-600 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-sm">
                    <Phone className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl mb-2 text-slate-800">Call Us</h3>
                    <p className="text-slate-600 leading-relaxed">+91 1800 123 4567<br/>Mon-Fri, 9am - 6pm IST</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 p-8 md:p-12 rounded-3xl shadow-xl shadow-slate-200/50">
              <h3 className="font-display text-3xl font-bold mb-8 text-slate-800">Send a message</h3>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField control={form.control} name="contactName" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-700">Full Name <span className="text-red-500">*</span></FormLabel>
                      <FormControl><Input className="h-12 bg-slate-50 border-slate-200" placeholder="John Doe" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-slate-700">Work Email <span className="text-red-500">*</span></FormLabel>
                        <FormControl><Input className="h-12 bg-slate-50 border-slate-200" type="email" placeholder="john@company.com" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="phone" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-slate-700">Phone Number <span className="text-red-500">*</span></FormLabel>
                        <FormControl><Input className="h-12 bg-slate-50 border-slate-200" placeholder="+91..." {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="company" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-700">Company Name <span className="text-red-500">*</span></FormLabel>
                      <FormControl><Input className="h-12 bg-slate-50 border-slate-200" placeholder="Acme Corp" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="notes" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-slate-700">How can we help? <span className="text-red-500">*</span></FormLabel>
                      <FormControl><Textarea className="min-h-[140px] bg-slate-50 border-slate-200 resize-y" placeholder="Tell us about your requirements..." {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <Button type="submit" className="w-full h-14 rounded-full text-base font-bold bg-[var(--color-core-hr)] hover:bg-[var(--color-core-hr)]/90 text-white border-0 shadow-lg shadow-[var(--color-core-hr)]/20 mt-4" disabled={createLead.isPending}>
                    {createLead.isPending ? "Sending..." : "Send Message"}
                  </Button>
                </form>
              </Form>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
