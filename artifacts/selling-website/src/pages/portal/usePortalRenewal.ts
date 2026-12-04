import { useEffect, useRef, useState } from 'react';
import {
  gatewayHealth, getOrder, renewPortalSubscription, verifyGatewayPayment, mockGatewayPayment,
  type AdminAccount, type AdminCreatedOrder, type AdminPaymentInput, type AdminOrderStatus, type CheckoutPayment,
} from '@workspace/api-client-react';
import { openRazorpay } from '@/lib/checkout/razorpay';
import { verifyAndRecover } from '@/lib/checkout/recovery';
import { inr } from '@/lib/checkout/pricing';
import { errMessage, useLogoutOn401 } from './portalAuth';
import { trackAnalyticsEvent } from '@/lib/tracking';

/** Renewal uses the same gateway, SDK and recovery functions as public checkout.
 * Never saves a session: renewal verification cannot replace the signed-in user. */
export function usePortalRenewal(account: AdminAccount | undefined, refresh: () => Promise<unknown>) {
  const [order, setOrder] = useState<AdminCreatedOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState<unknown>(null);
  const [mock, setMock] = useState(false);
  const [terminal, setTerminal] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const working = useRef(false);
  const createKey = useRef(crypto.randomUUID());
  const abort = useRef(new AbortController());
  useLogoutOn401(failure);
  useEffect(() => { abort.current = new AbortController(); return () => abort.current.abort(); }, []);

  const complete = async (result: CheckoutPayment | AdminOrderStatus | null) => {
    if (abort.current.signal.aborted) return;
    if (!result) { setUncertain(true); setMessage('Payment confirmation is pending. Do not pay again. Check status or contact support.'); return; }
    if (result.status === 'Paid') {
      if (!terminal) trackAnalyticsEvent('payment_success', { location: 'portal_renewal' });
      setUncertain(false); setTerminal(true); setMessage('Payment received. Your subscription has been renewed.');
      await refresh();
    } else if (result.status === 'UnderReview') {
      setUncertain(false); setTerminal(true); setMessage('Payment received, our team will contact you.');
      await refresh();
    } else if (result.status === 'Expired') {
      setUncertain(false); setOrder(null); createKey.current = crypto.randomUUID(); setMessage('This order expired. You can start a new renewal.');
    } else {
      setUncertain(true); setMessage('Payment confirmation is pending. Do not pay again. Check status or contact support.');
    }
  };
  const verify = async (current: AdminCreatedOrder, proof?: AdminPaymentInput) => {
    const key = crypto.randomUUID();
    try {
      await complete(await verifyAndRecover(
        () => proof ? verifyGatewayPayment(current.orderId, proof, { headers: { 'Idempotency-Key': key }, signal: abort.current.signal })
          : mockGatewayPayment(current.orderId, { headers: { 'Idempotency-Key': key }, signal: abort.current.signal }),
        signal => getOrder(current.orderId, { signal }), abort.current.signal));
    } catch (e) {
      setFailure(e);
      const code = (e as { data?: { code?: string } })?.data?.code;
      setMessage(code === 'PAYMENT_INVALID' ? 'Payment could not be verified. No access was granted. Retry payment or contact support.'
        : errMessage(e, 'Payment could not be confirmed. Contact support before trying again.'));
    } finally { working.current = false; setBusy(false); }
  };
  const pay = async (current: AdminCreatedOrder, mode: 'mock' | 'real') => {
    if (mode === 'mock') { await verify(current); return; }
    await openRazorpay(current, {
      name: account?.user.name ?? '', email: account?.user.email ?? '', contact: '',
    },
      proof => { void verify(current, { razorpayOrderId: proof.razorpay_order_id, razorpayPaymentId: proof.razorpay_payment_id, razorpaySignature: proof.razorpay_signature }); },
      () => { working.current = false; setBusy(false); setMessage('Payment window closed. Retry on this same renewal order.'); },
      () => { working.current = false; setBusy(false); setMessage('Payment failed. Retry on this same renewal order or contact support.'); });
  };
  const start = async () => {
    if (working.current || terminal || uncertain || account?.user.role !== 'company_admin') return;
    working.current = true; setBusy(true); setMessage(''); setFailure(null);
    try {
      const health = await gatewayHealth();
      if (health.mode === 'real' && !health.adminReachable) throw new Error('The Admin payment service is unavailable.');
      setMock(health.mode === 'mock');
      let current = order;
      if (current && Date.parse(current.expiresAt) <= Date.now()) { current = null; setOrder(null); createKey.current = crypto.randomUUID(); }
      if (!current) {
        current = await renewPortalSubscription({ headers: { 'Idempotency-Key': createKey.current } });
        setOrder(current);
        if (health.mode === 'mock') {
          setMessage(`Renewal order ready. Total including GST: ${inr(current.total)}. Select Mock payment (test mode) to continue.`);
          working.current = false; setBusy(false); return;
        }
      }
      await pay(current, health.mode);
    } catch (e) { setFailure(e); setMessage(errMessage(e, e instanceof Error ? e.message : 'Renewal could not be started.')); working.current = false; setBusy(false); }
  };
  return {
    start, message, busy: busy || terminal || uncertain,
    label: busy ? 'Processing…' : terminal ? 'Payment received' : uncertain ? 'Confirmation pending' : order ? mock ? 'Mock payment (test mode)' : 'Retry renewal payment' : 'Renew subscription',
    checkStatus: uncertain && order ? async () => { try { await complete(await getOrder(order.orderId)); } catch (e) { setFailure(e); setMessage(errMessage(e, 'Status is unavailable. Contact support.')); } } : null,
  };
}
