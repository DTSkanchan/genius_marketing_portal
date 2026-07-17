import { AppLayout } from '@/components/layout/AppLayout';
import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useGetPackages, useValidateCoupon, useCreateOrder, usePayOrder, useGetOrder, getGetOrderQueryKey } from '@workspace/api-client-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { CheckCircle, ShieldCheck, FileText, Download } from 'lucide-react';

const checkoutSchema = z.object({
  company: z.string().min(2, "Company required"),
  contactName: z.string().min(2, "Name required"),
  email: z.string().email("Valid email required"),
  phone: z.string().min(10, "Phone required"),
  gstin: z.string().optional(),
  state: z.string().min(2, "State required for GST"),
  gateway: z.enum(['razorpay', 'stripe'])
});

export default function Checkout() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const packageId = searchParams.get('packageId');
  const initialCycle = (searchParams.get('cycle') as 'monthly' | 'quarterly' | 'annual') || 'annual';
  
  const { data: packages, isLoading } = useGetPackages();
  const validateCoupon = useValidateCoupon();
  const createOrder = useCreateOrder();
  const payOrder = usePayOrder();

  const [coupon, setCoupon] = useState('');
  const [discountPct, setDiscountPct] = useState(0);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [step, setStep] = useState<'details' | 'payment' | 'success'>('details');

  // Load the created order to display the invoice details on success
  const { data: finalOrder } = useGetOrder(orderId || '', { query: { enabled: !!orderId && step === 'success', queryKey: getGetOrderQueryKey(orderId || '') }});

  const form = useForm<z.infer<typeof checkoutSchema>>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { company: '', contactName: '', email: '', phone: '', gstin: '', state: '', gateway: 'razorpay' }
  });

  const selectedPackage = packages?.find(p => p.id === packageId);

  if (isLoading || !selectedPackage) {
    return <AppLayout><div className="flex justify-center py-32">Loading...</div></AppLayout>;
  }

  const basePrice = selectedPackage.prices[initialCycle];
  const discountAmt = basePrice * (discountPct / 100);
  const taxableAmt = basePrice - discountAmt;
  const gstAmt = taxableAmt * 0.18;
  const totalAmt = taxableAmt + gstAmt;

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(amount);
  };

  const handleApplyCoupon = () => {
    if (!coupon) return;
    validateCoupon.mutate({
      data: { code: coupon, packageId: selectedPackage.id, billingCycle: initialCycle }
    }, {
      onSuccess: (res) => {
        if (res.valid) setDiscountPct(res.discountPercent);
        else alert(res.message);
      }
    });
  };

  const onDetailsSubmit = (data: z.infer<typeof checkoutSchema>) => {
    createOrder.mutate({
      data: {
        packageId: selectedPackage.id,
        billingCycle: initialCycle,
        couponCode: discountPct > 0 ? coupon : undefined,
        company: data.company,
        contactName: data.contactName,
        email: data.email,
        phone: data.phone,
        gstin: data.gstin,
        state: data.state,
        gateway: data.gateway
      }
    }, {
      onSuccess: (res) => {
        setOrderId(res.orderId);
        setStep('payment');
      }
    });
  };

  const simulatePayment = () => {
    if (!orderId) return;
    payOrder.mutate({ orderId }, {
      onSuccess: () => {
        setStep('success');
      }
    });
  };

  return (
    <AppLayout>
      <div className="bg-background min-h-screen py-12 border-t border-border">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="mb-8">
            <h1 className="font-display text-3xl font-bold">Secure Checkout</h1>
            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-2">
              <span className={step === 'details' ? "text-foreground font-medium" : ""}>1. Details</span>
              <span className="opacity-50">/</span>
              <span className={step === 'payment' ? "text-foreground font-medium" : ""}>2. Payment</span>
              <span className="opacity-50">/</span>
              <span className={step === 'success' ? "text-success font-medium" : ""}>3. Success</span>
            </div>
          </div>

          {step === 'success' ? (
            <div className="bg-card border border-border rounded-3xl p-12 text-center max-w-2xl mx-auto shadow-xl">
              <div className="w-20 h-20 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-10 h-10 text-success" />
              </div>
              <h2 className="font-display text-3xl font-bold mb-4">Payment Successful!</h2>
              <p className="text-muted-foreground mb-8">Your subscription to {selectedPackage.name} is now active. We've emailed your invoice and setup instructions.</p>
              
              {finalOrder && (
                <div className="bg-muted p-6 rounded-2xl text-left mb-8 border border-border/50">
                  <div className="flex justify-between py-2 border-b border-border/50">
                    <span className="text-muted-foreground">Order ID</span>
                    <span className="font-mono font-medium">{finalOrder.orderId}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border/50">
                    <span className="text-muted-foreground">Amount Paid</span>
                    <span className="font-bold">{formatPrice(finalOrder.total)}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-muted-foreground">Transaction ID</span>
                    <span className="font-mono text-sm">{finalOrder.gatewayTxnId || 'N/A'}</span>
                  </div>
                </div>
              )}
              
              <Button size="lg" className="w-full">
                <Download className="w-4 h-4 mr-2" /> Download Tax Invoice
              </Button>
            </div>
          ) : (
            <div className="grid lg:grid-cols-12 gap-12 items-start">
              {/* Left Column - Form */}
              <div className="lg:col-span-7 space-y-8">
                {step === 'details' && (
                  <div className="bg-card border border-border p-8 rounded-3xl shadow-sm">
                    <h3 className="text-xl font-bold mb-6">Billing Details</h3>
                    <Form {...form}>
                      <form id="checkout-form" onSubmit={form.handleSubmit(onDetailsSubmit)} className="space-y-6">
                        <div className="grid md:grid-cols-2 gap-6">
                          <FormField control={form.control} name="contactName" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Full Name *</FormLabel>
                              <FormControl><Input {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <FormField control={form.control} name="company" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Company Name *</FormLabel>
                              <FormControl><Input {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                        </div>
                        <div className="grid md:grid-cols-2 gap-6">
                          <FormField control={form.control} name="email" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Billing Email *</FormLabel>
                              <FormControl><Input type="email" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <FormField control={form.control} name="phone" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Phone *</FormLabel>
                              <FormControl><Input {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                        </div>
                        
                        <div className="border-t border-border pt-6 mt-6">
                          <h4 className="font-semibold mb-4">Tax Information</h4>
                          <div className="grid md:grid-cols-2 gap-6">
                            <FormField control={form.control} name="gstin" render={({ field }) => (
                              <FormItem>
                                <FormLabel>GSTIN (Optional)</FormLabel>
                                <FormControl><Input placeholder="22AAAAA0000A1Z5" className="uppercase" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="state" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Billing State *</FormLabel>
                                <FormControl><Input placeholder="e.g. Maharashtra" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>
                        </div>

                        <div className="border-t border-border pt-6 mt-6">
                          <h4 className="font-semibold mb-4">Payment Method</h4>
                          <FormField control={form.control} name="gateway" render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex gap-4">
                                  <FormItem className="flex items-center space-x-3 space-y-0 border border-border p-4 rounded-xl flex-1 cursor-pointer hover:bg-muted/50 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5">
                                    <FormControl><RadioGroupItem value="razorpay" /></FormControl>
                                    <FormLabel className="font-normal cursor-pointer w-full">Razorpay (India)</FormLabel>
                                  </FormItem>
                                  <FormItem className="flex items-center space-x-3 space-y-0 border border-border p-4 rounded-xl flex-1 cursor-pointer hover:bg-muted/50 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5">
                                    <FormControl><RadioGroupItem value="stripe" /></FormControl>
                                    <FormLabel className="font-normal cursor-pointer w-full">Stripe (International)</FormLabel>
                                  </FormItem>
                                </RadioGroup>
                              </FormControl>
                            </FormItem>
                          )} />
                        </div>
                      </form>
                    </Form>
                  </div>
                )}

                {step === 'payment' && (
                  <div className="bg-card border border-border p-8 rounded-3xl shadow-sm text-center">
                    <ShieldCheck className="w-16 h-16 text-primary mx-auto mb-6" />
                    <h3 className="text-2xl font-bold mb-4">Simulate Payment Gateway</h3>
                    <p className="text-muted-foreground mb-8 max-w-md mx-auto">This is a test environment. Clicking the button below will simulate a successful payment via {form.getValues().gateway}.</p>
                    
                    <Button size="lg" className="w-full max-w-md h-14 text-lg" onClick={simulatePayment} disabled={payOrder.isPending}>
                      {payOrder.isPending ? "Processing..." : `Pay ${formatPrice(totalAmt)} securely`}
                    </Button>
                  </div>
                )}
              </div>

              {/* Right Column - Order Summary */}
              <div className="lg:col-span-5">
                <div className="bg-card border border-border p-8 rounded-3xl shadow-sm sticky top-24">
                  <h3 className="text-xl font-bold mb-6">Order Summary</h3>
                  
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <div className="font-semibold">{selectedPackage.name} Plan</div>
                      <div className="text-sm text-muted-foreground capitalize">{initialCycle} billing</div>
                    </div>
                    <div className="font-semibold">{formatPrice(basePrice)}</div>
                  </div>

                  {step === 'details' && (
                    <div className="flex gap-2 mb-6 border-b border-border pb-6">
                      <Input placeholder="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value)} />
                      <Button variant="outline" onClick={handleApplyCoupon}>Apply</Button>
                    </div>
                  )}

                  <div className="space-y-3 text-sm mb-6 pb-6 border-b border-border">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span>{formatPrice(basePrice)}</span>
                    </div>
                    {discountPct > 0 && (
                      <div className="flex justify-between text-success">
                        <span>Discount ({discountPct}%)</span>
                        <span>-{formatPrice(discountAmt)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">GST (18%)</span>
                      <span>{formatPrice(gstAmt)}</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center mb-8">
                    <span className="text-lg font-bold">Total Pay</span>
                    <span className="text-2xl font-display font-bold">{formatPrice(totalAmt)}</span>
                  </div>

                  {step === 'details' && (
                    <Button type="submit" form="checkout-form" size="lg" className="w-full h-14 text-base" disabled={createOrder.isPending}>
                      {createOrder.isPending ? "Processing..." : "Continue to Payment"}
                    </Button>
                  )}
                  
                  <div className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                    <ShieldCheck className="w-4 h-4" /> 256-bit SSL encrypted secure checkout
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
