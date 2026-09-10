import { AppLayout } from '@/components/layout/AppLayout';
import { useState } from 'react';
import { useLocation } from 'wouter';
import { useGetPackages, useValidateCoupon, useCreateOrder, usePayOrder, useGetOrder, getGetOrderQueryKey } from '@workspace/api-client-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { CheckCircle, ShieldCheck, Download, Lock, Building, User, Mail, Phone, CreditCard } from 'lucide-react';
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

  const { data: finalOrder } = useGetOrder(orderId || '', { query: { enabled: !!orderId && step === 'success', queryKey: getGetOrderQueryKey(orderId || '') }});

  const form = useForm<z.infer<typeof checkoutSchema>>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { company: '', contactName: '', email: '', phone: '', gstin: '', state: '', gateway: 'razorpay' }
  });

  const selectedPackage = packages?.find(p => p.id === packageId);

  if (isLoading || !selectedPackage) {
    return <AppLayout><div className="flex justify-center py-40 animate-pulse"><div className="w-16 h-16 rounded-full border-4 border-slate-200 border-t-[var(--color-core-hr)] animate-spin" /></div></AppLayout>;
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
      <div className="bg-slate-50 dark:bg-slate-950 min-h-screen pb-24">

        {/* Top Progress Header */}
        <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 pt-32 pb-8 sticky top-0 z-30">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-3">
                  <Lock className="w-6 h-6 text-[var(--color-compliance)]" /> Secure Checkout
                </h1>
              </div>
              <div className="flex items-center gap-3 text-sm font-bold">
                <span className={cn("px-4 py-2 rounded-full", step === 'details' ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "text-slate-400 bg-slate-100 dark:bg-slate-800")}>1. Details</span>
                <div className="w-6 h-px bg-slate-300 dark:bg-slate-700" />
                <span className={cn("px-4 py-2 rounded-full", step === 'payment' ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "text-slate-400 bg-slate-100 dark:bg-slate-800")}>2. Payment</span>
                <div className="w-6 h-px bg-slate-300 dark:bg-slate-700" />
                <span className={cn("px-4 py-2 rounded-full", step === 'success' ? "bg-green-500 text-white" : "text-slate-400 bg-slate-100 dark:bg-slate-800")}>3. Success</span>
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 max-w-6xl mt-12">
          {step === 'success' ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[2.5rem] p-12 md:p-20 text-center max-w-3xl mx-auto shadow-2xl">
              <div className="w-32 h-32 bg-green-50 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto mb-10 border border-green-100 dark:border-green-800 relative">
                <div className="absolute inset-0 border-4 border-green-100 dark:border-green-800 rounded-full animate-ping opacity-50 duration-1000"></div>
                <CheckCircle className="w-16 h-16 text-green-500 relative z-10" />
              </div>
              <h2 className="font-display text-5xl font-extrabold mb-6 text-slate-900 dark:text-white">Welcome aboard!</h2>
              <p className="text-slate-600 dark:text-slate-400 mb-12 text-xl leading-relaxed">Your subscription to <strong className="text-slate-900 dark:text-white">{selectedPackage.name}</strong> is active. We've sent your receipt and admin credentials to your email.</p>

              {finalOrder && (
                <div className="bg-slate-50 dark:bg-slate-950 p-8 rounded-3xl text-left mb-12 border border-slate-100 dark:border-slate-800 shadow-inner">
                  <div className="flex justify-between py-4 border-b border-slate-200 dark:border-slate-800">
                    <span className="text-slate-500 font-medium">Order Reference</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">{finalOrder.orderId}</span>
                  </div>
                  <div className="flex justify-between py-4 border-b border-slate-200 dark:border-slate-800">
                    <span className="text-slate-500 font-medium">Amount Paid</span>
                    <span className="font-bold text-xl text-[var(--color-core-hr)]">{formatPrice(finalOrder.total)}</span>
                  </div>
                  <div className="flex justify-between py-4">
                    <span className="text-slate-500 font-medium">Payment Gateway Txn</span>
                    <span className="font-mono text-sm text-slate-600 dark:text-slate-400">{finalOrder.gatewayTxnId || 'N/A'}</span>
                  </div>
                </div>
              )}

              <Button size="lg" className="w-full h-16 rounded-2xl font-bold text-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xl hover:-translate-y-0.5 transition-transform">
                <Download className="w-5 h-5 mr-2" /> Download Tax Invoice
              </Button>
            </div>
          ) : (
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">

              {/* Left Column - Form */}
              <div className="lg:col-span-7 space-y-8">
                {step === 'details' && (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 md:p-12 rounded-[2.5rem] shadow-xl">
                    <h3 className="font-display text-3xl font-bold mb-8 text-slate-900 dark:text-white">Organization Details</h3>
                    <Form {...form}>
                      <form id="checkout-form" onSubmit={form.handleSubmit(onDetailsSubmit)} className="space-y-8">

                        <div className="space-y-6">
                          <div className="grid md:grid-cols-2 gap-6">
                            <FormField control={form.control} name="contactName" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-2"><User className="w-4 h-4"/> Full Name *</FormLabel>
                                <FormControl><Input className="h-14 rounded-xl bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="company" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-2"><Building className="w-4 h-4"/> Company *</FormLabel>
                                <FormControl><Input className="h-14 rounded-xl bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>
                          <div className="grid md:grid-cols-2 gap-6">
                            <FormField control={form.control} name="email" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-2"><Mail className="w-4 h-4"/> Billing Email *</FormLabel>
                                <FormControl><Input className="h-14 rounded-xl bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800" type="email" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="phone" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-2"><Phone className="w-4 h-4"/> Phone *</FormLabel>
                                <FormControl><Input className="h-14 rounded-xl bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>
                        </div>

                        <div className="border-t border-slate-100 dark:border-slate-800 pt-8">
                          <h4 className="font-display text-2xl font-bold mb-6 text-slate-900 dark:text-white">Tax Information</h4>
                          <div className="grid md:grid-cols-2 gap-6">
                            <FormField control={form.control} name="gstin" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-slate-700 dark:text-slate-300 font-semibold">GSTIN (Optional)</FormLabel>
                                <FormControl><Input placeholder="22AAAAA0000A1Z5" className="uppercase h-14 rounded-xl bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="state" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-slate-700 dark:text-slate-300 font-semibold">Billing State *</FormLabel>
                                <FormControl><Input placeholder="e.g. Maharashtra" className="h-14 rounded-xl bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>
                        </div>

                        <div className="border-t border-slate-100 dark:border-slate-800 pt-8">
                          <h4 className="font-display text-2xl font-bold mb-6 text-slate-900 dark:text-white">Payment Method</h4>
                          <FormField control={form.control} name="gateway" render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-col sm:flex-row gap-4">
                                  <FormItem className="flex items-center space-x-3 space-y-0 border-2 border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex-1 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 has-[[data-state=checked]]:border-[var(--color-core-hr)] has-[[data-state=checked]]:bg-[var(--color-core-hr)]/5 transition-all">
                                    <FormControl><RadioGroupItem value="razorpay" /></FormControl>
                                    <div className="flex flex-col">
                                      <FormLabel className="font-bold text-slate-900 dark:text-white cursor-pointer text-lg">Razorpay</FormLabel>
                                      <span className="text-xs text-slate-500 font-medium mt-1">For Indian Cards/UPI/Netbanking</span>
                                    </div>
                                  </FormItem>
                                  <FormItem className="flex items-center space-x-3 space-y-0 border-2 border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex-1 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 has-[[data-state=checked]]:border-indigo-500 has-[[data-state=checked]]:bg-indigo-500/5 transition-all">
                                    <FormControl><RadioGroupItem value="stripe" /></FormControl>
                                    <div className="flex flex-col">
                                      <FormLabel className="font-bold text-slate-900 dark:text-white cursor-pointer text-lg">Stripe</FormLabel>
                                      <span className="text-xs text-slate-500 font-medium mt-1">For International Cards</span>
                                    </div>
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
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-12 md:p-16 rounded-[2.5rem] shadow-xl text-center animate-in slide-in-from-right-8 duration-500">
                    <div className="w-24 h-24 bg-blue-50 dark:bg-blue-900/20 rounded-3xl flex items-center justify-center mx-auto mb-10 border border-blue-100 dark:border-blue-800 shadow-inner">
                      <CreditCard className="w-10 h-10 text-blue-600 dark:text-blue-400" />
                    </div>
                    <h3 className="font-display text-4xl font-extrabold mb-6 text-slate-900 dark:text-white">Secure Payment Gateway</h3>
                    <p className="text-slate-500 dark:text-slate-400 mb-12 max-w-md mx-auto text-lg leading-relaxed">
                      You are about to process a test payment via <strong className="text-slate-900 dark:text-white capitalize">{form.getValues().gateway}</strong>. No real charges will be made.
                    </p>

                    <Button size="lg" className="w-full max-w-sm h-16 text-lg rounded-2xl font-bold bg-[var(--color-core-hr)] hover:bg-[var(--color-core-hr)]/90 text-white border-0 shadow-xl shadow-[var(--color-core-hr)]/25 hover:-translate-y-0.5 transition-transform" onClick={simulatePayment} disabled={payOrder.isPending}>
                      {payOrder.isPending ? "Processing..." : `Pay ${formatPrice(totalAmt)}`}
                    </Button>
                  </div>
                )}
              </div>

              {/* Right Column - Order Summary */}
              <div className="lg:col-span-5">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 md:p-10 rounded-[2.5rem] shadow-2xl shadow-slate-200/50 dark:shadow-none sticky top-40 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--color-core-hr)]/10 rounded-bl-[4rem] pointer-events-none" />

                  <h3 className="font-display text-2xl font-bold mb-8 text-slate-900 dark:text-white">Order Summary</h3>

                  <div className="bg-slate-50 dark:bg-slate-950 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 mb-8 flex justify-between items-center shadow-inner">
                    <div>
                      <div className="font-bold text-xl text-slate-900 dark:text-white mb-1">{selectedPackage.name}</div>
                      <div className="text-sm font-semibold text-[var(--color-core-hr)] uppercase tracking-wider">{initialCycle} billing</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-2xl text-slate-900 dark:text-white">{formatPrice(basePrice)}</div>
                    </div>
                  </div>

                  {step === 'details' && (
                    <div className="flex gap-3 mb-8 pb-8 border-b border-slate-100 dark:border-slate-800">
                      <Input className="h-14 rounded-xl bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-lg" placeholder="Promo code" value={coupon} onChange={(e) => setCoupon(e.target.value)} />
                      <Button className="h-14 px-8 rounded-xl font-bold bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors" onClick={handleApplyCoupon}>Apply</Button>
                    </div>
                  )}

                  <div className="space-y-5 text-base mb-8 pb-8 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between font-medium text-slate-600 dark:text-slate-400">
                      <span>Subtotal</span>
                      <span className="text-slate-900 dark:text-white font-bold">{formatPrice(basePrice)}</span>
                    </div>
                    {discountPct > 0 && (
                      <div className="flex justify-between font-bold text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 p-3 rounded-xl">
                        <span>Discount ({discountPct}%)</span>
                        <span>-{formatPrice(discountAmt)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-medium text-slate-600 dark:text-slate-400">
                      <span>GST (18%)</span>
                      <span className="text-slate-900 dark:text-white font-bold">{formatPrice(gstAmt)}</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-end mb-10">
                    <span className="text-lg font-bold text-slate-900 dark:text-white">Total due today</span>
                    <span className="text-5xl font-display font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-core-hr)] to-[var(--color-payroll)]">{formatPrice(totalAmt)}</span>
                  </div>

                  {step === 'details' && (
                    <Button type="submit" form="checkout-form" size="lg" className="w-full h-16 rounded-2xl text-lg font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xl hover:-translate-y-0.5 transition-transform" disabled={createOrder.isPending}>
                      {createOrder.isPending ? "Processing..." : "Continue to Secure Payment"}
                    </Button>
                  )}

                  <div className="mt-8 flex items-center justify-center gap-2 text-xs font-bold text-slate-500 bg-slate-50 dark:bg-slate-950/50 py-4 rounded-xl border border-slate-100 dark:border-slate-800">
                    <ShieldCheck className="w-5 h-5 text-green-500" /> AES-256 Encrypted Checkout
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
