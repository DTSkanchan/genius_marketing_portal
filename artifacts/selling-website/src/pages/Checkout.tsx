import { AppLayout } from '@/components/layout/AppLayout';
import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { useGetPackages, useValidateCoupon, useCreateOrder, usePayOrder, useGetOrder, getGetOrderQueryKey, type OnlineOrder } from '@workspace/api-client-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle, ShieldCheck, Download, Lock, Building, User, Mail, Phone, CreditCard } from 'lucide-react';
import { cn } from '@/lib/utils';
import { analyticsTheme, trackAnalyticsEvent } from '@/lib/tracking';
import { InvoiceSheet } from '@/pages/portal/InvoiceSheet';
import { authRequest, getToken, statusOf, errMessage, saveSession, useClearPortalCache, useLogout, useLogoutOn401 } from '@/pages/portal/portalAuth';

const INDUSTRIES = ['Information Technology', 'Manufacturing', 'Retail', 'Healthcare', 'Education', 'Financial Services', 'Logistics', 'Hospitality', 'Other'];
const MONTHS = { monthly: 1, quarterly: 3, annual: 12 } as const;
type Cycle = keyof typeof MONTHS;

const checkoutSchema = z.object({
  company: z.string().min(2, "Company required"),
  contactName: z.string().min(2, "Name required"),
  email: z.string().email("Valid email required"),
  phone: z.string().min(10, "Phone required"),
  gstin: z.string().optional(),
  industry: z.string().min(1, "Industry required"),
  country: z.string().min(2, "Country required"),
  state: z.string().min(2, "State required for GST"),
  city: z.string().min(2, "City required"),
  employeeCount: z.number({ invalid_type_error: "Enter a number" }).int("Whole number").min(1, "At least 1"),
  password: z.string().min(8, "At least 8 characters"),
  confirmPassword: z.string(),
  gateway: z.literal('razorpay')
}).refine((d) => d.password === d.confirmPassword, { path: ['confirmPassword'], message: "Passwords do not match" });

