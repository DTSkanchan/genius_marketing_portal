import { cn } from '@/lib/utils';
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
import { Mail, MapPin, Phone, MessageSquare, Send } from 'lucide-react';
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
  const isKaleido = theme === 'kaleido';
  const isHuman = theme === 'human';
  const isPrism = theme === 'prism';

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
      <div className={cn("relative overflow-hidden pt-32 pb-24", isPrism ? "bg-slate-950 text-white border-b-4 border-b-primary/20" : isHuman ? "bg-background text-foreground border-none" : "bg-slate-950 text-white border-b border-white/10")}>
        <div className="absolute inset-0 bg-dot-pattern opacity-20 pointer-events-none" />
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-gradient-to-bl from-[var(--color-core-hr)]/30 via-[var(--color-highlight)]/10 to-transparent rounded-full blur-[120px] opacity-80 -translate-y-1/3 translate-x-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-gradient-to-tr from-[var(--color-payroll)]/20 to-transparent rounded-full blur-[100px] translate-y-1/3 -translate-x-1/4 pointer-events-none" />

        {isHuman && (
          <div className="absolute top-0 left-0 w-1/3 h-full opacity-10 pointer-events-none mix-blend-multiply hidden lg:block" style={{ backgroundImage: "url('/assets/human-india-meeting.webp')", backgroundSize: "cover", backgroundPosition: "center", maskImage: "linear-gradient(to right, black, transparent)", WebkitMaskImage: "linear-gradient(to right, black, transparent)" }} />
        )}

        <div className="container mx-auto px-4 max-w-7xl relative z-10">
          <div className="grid lg:grid-cols-2 gap-16 lg:gap-24 items-center">

            {/* Left Side: Vibe & Info */}
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 mb-8 backdrop-blur-md">
                <MessageSquare className="w-4 h-4 text-pink-400" />
                <span className="text-sm font-bold tracking-wide uppercase text-white">Get in Touch</span>
              </div>
              <h1 className="font-display text-5xl md:text-7xl font-extrabold mb-8 leading-[1.1]">
                Let's talk about <br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-core-hr)] via-purple-400 to-pink-400">your future HR.</span>
              </h1>
              <p className={cn("text-lg md:text-xl mb-16 leading-relaxed max-w-lg", isHuman ? "text-muted-foreground" : "text-slate-300")}>
                Complex payroll? Multi-state compliance? Custom integrations? Our enterprise specialists are ready to architect the perfect solution for your organization.
              </p>

              <div className="grid gap-10">
                <div className="flex gap-6 group">
                  <div className={cn("w-16 h-16 flex items-center justify-center shrink-0 backdrop-blur-sm", isHuman ? "bg-black/5 border border-black/10 rounded-[1.5rem]" : "bg-white/5 border border-white/10 rounded-2xl", "group-hover:bg-[var(--color-core-hr)]/20 group-hover:border-[var(--color-core-hr)]/50 transition-all duration-300")} >
                    <MapPin className="w-7 h-7 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-2xl mb-2">Corporate HQ</h3>
                    <p className="text-muted-foreground text-lg leading-relaxed">Genius HRTech Limited<br/>Sector 5, Salt Lake<br/>Kolkata, West Bengal 700091</p>
                  </div>
                </div>
                <div className="flex gap-6 group">
                  <div className={cn("w-16 h-16 flex items-center justify-center shrink-0 backdrop-blur-sm", isHuman ? "bg-black/5 border border-black/10 rounded-[1.5rem]" : "bg-white/5 border border-white/10 rounded-2xl", "group-hover:bg-pink-500/20 group-hover:border-pink-500/50 transition-all duration-300")} >
                    <Mail className="w-7 h-7 text-pink-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-2xl mb-2">Email Us</h3>
                    <p className="text-muted-foreground text-lg leading-relaxed"><a href="mailto:hello@geniuspayhr.com" className="hover:text-pink-400 transition-colors">hello@geniuspayhr.com</a><br/><a href="mailto:support@geniuspayhr.com" className="hover:text-pink-400 transition-colors">support@geniuspayhr.com</a></p>
                  </div>
                </div>
                <div className="flex gap-6 group">
                  <div className={cn("w-16 h-16 flex items-center justify-center shrink-0 backdrop-blur-sm", isHuman ? "bg-black/5 border border-black/10 rounded-[1.5rem]" : "bg-white/5 border border-white/10 rounded-2xl", "group-hover:bg-amber-500/20 group-hover:border-amber-500/50 transition-all duration-300")} >
                    <Phone className="w-7 h-7 text-amber-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-2xl mb-2">Call Us</h3>
                    <p className="text-muted-foreground text-lg leading-relaxed">+91 1800 123 4567<br/>Mon-Fri, 9am - 6pm IST</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Side: Form */}
            <div className={cn("bg-card p-8 md:p-12 lg:p-16 text-foreground relative", isPrism ? "rounded-none border-t-8 border-t-primary border-x border-b border-border shadow-xl" : isHuman ? "rounded-[3rem] border-0 shadow-2xl" : "rounded-3xl border border-border shadow-2xl shadow-purple-500/10")}>
              <h3 className="font-display text-4xl font-extrabold mb-10">Send a message</h3>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField control={form.control} name="contactName" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground font-semibold">Full Name *</FormLabel>
                      <FormControl><Input className="h-14 rounded-xl bg-muted border-border" placeholder="John Doe" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-foreground font-semibold">Work Email *</FormLabel>
                        <FormControl><Input className="h-14 rounded-xl bg-muted border-border" type="email" placeholder="john@company.com" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="phone" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-foreground font-semibold">Phone Number *</FormLabel>
                        <FormControl><Input className="h-14 rounded-xl bg-muted border-border" placeholder="+91..." {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="company" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground font-semibold">Company Name *</FormLabel>
                      <FormControl><Input className="h-14 rounded-xl bg-muted border-border" placeholder="Acme Corp" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="notes" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-foreground font-semibold">How can we help? *</FormLabel>
                      <FormControl><Textarea className="min-h-[160px] rounded-2xl bg-muted border-border resize-y p-4 text-base" placeholder="Tell us about your requirements, team size, current stack..." {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <Button type="submit" className="w-full h-16 rounded-2xl text-lg font-bold bg-[var(--color-core-hr)] hover:bg-[var(--color-core-hr)]/90 text-white border-0 shadow-xl shadow-[var(--color-core-hr)]/25 hover:-translate-y-0.5 transition-transform mt-8" disabled={createLead.isPending}>
                    {createLead.isPending ? "Sending..." : <span className="flex items-center gap-2">Send Message <Send className="w-5 h-5"/></span>}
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
