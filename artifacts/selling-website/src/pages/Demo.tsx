import { AppLayout } from '@/components/layout/AppLayout';
import { useState } from 'react';
import { useGetDemoAvailability, useCreateLead, useCreateDemoRequest } from '@workspace/api-client-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar, Clock, CheckCircle, ShieldCheck, Zap, Users } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useTheme } from '@/components/ThemeProvider';
import { analyticsTheme, trackAnalyticsEvent } from '@/lib/tracking';
import { cn } from '@/lib/utils';

const leadSchema = z.object({
  contactName: z.string().min(2, "Name required"),
  email: z.string().email("Valid email required"),
  company: z.string().min(2, "Company required"),
  phone: z.string().min(10, "Phone required"),
  mode: z.enum(['online', 'onsite'])
});

export default function Demo() {
  const { data: availabilities, isLoading } = useGetDemoAvailability();
  const createLead = useCreateLead();
  const createDemo = useCreateDemoRequest();
  const { theme } = useTheme();
  const isKaleido = theme === 'kaleido';
  const isHuman = theme === 'human';
  const isPrism = theme === 'prism';

  const [step, setStep] = useState(1);
  const [selectedSlots, setSelectedSlots] = useState<{start: string, end: string}[]>([]);
  const [leadId, setLeadId] = useState<string | null>(null);

  const form = useForm<z.infer<typeof leadSchema>>({
    resolver: zodResolver(leadSchema),
    defaultValues: { contactName: '', email: '', company: '', phone: '', mode: 'online' }
  });

  const allSlots = availabilities?.flatMap(a => a.availableSlots) || [];

  const handleLeadSubmit = (data: z.infer<typeof leadSchema>) => {
    createLead.mutate({
      data: {
        contactName: data.contactName,
        email: data.email,
        company: data.company,
        phone: data.phone,
        entryPoint: 'Demo Booking'
      }
    }, {
      onSuccess: (lead) => {
        trackAnalyticsEvent('demo_lead_submitted', {
          theme: analyticsTheme(theme),
          location: 'demo_form',
          mode: data.mode,
        });
        setLeadId(lead.leadId);
        setStep(2);
      }
    });
  };

  const handleBookDemo = () => {
    if (!leadId || selectedSlots.length < 2) return;

    createDemo.mutate({
      data: {
        leadId: leadId,
        preferredSlots: selectedSlots,
        mode: form.getValues().mode,
        aiAssisted: false
      }
    }, {
      onSuccess: () => {
        trackAnalyticsEvent('demo_booked', {
          theme: analyticsTheme(theme),
          location: 'demo_booking',
          mode: form.getValues().mode,
        });
        setStep(3);
      }
    });
  };

  const toggleSlot = (slot: {start: string, end: string}) => {
    const exists = selectedSlots.some(s => s.start === slot.start);
    if (exists) {
      setSelectedSlots(selectedSlots.filter(s => s.start !== slot.start));
    } else if (selectedSlots.length < 3) {
      setSelectedSlots([...selectedSlots, slot]);
    }
  };

  return (
    <AppLayout>
      <div className="flex min-h-[calc(100vh-80px)] bg-muted dark:bg-background">

        {/* Left Side: Rich Dashboard Vibe & Trust */}
        <div className={cn("hidden lg:flex w-1/2 flex-col justify-between p-12 xl:p-20 relative overflow-hidden", isPrism ? "bg-slate-950 text-white border-r border-slate-800" : isHuman ? "bg-background text-foreground" : "bg-slate-950 text-white")}>
          <div className="absolute inset-0 bg-dot-pattern opacity-20 pointer-events-none" />
          <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[var(--color-core-hr)]/30 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/3 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-[var(--color-recruitment)]/20 rounded-full blur-[80px] translate-y-1/3 -translate-x-1/4 pointer-events-none" />

          {isHuman && (
            <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none mix-blend-multiply" style={{ backgroundImage: "url('/assets/human-india-advisory.webp')", backgroundSize: "cover", backgroundPosition: "center", maskImage: "radial-gradient(ellipse at top left, black, transparent)", WebkitMaskImage: "radial-gradient(ellipse at top left, black, transparent)" }} />
          )}

          <div className="relative z-10">
            <h2 className="font-display text-4xl xl:text-6xl font-extrabold mb-8 leading-[1.1]">
              See how top HR teams <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-core-hr)] to-[var(--color-recruitment)]">work faster.</span>
            </h2>
            <p className={cn("text-lg mb-16 max-w-md leading-relaxed", isHuman ? "text-muted-foreground" : "text-slate-300")}>
              In this 30-minute tailored walkthrough, our experts will show you exactly how GeniusPayHR solves your specific challenges.
            </p>

            <div className="space-y-10">
              <div className="flex gap-5">
                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 backdrop-blur-md border", isHuman ? "bg-black/5 border-black/10" : "bg-white/10 border-white/20")}>
                  <ShieldCheck className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <h4 className="font-bold text-xl mb-1">Tailored to your setup</h4>
                  <p className="text-muted-foreground text-sm leading-relaxed">We skip the fluff and show you the workflows relevant to your industry and scale.</p>
                </div>
              </div>
              <div className="flex gap-5">
                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 backdrop-blur-md border", isHuman ? "bg-black/5 border-black/10" : "bg-white/10 border-white/20")}>
                  <Zap className="w-6 h-6 text-amber-400" />
                </div>
                <div>
                  <h4 className="font-bold text-xl mb-1">Live Q&A</h4>
                  <p className="text-muted-foreground text-sm leading-relaxed">Bring your toughest compliance questions and data migration concerns.</p>
                </div>
              </div>
              <div className="flex gap-5">
                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 backdrop-blur-md border", isHuman ? "bg-black/5 border-black/10" : "bg-white/10 border-white/20")}>
                  <Users className="w-6 h-6 text-green-400" />
                </div>
                <div>
                  <h4 className="font-bold text-xl mb-1">Invite your team</h4>
                  <p className="text-muted-foreground text-sm leading-relaxed">Add colleagues to the invite so stakeholders can evaluate the platform together.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-12 border-t border-white/10 mt-12">
             <div className="flex items-center gap-4">
               <div className="flex -space-x-3">
                 {[1,2,3,4].map(i => (
                   <div key={i} className="w-10 h-10 rounded-full border-2 border-slate-900 bg-slate-800 flex items-center justify-center">
                     <span className="text-xs font-bold">{i}</span>
                   </div>
                 ))}
               </div>
               <p className={cn("text-sm font-medium", isHuman ? "text-muted-foreground" : "text-slate-300")}>Join 500+ HR leaders who upgraded this year.</p>
             </div>
          </div>
        </div>

        {/* Right Side: Multi-step form */}
        <div className="w-full lg:w-1/2 flex flex-col justify-center p-6 sm:p-12 xl:p-24 relative z-20">
          <div className="max-w-xl w-full mx-auto">

            {/* Progress Bar */}
            <div className="flex justify-between gap-3 mb-16">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex-1 h-2 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                  <div className={cn("h-full transition-all duration-700 ease-in-out", step >= i ? "bg-[var(--color-core-hr)]" : "bg-transparent")} />
                </div>
              ))}
            </div>

            {step === 1 && (
              <div className="animate-in fade-in slide-in-from-bottom-8 duration-500">
                <h3 className="font-display text-4xl font-extrabold mb-4 text-foreground">Let's get introduced</h3>
                <p className="text-muted-foreground mb-10 text-lg">Tell us a bit about yourself so we can prepare the right demo environment.</p>

                <Form {...form}>
                  <form onSubmit={form.handleSubmit(handleLeadSubmit)} className="space-y-6">
                    <div className="grid sm:grid-cols-2 gap-6">
                      <FormField control={form.control} name="contactName" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground font-semibold">Full Name *</FormLabel>
                          <FormControl><Input className="h-14 rounded-xl bg-card border-border shadow-sm" placeholder="John Doe" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="company" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-foreground font-semibold">Company Name *</FormLabel>
                          <FormControl><Input className="h-14 rounded-xl bg-card border-border shadow-sm" placeholder="Acme Corp" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                    <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-foreground font-semibold">Work Email *</FormLabel>
                        <FormControl><Input className="h-14 rounded-xl bg-card border-border shadow-sm" type="email" placeholder="john@company.com" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="phone" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-foreground font-semibold">Phone Number *</FormLabel>
                        <FormControl><Input className="h-14 rounded-xl bg-card border-border shadow-sm" placeholder="+91..." {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="mode" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-foreground font-semibold">Preferred Demo Mode</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-14 rounded-xl bg-card border-border shadow-sm">
                              <SelectValue placeholder="Select mode" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="online">Online (Zoom / Google Meet)</SelectItem>
                            <SelectItem value="onsite">On-site (At your office)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <div className="pt-6">
                      <Button type="submit" className="w-full h-16 rounded-2xl text-lg font-bold bg-slate-900 dark:bg-white text-white dark:text-foreground shadow-xl hover:-translate-y-0.5 transition-transform" disabled={createLead.isPending}>
                        {createLead.isPending ? "Processing..." : "Continue to Calendar"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </div>
            )}

            {step === 2 && (
              <div className="animate-in fade-in slide-in-from-right-12 duration-500">
                <h3 className="text-4xl font-display font-extrabold mb-4 text-foreground">Choose your time</h3>
                <p className="text-muted-foreground mb-10 text-lg">Select 2-3 preferred slots. Our team will review and send a confirmed invite shortly.</p>

                {isLoading ? (
                  <div className="h-64 flex items-center justify-center text-muted-foreground bg-card rounded-3xl border border-border shadow-sm">
                    <div className="animate-pulse flex flex-col items-center gap-4">
                      <Calendar className="w-10 h-10 text-[var(--color-core-hr)]" />
                      <span className="font-semibold">Loading available slots...</span>
                    </div>
                  </div>
                ) : allSlots.length === 0 ? (
                  <div className="text-center py-16 px-8 text-muted-foreground border-2 border-dashed border-slate-300 dark:border-slate-700 bg-card rounded-3xl">
                    <Calendar className="w-12 h-12 mx-auto mb-4 text-slate-300 dark:text-muted-foreground" />
                    <h4 className="font-bold text-foreground mb-2">No slots available</h4>
                    <p>We're currently fully booked online. We will reach out manually via phone to schedule your demo.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4 mb-10">
                    {allSlots.map((slot, i) => {
                      const isSelected = selectedSlots.some(s => s.start === slot.start);
                      const d = parseISO(slot.start);
                      return (
                        <button
                          key={i}
                          onClick={() => toggleSlot(slot)}
                          className={cn(
                            "p-5 rounded-2xl border-2 text-left transition-all duration-200 relative overflow-hidden",
                            isSelected
                              ? "border-[var(--color-core-hr)] bg-[var(--color-core-hr)]/5 shadow-md scale-[1.02]"
                              : "border-border bg-card hover:border-slate-300 dark:hover:border-slate-700 hover:bg-muted dark:hover:bg-slate-800"
                          )}
                        >
                          {isSelected && <div className="absolute top-0 right-0 w-8 h-8 bg-[var(--color-core-hr)] rounded-bl-full flex items-start justify-end p-1.5"><CheckCircle className="w-3 h-3 text-white" /></div>}
                          <div className={cn("font-bold text-lg mb-1.5", isSelected ? "text-[var(--color-core-hr)]" : "text-foreground")}>{format(d, 'MMM d, yyyy')}</div>
                          <div className={cn("text-sm font-medium flex items-center gap-2", isSelected ? "text-[var(--color-core-hr)]/80" : "text-muted-foreground")}>
                            <Clock className="w-4 h-4" /> {format(d, 'h:mm a')}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row justify-between items-center gap-6 p-6 bg-muted rounded-2xl border border-border">
                  <div className="text-sm font-bold text-muted-foreground">
                    <span className={cn("text-lg font-black mr-1", selectedSlots.length >= 2 ? "text-green-600 dark:text-green-400" : selectedSlots.length > 0 ? "text-amber-500" : "")}>{selectedSlots.length}</span>
                    <span className="opacity-50">/ 3 slots selected</span>
                  </div>
                  <div className="flex w-full sm:w-auto gap-3">
                    <Button variant="outline" className="rounded-xl h-12 px-6 font-bold" onClick={() => setStep(1)}>Back</Button>
                    <Button className="rounded-xl h-12 px-8 font-bold bg-[var(--color-core-hr)] hover:bg-[var(--color-core-hr)]/90 text-white border-0 shadow-lg shadow-[var(--color-core-hr)]/25" onClick={handleBookDemo} disabled={selectedSlots.length < 2 || createDemo.isPending}>
                      {createDemo.isPending ? "Booking..." : "Confirm"}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="text-center py-12 animate-in zoom-in-95 duration-500">
                <div className="w-28 h-28 bg-green-50 dark:bg-green-900/20 text-green-500 rounded-full flex items-center justify-center mx-auto mb-8 border border-green-100 dark:border-green-800 relative">
                  <div className="absolute inset-0 border-4 border-green-100 dark:border-green-800 rounded-full animate-ping opacity-50 duration-1000"></div>
                  <CheckCircle className="w-14 h-14 relative z-10" />
                </div>
                <h3 className="text-4xl font-display font-extrabold mb-6 text-foreground">Request Received</h3>
                <p className="text-muted-foreground text-lg mb-12 max-w-md mx-auto leading-relaxed">
                  Our team is reviewing your preferred slots. You'll receive a calendar invite within 2 hours during business days.
                </p>

                <div className="bg-card border border-border p-8 rounded-3xl text-left shadow-sm">
                  <div className="font-bold text-foreground mb-6 text-xl">What to expect next:</div>
                  <ul className="space-y-6">
                     <li className="flex items-start gap-4">
                       <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5"><span className="text-sm font-bold">1</span></div>
                       <div><p className="font-bold text-foreground">Confirmation Email</p><p className="text-sm text-muted-foreground mt-1">Check your inbox for the calendar invite link.</p></div>
                     </li>
                     <li className="flex items-start gap-4">
                       <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5"><span className="text-sm font-bold">2</span></div>
                       <div><p className="font-bold text-foreground">Discovery Call (Optional)</p><p className="text-sm text-muted-foreground mt-1">A quick 5-min prep call to customize your demo.</p></div>
                     </li>
                     <li className="flex items-start gap-4">
                       <div className="w-8 h-8 rounded-full bg-[var(--color-core-hr)] text-white flex items-center justify-center shrink-0 mt-0.5"><span className="text-sm font-bold">3</span></div>
                       <div><p className="font-bold text-[var(--color-core-hr)]">Live Walkthrough</p><p className="text-sm text-muted-foreground mt-1">Your dedicated product expert session.</p></div>
                     </li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