export default function Checkout() {
  const [, setLocation] = useLocation();
  const clearPortalCache = useClearPortalCache();
  const logout = useLogout();
  const qc = useQueryClient();
  const searchParams = new URLSearchParams(window.location.search);
  const packageId = searchParams.get('packageId');
  const urlCycle = (searchParams.get('cycle') as Cycle) || 'monthly';
  const [selectedCycle, setSelectedCycle] = useState<Cycle>(() => urlCycle in MONTHS ? urlCycle : 'monthly');
  const renewalOrderId = searchParams.get('renewal') === 'true' ? searchParams.get('orderId') : null;
  const isRenewal = !!renewalOrderId;
  const token = getToken();

  const { data: packages, isLoading } = useGetPackages();
  const validateCoupon = useValidateCoupon();
  const createOrder = useCreateOrder();
  const payOrder = usePayOrder({ request: isRenewal ? authRequest(token) : undefined });

  const [coupon, setCoupon] = useState('');
  const [discountPct, setDiscountPct] = useState(0);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OnlineOrder | null>(null);
  const [paidOrder, setPaidOrder] = useState<OnlineOrder | null>(null);
  const [step, setStep] = useState<'details' | 'payment' | 'success'>(isRenewal ? 'payment' : 'details');
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState('');

  const renewalQuery = useGetOrder(renewalOrderId || '', {
    query: { enabled: isRenewal && !!token, queryKey: getGetOrderQueryKey(renewalOrderId || ''), retry: false },
    request: authRequest(token),
  });
  const renewalOrder = renewalQuery.data ?? null;
  useLogoutOn401(renewalQuery.error, payOrder.error);

  const form = useForm<z.infer<typeof checkoutSchema>>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { company: '', contactName: '', email: '', phone: '', gstin: '', industry: '', country: 'India', state: '', city: '', employeeCount: 1, password: '', confirmPassword: '', gateway: 'razorpay' }
  });
  const watchedCount = form.watch('employeeCount');

  const shell = (node: React.ReactNode) => <AppLayout><div className="flex justify-center px-4 py-40 text-center">{node}</div></AppLayout>;

  if (isRenewal) {
    if (!token) { return shell(<div data-testid="text-renewal-error"><p className="mb-4 font-semibold">Please sign in to the portal to renew.</p><Link href="/portal/login" className="font-bold underline">Go to portal login</Link></div>); }
    if (renewalQuery.isError) {
      const st = statusOf(renewalQuery.error);
      if (st === 401) return null;
      return shell(<div data-testid="text-renewal-error"><p className="mb-4 font-semibold">{st === 403 ? 'Only a Company Admin can renew this subscription.' : 'This renewal order could not be found.'}</p><Link href="/portal/subscription" className="font-bold underline">Back to subscription</Link></div>);
    }
    if (renewalQuery.isLoading || !renewalOrder) return shell(<div className="h-16 w-16 animate-spin rounded-full border-4 border-slate-200 border-t-[var(--color-core-hr)]" />);
    if (!renewalOrder.companyId) return shell(<div data-testid="text-renewal-error"><p className="mb-4 font-semibold">This order is not a renewal for an existing company.</p><Link href="/portal/subscription" className="font-bold underline">Back to subscription</Link></div>);
  }
  if (isLoading) {
    return shell(<div className="h-16 w-16 animate-spin rounded-full border-4 border-slate-200 border-t-[var(--color-core-hr)]" />);
  }

  const activePackageId = isRenewal ? renewalOrder!.packageId : packageId;
  const selectedPackage = packages?.find(p => p.id === activePackageId);
  if (!selectedPackage) {
    return shell(<div data-testid="text-package-error"><p className="mb-4 font-semibold">We could not find that package.</p><Link href="/pricing" className="font-bold underline">Back to pricing</Link></div>);
  }
  const cycle: Cycle = isRenewal ? ((renewalOrder!.billingCycle as Cycle) in MONTHS ? (renewalOrder!.billingCycle as Cycle) : 'annual') : selectedCycle;

  const activeOrder = paidOrder ?? (isRenewal ? renewalOrder : createdOrder);
  const showOrder = step !== 'details' && !!activeOrder;
  const count = Number.isFinite(watchedCount) && watchedCount >= 1 ? watchedCount : 1;
  const unitPrice = selectedPackage.prices[cycle] || 0;
  const previewGross = unitPrice * count * MONTHS[cycle];
  const previewDiscount = Math.round(previewGross * (discountPct / 100));
  const previewGst = Math.round((previewGross - previewDiscount) * 0.18);
  const basePrice = showOrder ? activeOrder!.gross : previewGross;
  const discountAmt = showOrder ? activeOrder!.discount : previewDiscount;
  const gstAmt = showOrder ? activeOrder!.gst : previewGst;
  const totalAmt = showOrder ? activeOrder!.total : previewGross - previewDiscount + previewGst;

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(amount);
  };

  const handleApplyCoupon = () => {
    if (!coupon) return;
    setCouponMessage(null);
    validateCoupon.mutate({
      data: { code: coupon, packageId: selectedPackage.id, billingCycle: cycle }
    }, {
      onSuccess: (res) => {
        setDiscountPct(res.valid ? res.discountPercent : 0);
        setCouponMessage(res.message);
      },
      onError: (error) => setCouponMessage(errMessage(error, 'The coupon could not be checked. Please try again.')),
    });
  };

  const onDetailsSubmit = (data: z.infer<typeof checkoutSchema>) => {
    createOrder.mutate({
      data: {
        packageId: selectedPackage.id,
        billingCycle: cycle,
        couponCode: discountPct > 0 ? coupon : undefined,
        company: data.company,
        contactName: data.contactName,
        email: data.email,
        phone: data.phone,
        gstin: data.gstin,
        industry: data.industry,
        country: data.country,
        state: data.state,
        city: data.city,
        employeeCount: data.employeeCount,
        password: data.password,
        gateway: 'razorpay'
      }
    }, {
      onSuccess: (res) => {
        trackAnalyticsEvent('order_created', {
          theme: analyticsTheme(null),
          location: 'checkout_details',
          package_id: selectedPackage.id,
          billing_cycle: cycle,
          mode: data.gateway,
        });
        setCreatedOrder(res);
        setRegisteredEmail(data.email);
        setStep('payment');
      }
    });
  };

  const simulatePayment = () => {
    const oid = isRenewal ? renewalOrderId : createdOrder?.orderId;
    if (!oid) return;
    setPayError(null);
    payOrder.mutate({ orderId: oid }, {
      onSuccess: (res) => {
        trackAnalyticsEvent('payment_completed', {
          theme: analyticsTheme(null),
          location: 'checkout_payment',
          package_id: selectedPackage.id,
          billing_cycle: cycle,
          mode: 'razorpay',
        });
        if (isRenewal) qc.removeQueries({ predicate: (q) => String(q.queryKey[0] ?? '').startsWith('/api/portal') });
        if (!isRenewal && res.portalSession) {
          clearPortalCache();
          saveSession(res.portalSession.token, res.portalSession.user, res.portalSession.company);
          setLocation('/portal/dashboard');
          return;
        }
        setPaidOrder(res);
        setStep('success');
      },
      onError: (e) => {
        if (isRenewal && statusOf(e) === 401) { logout(); return; }
        setPayError(errMessage(e, 'Payment could not be completed. Please try again.'));
      }
    });
  };

  return (
    <AppLayout>
      <div className="min-h-screen pb-24 bg-background text-foreground">

        {/* Top Progress Header */}
        <div className="bg-card border-b border-border pt-32 pb-8 sticky top-0 z-30">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <h1 className="font-display text-3xl font-extrabold text-foreground flex items-center gap-3">
                  <Lock className="w-6 h-6 text-[var(--color-compliance)]" /> Secure Checkout
                </h1>
              </div>
              <div className="flex items-center gap-3 text-sm font-bold">
                <span className={cn("px-4 py-2 rounded-full", step === 'details' ? "bg-slate-900 text-white dark:bg-white dark:text-foreground" : "text-muted-foreground bg-muted")}>1. Details</span>
                <div className="w-6 h-px bg-slate-300 dark:bg-slate-700" />
                <span className={cn("px-4 py-2 rounded-full", step === 'payment' ? "bg-slate-900 text-white dark:bg-white dark:text-foreground" : "text-muted-foreground bg-muted")}>2. Payment</span>
                <div className="w-6 h-px bg-slate-300 dark:bg-slate-700" />
                <span className={cn("px-4 py-2 rounded-full", step === 'success' ? "bg-[var(--color-attendance)] text-white" : "text-muted-foreground bg-muted")}>3. Success</span>
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 max-w-6xl mt-12">
          {step === 'success' ? (
            <div className="bg-card border border-border rounded-3xl p-12 md:p-20 text-center max-w-3xl mx-auto shadow-2xl">
              <div className="w-32 h-32 bg-[var(--color-attendance)]/10 rounded-full flex items-center justify-center mx-auto mb-10 border border-[var(--color-attendance)]/20 relative">
                <div className="absolute inset-0 border-4 border-green-100 dark:border-green-800 rounded-full animate-ping opacity-50 duration-1000"></div>
                <CheckCircle className="w-16 h-16 text-[var(--color-attendance)] relative z-10" />
              </div>
              <h2 className="font-display text-5xl font-extrabold mb-6 text-foreground">Welcome aboard!</h2>
              <p className="text-muted-foreground mb-12 text-xl leading-relaxed">Your subscription to <strong className="text-foreground">{selectedPackage.name}</strong> is active. This is a prototype: no email or receipt is sent. Your invoice is available as a printable view below and in the customer portal.</p>

              {paidOrder && (
                <div className="bg-muted p-8 rounded-3xl text-left mb-12 border border-border shadow-inner">
                  <div className="flex justify-between py-4 border-b border-border">
                    <span className="text-muted-foreground font-medium">Order Reference</span>
                    <span className="font-mono font-bold text-foreground">{paidOrder.orderId}</span>
                  </div>
                  <div className="flex justify-between py-4 border-b border-border">
                    <span className="text-muted-foreground font-medium">Amount Paid</span>
                    <span className="font-bold text-xl text-[var(--color-core-hr)]">{formatPrice(paidOrder.total)}</span>
                  </div>
                  <div className="flex justify-between py-4">
                    <span className="text-muted-foreground font-medium">Payment Gateway Txn</span>
                    <span className="font-mono text-sm text-muted-foreground">{paidOrder.gatewayTxnId || 'N/A'}</span>
                  </div>
                </div>
              )}

              <Button size="lg" onClick={() => setInvoiceOpen(true)} data-testid="button-view-invoice" className="w-full h-16 rounded-2xl font-bold text-lg bg-slate-900 dark:bg-white text-white dark:text-foreground shadow-xl hover:-translate-y-0.5 transition-transform">
                <Download className="w-5 h-5 mr-2" /> View Printable Tax Invoice
              </Button>
              <div className="mt-6 space-y-3">
                {!isRenewal && registeredEmail && <p className="text-sm text-muted-foreground">Portal login email: <strong className="text-foreground" data-testid="text-registered-email">{registeredEmail}</strong></p>}
                {isRenewal && <Link href="/portal/subscription" className="block font-bold underline" data-testid="link-portal-subscription">Back to your subscription</Link>}
                <Link href={isRenewal ? '/portal/login' : `/portal/login?email=${encodeURIComponent(registeredEmail)}`} className="block font-bold underline text-[var(--color-core-hr)]" data-testid="link-portal-login">Go to Customer Portal login</Link>
              </div>
              {paidOrder && <InvoiceSheet data={invoiceOpen ? { invoiceNo: `INV-${paidOrder.orderId}`, orderId: paidOrder.orderId, issuedAt: paidOrder.createdAt, company: paidOrder.company, gross: paidOrder.gross, discount: paidOrder.discount, gst: paidOrder.gst, total: paidOrder.total, status: 'Paid' } : null} onClose={() => setInvoiceOpen(false)} />}
            </div>
          ) : (
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">

              {/* Left Column - Form */}
              <div className="lg:col-span-7 space-y-8">
                {step === 'details' && (
                  <div className="bg-card border border-border p-8 md:p-12 rounded-3xl shadow-xl">
                    <h3 className="font-display text-3xl font-bold mb-8 text-foreground">Organization Details</h3>
                    <Form {...form}>
                      <form id="checkout-form" onSubmit={form.handleSubmit(onDetailsSubmit)} className="space-y-8">

                        <div className="space-y-6">
                          <div className="grid md:grid-cols-2 gap-6">
                            <FormField control={form.control} name="contactName" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-foreground font-semibold flex items-center gap-2"><User className="w-4 h-4"/> Full Name *</FormLabel>
                                <FormControl><Input className="h-14 rounded-xl bg-muted border-border" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="company" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-foreground font-semibold flex items-center gap-2"><Building className="w-4 h-4"/> Company *</FormLabel>
                                <FormControl><Input className="h-14 rounded-xl bg-muted border-border" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>
                          <div className="grid md:grid-cols-2 gap-6">
                            <FormField control={form.control} name="email" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-foreground font-semibold flex items-center gap-2"><Mail className="w-4 h-4"/> Billing Email *</FormLabel>
                                <FormControl><Input className="h-14 rounded-xl bg-muted border-border" type="email" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="phone" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-foreground font-semibold flex items-center gap-2"><Phone className="w-4 h-4"/> Phone *</FormLabel>
                                <FormControl><Input className="h-14 rounded-xl bg-muted border-border" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>
                        </div>

                        <div className="border-t border-border pt-8">
                          <h4 className="font-display text-2xl font-bold mb-6 text-foreground">Tax Information</h4>
                          <div className="grid md:grid-cols-2 gap-6">
                            <FormField control={form.control} name="gstin" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-foreground font-semibold">GSTIN (Optional)</FormLabel>
                                <FormControl><Input placeholder="22AAAAA0000A1Z5" className="uppercase h-14 rounded-xl bg-muted border-border" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="state" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-foreground font-semibold">Billing State *</FormLabel>
                                <FormControl><Input placeholder="e.g. Maharashtra" className="h-14 rounded-xl bg-muted border-border" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>
                        </div>

                        <div className="border-t border-border pt-8">
                          <h4 className="font-display text-2xl font-bold mb-6 text-foreground">Company Setup</h4>
                          <div className="grid md:grid-cols-2 gap-6">
                            <FormField control={form.control} name="industry" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-foreground font-semibold">Industry *</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl><SelectTrigger className="h-14 rounded-xl bg-muted border-border" data-testid="select-industry"><SelectValue placeholder="Select industry" /></SelectTrigger></FormControl>
                                  <SelectContent>{INDUSTRIES.map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}</SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="employeeCount" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-foreground font-semibold">Employee Count *</FormLabel>
                                <FormControl><Input className="h-14 rounded-xl bg-muted border-border" type="number" min={1} step={1} data-testid="input-employeeCount" value={Number.isFinite(field.value) ? field.value : ''} onChange={(e) => field.onChange(e.target.value === '' ? NaN : Number(e.target.value))} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="country" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-foreground font-semibold">Country *</FormLabel>
                                <FormControl><Input className="h-14 rounded-xl bg-muted border-border"  data-testid="input-country" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="city" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-foreground font-semibold">City *</FormLabel>
                                <FormControl><Input className="h-14 rounded-xl bg-muted border-border"  data-testid="input-city" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>
                        </div>

                        <div className="border-t border-border pt-8">
                          <h4 className="font-display text-2xl font-bold mb-2 text-foreground">Portal Password</h4>
                          <p className="text-sm text-muted-foreground mb-6">Used with your billing email to sign in to the Customer Portal. Prototype only: use a test password. Accounts reset when the mock API restarts.</p>
                          <div className="grid md:grid-cols-2 gap-6">
                            <FormField control={form.control} name="password" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-foreground font-semibold">Password *</FormLabel>
                                <FormControl><Input className="h-14 rounded-xl bg-muted border-border" type="password" data-testid="input-password" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name="confirmPassword" render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-foreground font-semibold">Confirm Password *</FormLabel>
                                <FormControl><Input className="h-14 rounded-xl bg-muted border-border" type="password" data-testid="input-confirmPassword" {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>
                        </div>

                        <div className="border-t border-border pt-8">
                          <h4 className="font-display text-2xl font-bold mb-2 text-foreground">Payment Method</h4>
                          <p className="text-sm font-medium text-muted-foreground">Razorpay (test mode) for Indian Cards, UPI and Netbanking.</p>
                        </div>
                      </form>
                    </Form>
                  </div>
                )}

                {step === 'payment' && (
                  <div className="bg-card border border-border p-12 md:p-16 rounded-3xl shadow-xl text-center animate-in slide-in-from-right-8 duration-500">
                    <div className="w-24 h-24 bg-[var(--color-recruitment)]/10 rounded-3xl flex items-center justify-center mx-auto mb-10 border border-[var(--color-recruitment)]/20 shadow-inner">
                      <CreditCard className="w-10 h-10 text-[var(--color-recruitment)]" />
                    </div>
                    <h3 className="font-display text-4xl font-extrabold mb-6 text-foreground">Secure Payment Gateway</h3>
                    <p className="text-muted-foreground mb-12 max-w-md mx-auto text-lg leading-relaxed">
                      You are about to process a test payment via <strong className="text-foreground">Razorpay</strong>. No real charges will be made.
                    </p>

                    <Button size="lg" className="w-full max-w-sm h-16 text-lg rounded-2xl font-bold bg-[var(--color-core-hr)] hover:bg-[var(--color-core-hr)]/90 text-white border-0 shadow-xl shadow-[var(--color-core-hr)]/25 hover:-translate-y-0.5 transition-transform" onClick={simulatePayment} disabled={payOrder.isPending}>
                      {payOrder.isPending ? "Processing..." : `Pay ${formatPrice(totalAmt)}`}
                    </Button>
                    {payError && <p role="alert" className="mt-4 text-sm font-semibold text-red-700" data-testid="text-pay-error">{payError}</p>}
                  </div>
                )}
              </div>

              {/* Right Column - Order Summary */}
              <div className="lg:col-span-5">
                <div className="bg-card border border-border p-8 md:p-10 rounded-3xl shadow-2xl shadow-slate-200/50 dark:shadow-none sticky top-40 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--color-core-hr)]/10 rounded-bl-[4rem] pointer-events-none" />

                  <h3 className="font-display text-2xl font-bold mb-8 text-foreground">Order Summary</h3>

                  {!isRenewal && step === 'details' && (
                    <div className="mb-6">
                      <p id="billing-cycle-label" className="mb-2 text-sm font-semibold">Billing cycle</p>
                      <div role="group" aria-labelledby="billing-cycle-label" className="grid grid-cols-3 gap-2">
                        {(['monthly', 'quarterly', 'annual'] as const).map(option => (
                          <Button
                            key={option}
                            type="button"
                            variant={cycle === option ? 'default' : 'outline'}
                            aria-pressed={cycle === option}
                            disabled={createOrder.isPending || validateCoupon.isPending}
                            data-testid={`button-billing-${option}`}
                            onClick={() => {
                              setSelectedCycle(option);
                              setDiscountPct(0);
                              setCouponMessage(null);
                              const url = new URL(window.location.href);
                              url.searchParams.set('cycle', option);
                              window.history.replaceState(window.history.state, '', url);
                            }}
                          >
                            {option[0].toUpperCase() + option.slice(1)}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="bg-muted p-6 rounded-2xl border border-border mb-8 flex justify-between items-center shadow-inner">
                    <div>
                      <div className="font-bold text-xl text-foreground mb-1">{selectedPackage.name}</div>
                      <div className="text-sm font-semibold text-[var(--color-core-hr)] uppercase tracking-wider">{cycle} billing{!showOrder ? ` · ${count} employees` : ''}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-2xl text-foreground">{formatPrice(totalAmt)}</div>
                    </div>
                  </div>

                  {step === 'details' && (
                    <div className="flex gap-3 mb-8 pb-8 border-b border-border">
                      <Input className="h-14 rounded-xl bg-muted border-border text-lg" placeholder="Promo code" value={coupon} onChange={(e) => { setCoupon(e.target.value); setDiscountPct(0); }} />
                      <Button className="h-14 px-8 rounded-xl font-bold bg-muted text-foreground hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors" onClick={handleApplyCoupon}>Apply</Button>
                    </div>
                  )}
                  {step === 'details' && couponMessage && (
                    <p className="mb-4 text-sm text-muted-foreground" role="status">{couponMessage}</p>
                  )}

                  <div className="space-y-5 text-base mb-8 pb-8 border-b border-border">
                    <div className="flex justify-between font-medium text-muted-foreground">
                      <span>Subtotal</span>
                      <span className="text-foreground font-bold">{formatPrice(basePrice)}</span>
                    </div>
                    {discountAmt > 0 && (
                      <div className="flex justify-between font-bold text-[var(--color-attendance)] bg-[var(--color-attendance)]/10 p-3 rounded-xl">
                        <span>Discount{!showOrder ? ` (${discountPct}%)` : ''}</span>
                        <span>-{formatPrice(discountAmt)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-medium text-muted-foreground">
                      <span>GST (18%)</span>
                      <span className="text-foreground font-bold">{formatPrice(gstAmt)}</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-end mb-10">
                    <span className="text-lg font-bold text-foreground">Total due today</span>
                    <span className="text-5xl font-display font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-core-hr)] to-[var(--color-payroll)]">{formatPrice(totalAmt)}</span>
                  </div>

                  {step === 'details' && (
                    <Button type="submit" form="checkout-form" size="lg" className="w-full h-16 rounded-2xl text-lg font-bold bg-slate-900 dark:bg-white text-white dark:text-foreground shadow-xl hover:-translate-y-0.5 transition-transform" disabled={createOrder.isPending}>
                      {createOrder.isPending ? "Processing..." : "Continue to Secure Payment"}
                    </Button>
                  )}
                  {step === 'details' && createOrder.error && (
                    <p role="alert" className="mt-4 text-sm font-semibold text-red-700" data-testid="text-order-error">
                      {errMessage(createOrder.error, 'The order could not be created. Please try again.')}
                    </p>
                  )}

                  <div className="mt-8 flex items-center justify-center gap-2 text-xs font-bold text-muted-foreground bg-muted/50 py-4 rounded-xl border border-border">
                    <ShieldCheck className="w-5 h-5 text-[var(--color-attendance)]" /> Prototype checkout · No real charges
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
