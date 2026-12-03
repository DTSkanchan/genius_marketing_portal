import test from 'node:test';
import assert from 'node:assert/strict';
import { estimate } from './pricing';
import { verifyAndRecover } from './recovery';
import { openRazorpay } from './razorpay';
import type { AdminPackage, AdminOrderStatus, CheckoutPayment } from '@workspace/api-client-react';

const prices = { monthly: 4999, quarterly: 14247, annual: 50990 };
const pkg: AdminPackage = {
  id: 25, name: 'Essential HR', tagline: '', isPopular: false, isFreeTrial: true, trialDays: 14,
  isCustom: false, maxUsers: 500, themeColor: null, supportLevel: null, prices, features: [],
  pricingTiers: [{ tierId: 1, minUsers: 1, maxUsers: 50, prices },
    { tierId: 2, minUsers: 51, maxUsers: 250, prices: { monthly: 8999, quarterly: 25647, annual: 91790 } },
    { tierId: 3, minUsers: 251, maxUsers: 500, prices: { monthly: 32999, quarterly: 94047, annual: 336590 } }],
};
test('band estimates, half-up GST/discount and custom/disabled/out-of-band validation', () => {
  assert.deepEqual(estimate(pkg, 10, 1), { gross: 14247, discount: 0, net: 14247, gst: 2564, total: 16811, band: pkg.pricingTiers[0] });
  assert.deepEqual(estimate(pkg, 10, 1, 10), { gross: 14247, discount: 1425, net: 12822, gst: 2308, total: 15130, band: pkg.pricingTiers[0] });
  for (const count of [1, 50, 51, 250, 500]) for (const cycle of [0, 1, 3] as const) assert.ok('total' in estimate(pkg, count, cycle));
  for (const count of [0, 501, 1.5, NaN]) assert.ok('error' in estimate(pkg, count, 0));
  assert.ok('error' in estimate({ ...pkg, isCustom: true }, 10, 0));
  const partial = { ...pkg, pricingTiers: [{ ...pkg.pricingTiers[0], prices: { ...prices, monthly: null } }] };
  assert.ok('error' in estimate(partial, 10, 0)); assert.ok('total' in estimate(partial, 10, 1));
});
const paid = { orderId: 'order', status: 'Paid', companyId: null, invoiceNumber: 'INV-1', invoiceUrl: null, alreadyProcessed: false, session: null } as CheckoutPayment;
const status = { orderId: 'order', status: 'Created', gross: 14247, discount: 0, gst: 2564, total: 16811, currency: 'INR', companyId: null, invoiceNumber: null, invoiceUrl: null } as AdminOrderStatus;
test('one verification retry uses the same closure/key; no poll after verified Paid', async () => {
  let calls = 0; const keys: string[] = [], key = 'same-idempotency-key';
  const result = await verifyAndRecover(async () => { keys.push(key); if (++calls === 1) throw { status: 500 }; return paid; },
    async () => { throw new Error('Polling should not run'); }, new AbortController().signal);
  assert.equal(result?.status, 'Paid'); assert.deepEqual(keys, [key, key]);
});
test('verify failures poll every 3 seconds, stop on Paid/UnderReview, never synthesize a session', async () => {
  for (const outcome of ['Paid', 'UnderReview'] as const) {
    let now = 0, calls = 0, reads = 0;
    const waits: number[] = [];
    const result = await verifyAndRecover(async () => { calls++; throw new TypeError('Network error'); },
      async () => ({ ...status, status: ++reads === 3 ? outcome : 'Created' }), new AbortController().signal,
      { now: () => now, wait: async ms => { waits.push(ms); now += ms; } });
    assert.equal(calls, 2); assert.equal(reads, 3); assert.deepEqual(waits, [3000, 3000, 3000]);
    assert.equal(result?.status, outcome); assert.equal(result && 'session' in result, false);
  }
});
test('polling stops within 60 seconds; PAYMENT_INVALID is not retried or polled', async () => {
  let now = 0, reads = 0;
  const result = await verifyAndRecover(async () => { throw { status: 500 }; }, async () => { reads++; return status; },
    new AbortController().signal, { now: () => now, wait: async ms => { now += ms; } });
  assert.equal(result, null); assert.equal(now, 60000); assert.equal(reads, 19);
  let calls = 0;
  await assert.rejects(verifyAndRecover(async () => { calls++; throw Object.assign(new Error('PAYMENT_INVALID'), { status: 400 }); },
    async () => { throw new Error('Must not poll'); }, new AbortController().signal), /PAYMENT_INVALID/);
  assert.equal(calls, 1);
});
test('Razorpay receives returned key/order/paise/INR and prefill; dismissal preserves the same order', async () => {
  const original = globalThis.window; let captured: any, opens = 0, dismissed = 0;
  (globalThis as any).window = { Razorpay: class { constructor(options: any) { captured = options; } on() {} open() { opens++; } } };
  try {
    const order = { orderId: 'same-order', status: 'Created', gatewayOrderId: 'order_gateway', gatewayKeyId: 'rzp_test_fixture',
      gross: 14247, discount: 0, gst: 2564, total: 16811, amountPaise: 1681100, currency: 'INR', expiresAt: '2099-01-01T00:00:00Z' } as const;
    const prefill = { name: 'Test', email: 'test@example.test', contact: '9000000001' };
    for (let i = 0; i < 2; i++) {
      await openRazorpay(order, prefill, () => {}, () => { dismissed++; }, () => {});
      assert.equal(captured.key, order.gatewayKeyId); assert.equal(captured.order_id, 'order_gateway');
      assert.equal(captured.amount, 1681100); assert.equal(captured.currency, 'INR'); assert.deepEqual(captured.prefill, prefill);
      captured.modal.ondismiss();
    }
    assert.equal(opens, 2); assert.equal(dismissed, 2);
  } finally { (globalThis as any).window = original; }
});
