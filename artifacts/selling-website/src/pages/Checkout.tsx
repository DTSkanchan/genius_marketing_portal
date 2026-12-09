import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  useGetPackages, useGatewayHealth, createOrder, validateCoupon, verifyGatewayPayment,
  mockGatewayPayment, getOrder, gatewayHealth, getRenewalCheckout,
  getGetPackagesQueryKey, getGatewayHealthQueryKey,
  type CheckoutContext, type CheckoutPayment, type AdminOrderStatus, type AdminOrderInput, type AdminPaymentInput,
} from '@workspace/api-client-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Lock, CheckCircle, CreditCard } from 'lucide-react';
import { CheckoutFields, checkoutSchema, type CheckoutValues } from '@/components/checkout/CheckoutFields';
import { PricingEstimatePanel } from '@/components/pricing/PricingEstimatePanel';
import {
  cycleSummaryLabel,
  estimate,
  firstOfferedCycle,
  formatSlabLabel,
  inr,
  isBillingCycleValidationError,
  offeredCycles,
  parseCycle,
  RESET_CYCLE_MESSAGE,
  resolveSlabContext,
} from '@/lib/checkout/pricing';
import { openRazorpay, type RazorpayProof } from '@/lib/checkout/razorpay';
import { verifyAndRecover, retryable } from '@/lib/checkout/recovery';
import { saveSession, useClearPortalCache, errMessage } from '@/pages/portal/portalAuth';
import { trackAnalyticsEvent } from '@/lib/tracking';
import { usePhoneCountries } from '@/components/PhoneField';
import { extractPhoneServerError, validateNationalPhone } from '@/lib/phone';

