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
import { Calendar, Clock, Video, Building2, CheckCircle } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useTheme } from '@/components/ThemeProvider';
import { analyticsTheme, trackAnalyticsEvent } from '@/lib/tracking';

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
  
  const [step, setStep] = useState(1);
  const [selectedSlots, setSelectedSlots] = useState<{start: string, end: string}[]>([]);
  const [leadId, setLeadId] = useState<string | null>(null);

  const form = useForm<z.infer<typeof leadSchema>>({
    resolver: zodResolver(leadSchema),
    defaultValues: { contactName: '', email: '', company: '', phone: '', mode: 'online' }
  });

  // Flatten slots from all BDs for simplicity of calendar view in prototype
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
      <div className="relative overflow-hidden bg-background pt-24 pb-20 border-b border-border">
        <div className="absolute inset-0 bg-dot-pattern opacity-40 pointer-events-none" />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-br from-indigo-100 via-pink-50 to-transparent rounded-full blur-[80px] opacity-50 -translate-y-1/2 translate-x-1/3" />
        <div className="container mx-auto px-4 max-w-4xl text-center relative z-10">
          <div className="text-sm font-bold tracking-wider text-[var(--color-core-hr)] uppercase mb-4">Book a Demo</div>
          <h1 className="font-display text-5xl md:text-6xl font-bold mb-6 text-slate-800">
            See GeniusPayHR <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-core-hr)] to-[var(--color-recruitment)]">in action</span>
          </h1>
          <p className="text-slate-600 text-lg md:text-xl mb-8">Book a personalized 30-minute walkthrough with our product experts.</p>
          
          <div className="flex justify-center gap-3 mb-12">
            <div className={`h-2 w-16 rounded-full transition-colors duration-500 ${step >= 1 ? 'bg-[var(--color-core-hr)]' : 'bg-slate-200'}`} />
            <div className={`h-2 w-16 rounded-full transition-colors duration-500 ${step >= 2 ? 'bg-[var(--color-core-hr)]' : 'bg-slate-200'}`} />
            <div className={`h-2 w-16 rounded-full transition-colors duration-500 ${step >= 3 ? 'bg-[var(--color-core-hr)]' : 'bg-slate-200'}`} />
          </div>

          <div className="bg-white border border-slate-200 shadow-xl shadow-slate-200/50 rounded-3xl p-6 sm:p-8 md:p-12 text-left relative z-20">
            {step === 1 && (
              <div className="animate-in fade-in slide-in-from-bottom-4">
                <h3 className="text-2xl font-display font-bold mb-8 text-slate-800">Step 1: Your Details</h3>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(handleLeadSubmit)} className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">
                      <FormField control={form.control} name="contactName" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-slate-700">Full Name <span className="text-red-500">*</span></FormLabel>
                          <FormControl><Input className="h-12 bg-slate-50 border-slate-200" placeholder="John Doe" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="company" render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-slate-700">Company Name <span className="text-red-500">*</span></FormLabel>
                          <FormControl><Input className="h-12 bg-slate-50 border-slate-200" placeholder="Acme Corp" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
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
                    <FormField control={form.control} name="mode" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-slate-700">Preferred Demo Mode</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="h-12 bg-slate-50 border-slate-200">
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
                    <div className="flex justify-end pt-6">
                      <Button type="submit" size="lg" className="rounded-full h-12 px-8 font-bold bg-[var(--color-core-hr)] hover:bg-[var(--color-core-hr)]/90 text-white border-0" disabled={createLead.isPending}>
                        {createLead.isPending ? "Processing..." : "Continue to Calendar"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </div>
            )}

            {step === 2 && (
              <div className="animate-in fade-in slide-in-from-right-8">
                <h3 className="text-2xl font-display font-bold mb-2 text-slate-800">Step 2: Choose 2-3 preferred slots</h3>
                <p className="text-slate-500 mb-8">Select a few times that work for you. Our team will confirm the final slot.</p>
                
                {isLoading ? (
                  <div className="h-64 flex items-center justify-center text-slate-400">
                    <div className="animate-pulse flex flex-col items-center gap-4">
                      <Calendar className="w-8 h-8" />
                      <span>Loading calendar...</span>
                    </div>
                  </div>
                ) : allSlots.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 border border-dashed border-slate-300 bg-slate-50 rounded-2xl">No slots available right now. We will reach out to schedule manually.</div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
                    {allSlots.map((slot, i) => {
                      const isSelected = selectedSlots.some(s => s.start === slot.start);
                      const d = parseISO(slot.start);
                      return (
                        <button
                          key={i}
                          onClick={() => toggleSlot(slot)}
                          className={`p-4 rounded-2xl border text-left transition-all ${isSelected ? 'border-[var(--color-core-hr)] bg-indigo-50 shadow-sm' : 'border-slate-200 bg-white hover:border-[var(--color-core-hr)]/50 hover:bg-slate-50'}`}
                        >
                          <div className={`font-semibold mb-1 ${isSelected ? 'text-[var(--color-core-hr)]' : 'text-slate-700'}`}>{format(d, 'MMM d, yyyy')}</div>
                          <div className={`text-sm flex items-center gap-1.5 ${isSelected ? 'text-indigo-600' : 'text-slate-500'}`}>
                            <Clock className="w-3.5 h-3.5" /> {format(d, 'h:mm a')}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
                
                <div className="flex flex-col sm:flex-row justify-between items-center pt-8 border-t border-slate-100 gap-6">
                  <div className="text-sm font-bold text-slate-600 bg-slate-100 px-4 py-2 rounded-full">
                    <span className={selectedSlots.length > 0 ? "text-[var(--color-core-hr)]" : ""}>{selectedSlots.length}</span>/3 slots selected
                  </div>
                  <div className="flex w-full sm:w-auto gap-4">
                    <Button variant="outline" className="rounded-full flex-1 sm:flex-none font-bold" onClick={() => setStep(1)}>Back</Button>
                    <Button className="rounded-full flex-1 sm:flex-none font-bold bg-[var(--color-core-hr)] hover:bg-[var(--color-core-hr)]/90 text-white border-0" onClick={handleBookDemo} disabled={selectedSlots.length < 2 || createDemo.isPending}>
                      {createDemo.isPending ? "Booking..." : "Confirm Booking"}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="text-center py-12 animate-in zoom-in-95">
                <div className="w-24 h-24 bg-green-100 text-[var(--color-payroll)] rounded-full flex items-center justify-center mx-auto mb-8 relative">
                  <div className="absolute inset-0 border-4 border-green-200 rounded-full animate-ping opacity-20"></div>
                  <CheckCircle className="w-12 h-12" />
                </div>
                <h3 className="text-3xl font-display font-bold mb-4 text-slate-800">Pending Confirmation</h3>
                <p className="text-slate-600 text-lg mb-10 max-w-md mx-auto">
                  We've received your request! Our team is reviewing the slots and will send a calendar invite shortly.
                </p>
                <div className="bg-slate-50 border border-slate-100 p-8 rounded-3xl inline-block text-left mb-8 max-w-md w-full">
                  <div className="font-bold text-slate-800 mb-4 text-lg">What happens next?</div>
                  <ul className="text-sm text-slate-600 space-y-4">
                    <li className="flex items-center gap-3"><CheckCircle className="w-5 h-5 text-[var(--color-core-hr)]" /> You'll receive an email confirmation</li>
                    <li className="flex items-center gap-3"><CheckCircle className="w-5 h-5 text-[var(--color-core-hr)]" /> Calendar invite with meeting link</li>
                    <li className="flex items-center gap-3"><CheckCircle className="w-5 h-5 text-[var(--color-core-hr)]" /> Brief discovery call (optional)</li>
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
