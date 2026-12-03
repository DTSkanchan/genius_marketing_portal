import type { AdminCreatedOrder, CheckoutPrefill } from '@workspace/api-client-react';

export interface RazorpayProof { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }
interface Options {
  key: string; order_id: string; amount: number; currency: 'INR'; name: string;
  prefill: CheckoutPrefill; handler: (proof: RazorpayProof) => void;
  modal: { ondismiss: () => void };
}
interface Checkout { open(): void; on(event: 'payment.failed', fn: () => void): void }
declare global { interface Window { Razorpay?: new (options: Options) => Checkout } }
let loading: Promise<void> | undefined;
export async function loadRazorpay() {
  if (window.Razorpay) return;
  if (!loading) loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    const timer = window.setTimeout(() => fail(), 15_000);
    function fail() { window.clearTimeout(timer); script.remove(); loading = undefined; reject(new Error('Payment window could not load. Please retry or contact support.')); }
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => { window.clearTimeout(timer); if (window.Razorpay) resolve(); else fail(); };
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return loading;
}
export async function openRazorpay(order: AdminCreatedOrder, prefill: CheckoutPrefill, success: (proof: RazorpayProof) => void, dismiss: () => void, failed: () => void) {
  await loadRazorpay();
  if (!order.gatewayKeyId || !order.gatewayOrderId || order.amountPaise !== order.total * 100 || order.currency !== 'INR') throw new Error('Payment configuration is invalid. Contact support.');
  const checkout = new window.Razorpay!({
    key: order.gatewayKeyId, order_id: order.gatewayOrderId, amount: order.amountPaise,
    currency: 'INR', name: 'GeniusPayHR', prefill, handler: success, modal: { ondismiss: dismiss },
  });
  checkout.on('payment.failed', failed);
  checkout.open();
}