const CACHE = 'genius_checkout_order';
function restore(): CheckoutContext | null {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE) ?? 'null') as CheckoutContext | null;
    return c && typeof c.order?.orderId === 'string' && typeof c.packageId === 'number' &&
      [0, 1, 2, 3].includes(c.billingCycle) && typeof c.prefill?.email === 'string' ? c : null;
  } catch { return null; }
}
function store(c: CheckoutContext | null) { try { if (c) sessionStorage.setItem(CACHE, JSON.stringify(c)); else sessionStorage.removeItem(CACHE); } catch { /* Flow remains usable without browser storage. */ } }
type ApiFailure = { status?: number; data?: { code?: string; error?: string; fields?: Record<string, string> } };
export default function Checkout() {
  const [, navigate] = useLocation();
  const params = new URLSearchParams(window.location.search);
  const renewalId = params.get('renewal') === 'true' ? params.get('orderId') : null;
  const initial = useRef(renewalId ? null : restore());
  const [context, setContext] = useState<CheckoutContext | null>(initial.current);
  const [result, setResult] = useState<CheckoutPayment | AdminOrderStatus | null>(null);
  const [busy, setBusy] = useState<'idle' | 'creating' | 'opening' | 'verifying'>('idle');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [uncertain, setUncertain] = useState(false);
  const [renewalLoading, setRenewalLoading] = useState(!!renewalId);
  const [coupon, setCoupon] = useState<{ signature: string; percent: number; valid: boolean; message: string } | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const attempt = useRef<{ body: string; key: string } | null>(null);
  const verifying = useRef(false);
  const abort = useRef(new AbortController());
  const autoCoupon = useRef(false);
  const clearPortalCache = useClearPortalCache();
  const packages = useGetPackages({ query: { queryKey: getGetPackagesQueryKey(), retry: false } });
  const health = useGatewayHealth({ query: { queryKey: getGatewayHealthQueryKey(), retry: false, refetchInterval: 30_000 } });
  const { countries: phoneCountries, defaultIndiaId } = usePhoneCountries();
  const form = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { companyName: '', contactName: '', email: '', phone: '', phoneCountryId: null, gstin: '', industryId: 0, countryId: 0, stateId: 0, cityId: 0,
      employeeCount: Number(params.get('employees') ?? 10), packageId: Number(params.get('packageId') ?? 0),
      billingCycle: parseCycle(params.get('cycle')), couponCode: params.get('coupon') ?? '', password: '', confirmPassword: '' },
  });
  const values = form.watch();
  const selected = packages.data?.find(p => p.id === values.packageId);
  const signature = `${values.packageId}:${values.billingCycle}:${values.couponCode.trim()}`;
  const percent = coupon?.signature === signature && coupon.valid ? coupon.percent : 0;
  const preview = estimate(selected, values.employeeCount, values.billingCycle, percent);
  const activeBand = context
    ? resolveSlabContext(packages.data?.find(p => p.id === context.packageId), context.employeeCount).active
    : 'band' in preview
      ? preview.band
      : null;
  const expired = !!context && (result?.status === 'Expired' || Date.parse(context.order.expiresAt) <= now);
  const terminal = result?.status === 'Paid' || result?.status === 'UnderReview';
  const totals = result && 'total' in result ? result : context?.order ?? ('total' in preview ? preview : null);
  const modeReady = health.data?.mode === 'mock' || (health.data?.mode === 'real' && health.data.adminReachable);
  useEffect(() => {
    const controller = new AbortController(); abort.current = controller;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => { controller.abort(); clearInterval(timer); };
  }, []);
  useEffect(() => {
    if (!renewalId) return;
    let active = true;
    getRenewalCheckout(renewalId).then(c => { if (active) { setContext(c); setError(''); } })
      .catch(e => { if (active) setError(errMessage(e, 'Sign in and return to Subscription to retry this renewal.')); })
      .finally(() => { if (active) setRenewalLoading(false); });
    return () => { active = false; };
  }, [renewalId]);
  useEffect(() => {
    if (!context) return;
    let active = true;
    getOrder(context.order.orderId).then(data => { if (active) {
      if (data.status === 'Paid' || data.status === 'UnderReview') store(null);
      setResult(previous => previous?.status === 'Paid' || previous?.status === 'UnderReview' ? previous : data);
    } })
      .catch(e => { if (active) setError(errMessage(e, 'Could not check the saved order. Do not create another payment until its status is known.')); });
    return () => { active = false; };
  }, [context?.order.orderId]);

  async function applyCoupon() {
    const b = form.getValues(), sig = `${b.packageId}:${b.billingCycle}:${b.couponCode.trim()}`;
    if (!b.couponCode.trim()) { setCoupon(null); return; }
    setCouponBusy(true);
    try {
      const r = await validateCoupon({ code: b.couponCode.trim(), packageId: b.packageId, billingCycle: b.billingCycle });
      setCoupon({ signature: sig, valid: r.valid, percent: r.valid ? r.discountPercent : 0, message: r.message });
    } catch (e) {
      if (isBillingCycleValidationError(e)) {
        const fallback = firstOfferedCycle(packages.data ?? []);
        form.setValue('billingCycle', fallback);
        setError(RESET_CYCLE_MESSAGE);
        setCoupon(null);
      } else {
        setCoupon({ signature: sig, valid: false, percent: 0, message: errMessage(e, 'Coupon could not be checked. Retry.') });
      }
    }
    finally { setCouponBusy(false); }
  }
  useEffect(() => {
    if (!packages.data?.length) return;
    const offered = offeredCycles(packages.data);
    if (!offered.some(c => c.id === form.getValues('billingCycle'))) {
      form.setValue('billingCycle', firstOfferedCycle(packages.data));
    }
    if (params.get('coupon') && !autoCoupon.current) { autoCoupon.current = true; void applyCoupon(); }
  }, [packages.data]);
  async function create(data: CheckoutValues) {
    if (!('total' in estimate(packages.data?.find(p => p.id === data.packageId), data.employeeCount, data.billingCycle, percent))) return;
    if (context && !expired) return;
    const trimmedPhone = data.phone.trim();
    const resolvedPhoneCountryId = data.phoneCountryId ?? defaultIndiaId;
    const phoneCountry = phoneCountries.find(c => c.id === resolvedPhoneCountryId);
    const phoneErr = validateNationalPhone(trimmedPhone, phoneCountry, { optional: true });
    if (phoneErr) {
      form.setError('phone', { message: phoneErr });
      return;
    }
    setBusy('creating'); setError(''); form.clearErrors();
    const { confirmPassword: _, phone: _rawPhone, phoneCountryId: _rawPhoneCountryId, ...input } = data;
    const body: AdminOrderInput = {
      ...input,
      phone: trimmedPhone ? trimmedPhone : undefined,
      phoneCountryId: trimmedPhone && phoneCountry ? phoneCountry.id : undefined,
      gstin: input.gstin || undefined,
      couponCode: coupon?.signature === signature && coupon.valid ? input.couponCode : undefined,
    };
    const fingerprint = JSON.stringify(body);
    if (attempt.current?.body !== fingerprint) attempt.current = { body: fingerprint, key: crypto.randomUUID() };
    try {
      const order = await createOrder(body, { headers: { 'Idempotency-Key': attempt.current.key } });
      const c: CheckoutContext = { order, packageId: data.packageId, billingCycle: data.billingCycle, employeeCount: data.employeeCount,
        prefill: { name: data.contactName, email: data.email, contact: trimmedPhone } };
      setResult(null); setContext(c); store(c); attempt.current = null;
      form.resetField('password'); form.resetField('confirmPassword');
      trackAnalyticsEvent('order_created', { location: 'checkout_details', package_id: String(c.packageId), billing_cycle: String(c.billingCycle) });
    } catch (e) {
      const f = e as ApiFailure;
      if (isBillingCycleValidationError(e)) {
        form.setValue('billingCycle', firstOfferedCycle(packages.data ?? []));
        setError(RESET_CYCLE_MESSAGE);
        form.setError('billingCycle', { message: RESET_CYCLE_MESSAGE });
        attempt.current = null;
        return;
      }
      const text = f.data?.code === 'EMAIL_EXISTS' ? 'An account with this email already exists. Sign in instead.' : errMessage(e, 'The order could not be created. Please retry.');
      setError(text);
      for (const [field, detail] of Object.entries(f.data?.fields ?? {})) {
        if (field === 'phone' || field === 'mobile' || field === 'phoneCountryId') {
          form.setError('phone', { message: detail });
        } else if (field in form.getValues()) {
          form.setError(field as keyof CheckoutValues, { message: detail });
        }
      }
      const serverPhoneErr = extractPhoneServerError(e);
      if (serverPhoneErr) form.setError('phone', { message: serverPhoneErr });
      if (f.data?.code === 'EMAIL_EXISTS') form.setError('email', { message: text });
      if (!retryable(e)) attempt.current = null;
    } finally { setBusy('idle'); }
  }
  function accept(data: CheckoutPayment | AdminOrderStatus) {
    if (data.status === 'Paid' && result?.status !== 'Paid') {
      trackAnalyticsEvent('payment_success', { package_id: context?.packageId ?? '', billing_cycle: String(context?.billingCycle ?? '') });
    }
    setResult(data);
    if (data.status === 'Paid' || data.status === 'UnderReview') {
      store(null); setMessage(''); setError(''); setUncertain(false);
      if (data.status === 'Paid' && 'session' in data && data.session && !data.alreadyProcessed) {
        clearPortalCache(); saveSession(data.session); navigate('/portal/dashboard');
      }
    }
  }
  async function verify(proof?: RazorpayProof) {
    if (!context || verifying.current) return;
    verifying.current = true; setBusy('verifying'); setError(''); setMessage('Confirming payment…'); setUncertain(true);
    const key = crypto.randomUUID(), signal = abort.current.signal, id = context.order.orderId;
    const payment: AdminPaymentInput | undefined = proof ? { razorpayOrderId: proof.razorpay_order_id, razorpayPaymentId: proof.razorpay_payment_id, razorpaySignature: proof.razorpay_signature } : undefined;
    try {
      const data = await verifyAndRecover(
        () => payment ? verifyGatewayPayment(id, payment, { headers: { 'Idempotency-Key': key }, signal })
          : mockGatewayPayment(id, { headers: { 'Idempotency-Key': key }, signal }),
        s => getOrder(id, { signal: s }), signal);
      if (signal.aborted) return;
      if (data) { accept(data); setUncertain(false); if (!['Paid', 'UnderReview', 'Expired'].includes(data.status)) setError('Payment has not been confirmed. Retry or contact support.'); }
      else setMessage('Payment confirmation is pending. Do not pay again. Check status, sign in, or contact support.');
    } catch (e) {
      if (signal.aborted) return;
      setUncertain(false); setMessage('');
      setError((e as ApiFailure).data?.code === 'PAYMENT_INVALID' ? 'Payment could not be verified. No access was granted. Retry payment or contact support.' : errMessage(e, 'Payment could not be confirmed. Contact support.'));
    } finally { verifying.current = false; if (!signal.aborted) setBusy('idle'); }
  }
  async function pay() {
    if (!context || busy !== 'idle' || expired || terminal || uncertain) return;
    setBusy('opening'); setError(''); setMessage('');
    try {
      const current = await gatewayHealth();
      if (current.mode !== health.data?.mode) { await health.refetch(); throw new Error('Payment mode changed. Review the payment method and try again.'); }
      if (current.mode === 'mock') { await verify(); return; }
      if (!current.adminReachable) throw new Error('The payment service is unavailable. Please retry later.');
      await openRazorpay(context.order, context.prefill, proof => { void verify(proof); },
        () => { if (!verifying.current) { setBusy('idle'); setMessage('Payment window closed. Your order is saved; retry payment on this same order.'); } },
        () => setMessage('Payment was not completed. Retry in the payment window or contact support.'));
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not open payment. Retry.'); setBusy('idle'); }
  }
  const stage = terminal ? 'success' : context ? 'payment' : 'details';
  const shell = (node: React.ReactNode) => <AppLayout><div className="flex justify-center px-4 py-40 text-center">{node}</div></AppLayout>;
  if (packages.isLoading || renewalLoading) return shell(<p role="status">Loading checkout…</p>);
  if (packages.isError) return shell(<div role="alert">Plans could not be loaded. <Button onClick={() => packages.refetch()}>Retry</Button></div>);
  if (renewalId && !context) return shell(<div role="alert">{error}<p><Link href="/portal/subscription">Back to Subscription</Link></p><Link href="/portal/login">Sign in</Link></div>);
  return <AppLayout><div className="min-h-screen pb-24 bg-background text-foreground">
    <div className="bg-card border-b border-border pt-32 pb-8 sticky top-0 z-30"><div className="container mx-auto px-4 md:px-8 max-w-7xl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6"><h1 className="font-display text-3xl font-extrabold text-foreground flex items-center gap-3"><Lock className="w-6 h-6 text-[var(--color-compliance)]" /> Secure Checkout</h1>
        <div className="flex flex-wrap gap-3 text-sm font-bold">{['details', 'payment', 'success'].map((s, i) => <span key={s} className={`px-4 py-2 rounded-full ${stage === s ? 'bg-slate-900 text-white dark:bg-white dark:text-foreground' : 'text-muted-foreground bg-muted'}`}>{i + 1}. {s[0].toUpperCase() + s.slice(1)}</span>)}</div>
      </div></div></div>
    <div className="container mx-auto px-4 md:px-8 max-w-7xl mt-12">
      {terminal ? <div className="bg-card border border-border rounded-3xl p-8 md:p-20 text-center max-w-3xl mx-auto shadow-2xl" data-testid="payment-result">
        <CheckCircle className="w-20 h-20 text-green-600 mx-auto mb-6" />
        <h2 className="font-display text-3xl font-bold">{result.status === 'UnderReview' ? 'Payment received, our team will contact you.' : 'Payment received. Sign in with the email and password you used.'}</h2>
        {result.invoiceNumber && <p className="mt-6">Invoice number: {result.invoiceNumber}</p>}
        {totals && <p className="mt-4 text-2xl font-bold">Total paid: {inr(totals.total)}</p>}
        <div className="mt-8 flex flex-wrap justify-center gap-4"><Link href="/portal/login" className="font-bold underline">Sign in</Link>{renewalId && result.status === 'Paid' && <Link href="/portal/dashboard" className="font-bold underline">Go to portal</Link>}</div>
      </div> : <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        <div className="lg:col-span-8 min-w-0 space-y-8"><div className="bg-card border border-border p-6 md:p-10 rounded-3xl shadow-xl">
          {!context ? <><h2 className="font-display text-3xl font-bold mb-8">Organization Details</h2><CheckoutFields form={form} packages={packages.data ?? []} onSubmit={create} /></>
            : <><h2 className="font-display text-3xl font-bold mb-8 flex items-center gap-3"><CreditCard /> Secure Payment</h2>
              <p className="break-all">Order: {context.order.orderId}</p>
              <p className="mt-4">{packages.data?.find(p => p.id === context.packageId)?.name} · {context.employeeCount} employees · {cycleSummaryLabel(context.billingCycle)}</p>
              {health.isLoading && <p role="status">Checking payment mode…</p>}
              {health.isError && <p role="alert">Payment mode could not be confirmed. <button onClick={() => health.refetch()}>Retry</button></p>}
              {health.data?.mode === 'real' && !health.data.adminReachable && <p role="alert">The payment service is unavailable. Please retry later.</p>}
              {expired ? <div role="alert" className="mt-6"><p>This order expired.</p>{renewalId ? <Link href="/portal/subscription">Return to Subscription</Link> :
                <Button onClick={() => { setContext(null); store(null); setResult(null); setUncertain(false); setError(''); setMessage(''); }}>Create a new order</Button>}</div> :
                <Button className="mt-8 w-full max-w-sm h-16 text-lg rounded-2xl font-bold bg-[var(--color-core-hr)] hover:bg-[var(--color-core-hr)]/90 text-white border-0 shadow-xl shadow-[var(--color-core-hr)]/25 hover:-translate-y-0.5 transition-transform" disabled={busy !== 'idle' || !modeReady || uncertain} onClick={pay}>
                  {busy === 'verifying' ? 'Confirming payment…' : busy === 'opening' ? 'Opening payment…' : health.data?.mode === 'mock' ? 'Mock payment (test mode)' : health.data?.mode === 'real' ? 'Pay securely with Razorpay' : 'Payment unavailable'}
                </Button>}
              {uncertain && busy === 'idle' && <Button className="mt-4" onClick={async () => { try { accept(await getOrder(context.order.orderId)); } catch (e) { setError(errMessage(e, 'Status unavailable. Contact support.')); } }}>Check payment status</Button>}
            </>}
          {message && <p role="status" className="mt-6">{message}</p>}
          {error && <p role="alert" className="mt-6 text-red-700">{error} <Link href="/portal/login" className="underline">Sign in</Link> or <Link href="/contact" className="underline">contact support</Link>.</p>}
        </div></div>
        <div className="lg:col-span-4 min-w-0"><div className="bg-card border border-border rounded-3xl p-6 md:p-8 shadow-xl">
          <h2 className="font-display text-2xl font-bold mb-6">Plan Summary {!context && <small className="text-sm">Estimate</small>}</h2>
          <p className="mb-6 font-bold">{context ? packages.data?.find(p => p.id === context.packageId)?.name : selected?.name}</p>
          {!context && !selected?.isCustom && <>
            <label htmlFor="checkout-coupon">Coupon</label>
            <div className="flex gap-2 mb-4">
              <Input id="checkout-coupon" maxLength={50} {...form.register('couponCode')} />
              <Button type="button" variant="outline" onClick={applyCoupon} disabled={couponBusy || !values.couponCode.trim()}>Apply</Button>
            </div>
            {coupon?.signature === signature && <p role="status" className="mb-4 text-sm">{coupon.message}</p>}
          </>}
          {selected?.isCustom && !context ? (
            <div className="mb-6">
              <p className="font-semibold mb-2">Contact Sales for this plan.</p>
              <Link href="/contact" className="underline">Contact Sales</Link>
            </div>
          ) : !context && 'outsideSlabs' in preview && preview.outsideSlabs ? (
            <div className="mb-6 rounded-2xl border border-border bg-muted/60 p-5" data-testid="checkout-outside-slabs">
              <p className="font-semibold text-foreground mb-1">Custom quote required</p>
              <p className="text-sm text-muted-foreground mb-4">{preview.error}</p>
              <Button asChild className="w-full rounded-xl font-semibold">
                <Link href={`/contact?packageId=${selected?.id ?? ''}&employees=${values.employeeCount}`}>
                  Talk to Sales
                </Link>
              </Button>
            </div>
          ) : (
            <div className="mb-6">
              <PricingEstimatePanel
                isCustom={!!selected?.isCustom && !context}
                isLoading={packages.isLoading || couponBusy}
                error={!context && 'error' in preview ? preview.error : null}
                employees={context ? context.employeeCount : values.employeeCount}
                cycleName={cycleSummaryLabel(context ? context.billingCycle : values.billingCycle)}
                slabLabel={activeBand ? formatSlabLabel(activeBand) : undefined}
                amounts={totals ? { gross: totals.gross, discount: totals.discount, net: totals.gross - totals.discount, gst: totals.gst, total: totals.total } : null}
                couponCode={!context && coupon?.signature === signature && coupon.valid ? values.couponCode.trim() : undefined}
                confirmed={!!context}
              />
            </div>
          )}
          {!context && <Button type="submit" form="checkout-form" className="w-full h-16 rounded-2xl text-lg font-bold bg-slate-900 dark:bg-white text-white dark:text-foreground shadow-xl hover:-translate-y-0.5 transition-transform" disabled={busy === 'creating' || !('total' in preview) || couponBusy}>{busy === 'creating' ? 'Processing…' : 'Continue to Secure Payment'}</Button>}
        </div></div>
      </div>}
    </div>
  </div></AppLayout>;
}
