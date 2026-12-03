import type { AdminOrderStatus, CheckoutPayment } from '@workspace/api-client-react';

export const retryable = (e: unknown) => {
  const status = (e as { status?: number })?.status;
  return status === undefined || status >= 500;
};
/** One verify retry, with the caller retaining its proof and idempotency key.
 * Polls never authenticate the customer: order reads cannot return a session. */
export async function verifyAndRecover(
  verify: () => Promise<CheckoutPayment>,
  read: (signal: AbortSignal) => Promise<AdminOrderStatus>,
  signal: AbortSignal,
  clock = { now: () => Date.now(), wait: (ms: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, ms);
    function abort() { clearTimeout(timer); reject(new DOMException('Aborted', 'AbortError')); }
    signal.addEventListener('abort', abort, { once: true });
    if (signal.aborted) abort();
  }) },
): Promise<CheckoutPayment | AdminOrderStatus | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    try { return await verify(); }
    catch (e) { if (!retryable(e)) throw e; }
  }
  const deadline = clock.now() + 60_000;
  while (clock.now() < deadline && !signal.aborted) {
    await clock.wait(Math.min(3_000, deadline - clock.now()), signal);
    if (clock.now() >= deadline) break;
    try {
      const timeout = AbortSignal.timeout(Math.max(1, Math.min(10_000, deadline - clock.now())));
      const result = await read(AbortSignal.any([signal, timeout]));
      if (result.status === 'Paid' || result.status === 'UnderReview' || result.status === 'Expired') return result;
    } catch (e) { if (!retryable(e)) throw e; }
  }
  return null;
}
