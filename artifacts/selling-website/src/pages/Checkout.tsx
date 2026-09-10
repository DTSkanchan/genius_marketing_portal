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
import { cn } from '@/lib/utils';
import { useTheme } from '@/components/ThemeProvider';
import { analyticsTheme, trackAnalyticsEvent } from '@/lib/tracking';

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
  const { theme } = useTheme();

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
    return <AppLayout><div className="flex justify-center py-32 text-slate-500">Loading checkout...</div></AppLayout>;
  }

  const basePrice = selectedPackage.prices[initialCycle] || 0;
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
        trackAnalyticsEvent('order_created', {
          theme: analyticsTheme(theme),
          location: 'checkout_details',
          package_id: selectedPackage.id,
          billing_cycle: initialCycle,
          mode: data.gateway,
        });
        setOrderId(res.orderId);
        setStep('payment');
      }
    });
  };

  const simulatePayment = () => {
    if (!orderId) return;
    payOrder.mutate({ orderId }, {
      onSuccess: () => {
        trackAnalyticsEvent('payment_completed', {
          theme: analyticsTheme(theme),
          location: 'checkout_payment',
          package_id: selectedPackage.id,
          billing_cycle: initialCycle,
          mode: form.getValues().gateway,
        });
        setStep('success');
      }
    });
  };

  return (
    <AppLayout>
      <div className="relative overflow-hidden bg-background pt-20 pb-12 border-b border-border">
        <div className="absolute inset-0 bg-dot-pattern opacity-40 pointer-events-none" />
        <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-gradient-to-br from-[var(--color-payroll)]/20 via-green-50 to-transparent rounded-full blur-[80px] opacity-50 -translate-y-1/2 -translate-x-1/3" />
        <div className="container mx-auto px-4 max-w-6xl relative z-10">
          <div className="mb-4">
            <h1 className="font-display text-4xl font-bold text-slate-800">Secure Checkout</h1>
            <div className="flex items-center gap-2 text-sm text-slate-500 mt-4">
              <span className={cn("px-3 py-1 rounded-full font-bold text-xs uppercase tracking-wider", step === 'details' ? "bg-slate-800 text-white" : "bg-slate-100")}>1. Details</span>
              <span className="opacity-30">—</span>
              <span className={cn("px-3 py-1 rounded-full font-bold text-xs uppercase tracking-wider", step === 'payment' ? "bg-slate-800 text-white" : "bg-slate-100")}>2. Payment</span>
              <span className="opacity-30">—</span>
              <span className={cn("px-3 py-1 rounded-full font-bold text-xs uppercase tracking-wider", step === 'success' ? "bg-green-100 text-green-700" : "bg-slate-100")}>3. Success</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-50 min-h-screen py-12">
        <div className="container mx-auto px-4 max-w-6xl">
          {step === 'success' ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center max-w-2xl mx-auto shadow-xl shadow-slate-200/50">
              <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-8 border border-green-100 relative">
                <div className="absolute inset-0 border-4 border-green-100 rounded-full animate-ping opacity-50"></div>
                <CheckCircle className="w-12 h-12 text-green-500 relative z-10" />
              </div>
              <h2 className="font-display text-4xl font-bold mb-4 text-slate-800">Payment Successful!</h2>
              <p className="text-slate-500 mb-10 text-lg">Your subscription to <strong className="text-slate-800">{selectedPackage.name}</strong> is now active. We've emailed your invoice and setup instructions.</p>
              
              {finalOrder && (
                <div className="bg-slate-50 p-8 rounded-3xl text-left mb-10 border border-slate-100">
                  <div className="flex justify-between py-3 border-b border-slate-200">
                    <span className="text-slate-500">Order ID</span>
                    <span className="font-mono font-bold text-slate-800">{finalOrder.orderId}</span>
                  </div>
                  <div className="flex justify-between py-3 border-b border-slate-200">
                    <span className="text-slate-500">Amount Paid</span>
                    <span className="font-bold text-lg text-slate-800">{formatPrice(finalOrder.total)}</span>
                  </div>
                  <div className="flex justify-between py-3">
                    <span className="text-slate-500">Transaction ID</span>
                    <span className="font-mono text-sm text-slate-600">{finalOrder.gatewayTxnId || 'N/A'}</span>
                  </div>
                </div>
              )}
              
              <Button size="lg" className="w-full h-14 rounded-full font-bold text-base bg-slate-800 hover:bg-slate-900 text-white">
                <Download className="w-5 h-5 mr-2" /> Download Tax Invoice
              </Button>
            </div>
          ) : (
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Left Column - Form */}
              <div className="lg:col-span-7 space-y-8">
                {step === 'details' && (
                  <div className="bg-white border border-slate-200 p-8 rounded-3xl shadow-sm">
                    <h3 className="font-display text-2xl font-bold mb-8 text-slate-800">Billing Details</h3>
                    <Form {...form}>
                      <form id="checkout-form" onSubmit={form.handleSubmit(onDetailsSubmit)} className="space-y-6">
                        <div className="grid md:grid-cols-2 gap-6">
                          <FormField control={form.control} name="contactName" render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-slate-700">Full Name <span className="text-red-500">*</span></FormLabel>
                              <FormControl><Input className="h-12 bg-slate-50 border-slate-200" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <FormField control={form.control} name="company" render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-slate-700">Company Name <span className="text-red-500">*</span></FormLabel>
                              <FormControl><Input className="h-12 bg-slate-50 border-slate-200" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                        </div>
                        <div className="grid md:grid-cols-2 gap-6">
                          <FormField control={form.control} name="email" render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-slate-700">Billing Email <span className="text-red-500">*</span></FormLabel>
                              <FormControl><Input className="h-12 bg-slate-50 border-slate-200" type="email" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <FormField control={form.control} name="phone" render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-slate-700">Phone <span className="text-red-500">*</span></FormLabel>
                              <FormControl><Input className="h-12 bg-slate-50 border-slate-200" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                        </div>
                        
                        <div className="border-t border-slate-100 pt-8 mt-8">
                          <h4 className="font-display text-xl font-bold mb-6 text-slate-800">Tax Information</h4>
                          <div className="grid md:grid-cols-2 gap-6">
                            <FormField control={form.control} name="gstin" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-slate-700">GSTIN (Optional)</FormLabel>
                                <FormControl><Input placeholder="22AAAAA0000A1Z5" className="uppercase h-12 bg-slate-50 border-slate-200" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="state" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-slate-700">Billing State <span className="text-red-500">*</span></FormLabel>
                                <FormControl><Input placeholder="e.g. Maharashtra" className="h-12 bg-slate-50 border-slate-200" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>
                        </div>

                        <div className="border-t border-slate-100 pt-8 mt-8">
                          <h4 className="font-display text-xl font-bold mb-6 text-slate-800">Payment Method</h4>
                          <FormField control={form.control} name="gateway" render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-col sm:flex-row gap-4">
                                  <FormItem className="flex items-center space-x-3 space-y-0 border border-slate-200 p-4 h-16 rounded-xl flex-1 cursor-pointer hover:bg-slate-50 has-[[data-state=checked]]:border-[var(--color-core-hr)] has-[[data-state=checked]]:bg-indigo-50/50 has-[[data-state=checked]]:ring-1 has-[[data-state=checked]]:ring-[var(--color-core-hr)] transition-all">
                                    <FormControl><RadioGroupItem value="razorpay" /></FormControl>
                                    <FormLabel className="font-bold text-slate-700 cursor-pointer w-full">Razorpay (India)</FormLabel>
                                  </FormItem>
                                  <FormItem className="flex items-center space-x-3 space-y-0 border border-slate-200 p-4 h-16 rounded-xl flex-1 cursor-pointer hover:bg-slate-50 has-[[data-state=checked]]:border-[var(--color-core-hr)] has-[[data-state=checked]]:bg-indigo-50/50 has-[[data-state=checked]]:ring-1 has-[[data-state=checked]]:ring-[var(--color-core-hr)] transition-all">
                                    <FormControl><RadioGroupItem value="stripe" /></FormControl>
                                    <FormLabel className="font-bold text-slate-700 cursor-pointer w-full">Stripe (Intl)</FormLabel>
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
                  <div className="bg-white border border-slate-200 p-12 rounded-3xl shadow-sm text-center animate-in slide-in-from-right-8">
                    <div className="w-20 h-20 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-8 border border-blue-100">
                      <ShieldCheck className="w-10 h-10 text-blue-600" />
                    </div>
                    <h3 className="font-display text-3xl font-bold mb-4 text-slate-800">Simulate Payment Gateway</h3>
                    <p className="text-slate-500 mb-10 max-w-md mx-auto text-lg">This is a test environment. Clicking the button below will simulate a successful payment via <strong className="text-slate-800 capitalize">{form.getValues().gateway}</strong>.</p>
                    
                    <Button size="lg" className="w-full max-w-md h-16 text-lg rounded-full font-bold bg-[var(--color-core-hr)] hover:bg-[var(--color-core-hr)]/90 text-white border-0 shadow-lg shadow-[var(--color-core-hr)]/20" onClick={simulatePayment} disabled={payOrder.isPending}>
                      {payOrder.isPending ? "Processing..." : `Pay ${formatPrice(totalAmt)} securely`}
                    </Button>
                  </div>
                )}
              </div>

              {/* Right Column - Order Summary */}
              <div className="lg:col-span-5">
                <div className="bg-white border border-slate-200 p-8 rounded-3xl shadow-xl shadow-slate-200/50 sticky top-28">
                  <h3 className="font-display text-2xl font-bold mb-8 text-slate-800">Order Summary</h3>
                  
                  <div className="flex justify-between items-start mb-8 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <div>
                      <div className="font-bold text-lg text-slate-800">{selectedPackage.name} Plan</div>
                      <div className="text-sm font-medium text-slate-500 capitalize">{initialCycle} billing</div>
                    </div>
                    <div className="font-bold text-lg text-slate-800">{formatPrice(basePrice)}</div>
                  </div>

                  {step === 'details' && (
                    <div className="flex gap-2 mb-8 pb-8 border-b border-slate-100">
                      <Input className="h-12 bg-slate-50 border-slate-200" placeholder="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value)} />
                      <Button className="h-12 px-6 rounded-full font-bold border-slate-200 text-slate-700 hover:bg-slate-100" variant="outline" onClick={handleApplyCoupon}>Apply</Button>
                    </div>
                  )}

                  <div className="space-y-4 text-sm mb-8 pb-8 border-b border-slate-100">
                    <div className="flex justify-between font-medium">
                      <span className="text-slate-500">Subtotal</span>
                      <span className="text-slate-800">{formatPrice(basePrice)}</span>
                    </div>
                    {discountPct > 0 && (
                      <div className="flex justify-between font-bold text-[var(--color-payroll)] bg-green-50 p-2 rounded-lg -mx-2 px-2">
                        <span>Discount ({discountPct}%)</span>
                        <span>-{formatPrice(discountAmt)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-medium">
                      <span className="text-slate-500">GST (18%)</span>
                      <span className="text-slate-800">{formatPrice(gstAmt)}</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center mb-10">
                    <span className="text-lg font-bold text-slate-800">Total Pay</span>
                    <span className="text-4xl font-display font-bold text-[var(--color-core-hr)]">{formatPrice(totalAmt)}</span>
                  </div>

                  {step === 'details' && (
                    <Button type="submit" form="checkout-form" size="lg" className="w-full h-14 rounded-full text-base font-bold bg-slate-800 hover:bg-slate-900 text-white" disabled={createOrder.isPending}>
                      {createOrder.isPending ? "Processing..." : "Continue to Payment"}
                    </Button>
                  )}
                  
                  <div className="mt-8 flex items-center justify-center gap-2 text-xs font-medium text-slate-400 bg-slate-50 py-3 rounded-full border border-slate-100">
                    <ShieldCheck className="w-4 h-4 text-slate-500" /> 256-bit SSL encrypted secure checkout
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
