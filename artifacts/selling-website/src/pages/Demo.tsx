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
        setLeadId(lead.leadId);
        setStep(2);
      }
    });
  };

  const handleBookDemo = () => {
    if (!leadId || selectedSlots.length === 0) return;
    
    createDemo.mutate({
      data: {
        leadId: leadId,
        preferredSlots: selectedSlots,
        mode: form.getValues().mode,
        aiAssisted: false
      }
    }, {
      onSuccess: () => {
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
      <div className="bg-primary/5 py-12 md:py-20">
        <div className="container mx-auto px-4 max-w-4xl text-center">
          <h1 className="font-display text-4xl md:text-5xl font-bold mb-4">See GeniusPayHR in action</h1>
          <p className="text-muted-foreground text-lg mb-8">Book a personalized 30-minute walkthrough with our product experts.</p>
          
          <div className="flex justify-center gap-2 mb-12">
            <div className={`h-2 w-16 rounded-full ${step >= 1 ? 'bg-primary' : 'bg-border'}`} />
            <div className={`h-2 w-16 rounded-full ${step >= 2 ? 'bg-primary' : 'bg-border'}`} />
            <div className={`h-2 w-16 rounded-full ${step >= 3 ? 'bg-primary' : 'bg-border'}`} />
          </div>

          <div className="bg-card border border-border shadow-xl rounded-3xl p-6 md:p-10 text-left">
            {step === 1 && (
              <div>
                <h3 className="text-2xl font-display font-bold mb-6">Step 1: Your Details</h3>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(handleLeadSubmit)} className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">
                      <FormField control={form.control} name="contactName" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name *</FormLabel>
                          <FormControl><Input placeholder="John Doe" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="company" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Name *</FormLabel>
                          <FormControl><Input placeholder="Acme Corp" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="email" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Work Email *</FormLabel>
                          <FormControl><Input type="email" placeholder="john@company.com" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="phone" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number *</FormLabel>
                          <FormControl><Input placeholder="+91..." {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                    <FormField control={form.control} name="mode" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preferred Demo Mode</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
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
                    <div className="flex justify-end pt-4">
                      <Button type="submit" size="lg" disabled={createLead.isPending}>
                        {createLead.isPending ? "Processing..." : "Continue to Calendar"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </div>
            )}

            {step === 2 && (
              <div>
                <h3 className="text-2xl font-display font-bold mb-2">Step 2: Choose 2-3 preferred slots</h3>
                <p className="text-muted-foreground mb-6">Select a few times that work for you. Our team will confirm the final slot.</p>
                
                {isLoading ? (
                  <div className="h-64 flex items-center justify-center text-muted-foreground">Loading calendar...</div>
                ) : allSlots.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-xl">No slots available right now. We will reach out to schedule manually.</div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8">
                    {allSlots.map((slot, i) => {
                      const isSelected = selectedSlots.some(s => s.start === slot.start);
                      const d = parseISO(slot.start);
                      return (
                        <button
                          key={i}
                          onClick={() => toggleSlot(slot)}
                          className={`p-4 rounded-xl border text-left transition-all ${isSelected ? 'border-primary bg-primary/5 shadow-sm' : 'border-border bg-white hover:border-primary/50'}`}
                        >
                          <div className="font-semibold text-foreground mb-1">{format(d, 'MMM d, yyyy')}</div>
                          <div className="text-sm text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {format(d, 'h:mm a')}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
                
                <div className="flex justify-between items-center pt-6 border-t border-border">
                  <div className="text-sm font-medium">
                    {selectedSlots.length}/3 slots selected
                  </div>
                  <div className="flex gap-4">
                    <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
                    <Button onClick={handleBookDemo} disabled={selectedSlots.length === 0 || createDemo.isPending}>
                      {createDemo.isPending ? "Booking..." : "Confirm Booking"}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="text-center py-12">
                <div className="w-20 h-20 bg-success/10 text-success rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-10 h-10" />
                </div>
                <h3 className="text-3xl font-display font-bold mb-4">Pending Confirmation</h3>
                <p className="text-muted-foreground text-lg mb-8 max-w-md mx-auto">
                  We've received your request! Our team is reviewing the slots and will send a calendar invite shortly.
                </p>
                <div className="bg-muted p-6 rounded-2xl inline-block text-left mb-8">
                  <div className="font-semibold mb-2">What happens next?</div>
                  <ul className="text-sm text-muted-foreground space-y-2">
                    <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-primary" /> You'll receive an email confirmation</li>
                    <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-primary" /> Calendar invite with meeting link</li>
                    <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-primary" /> Brief discovery call (optional)</li>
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
