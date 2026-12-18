import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { logoutGatewaySession, type AdminAccount } from '@workspace/api-client-react';

// The HttpOnly cookie alone authenticates. Clear legacy hints, never replace them
// with a second local "logged in" flag; reloads must check the server.
export const saveSession = (_account: AdminAccount) => clearSession();
export const clearSession = () => {
  try {
  sessionStorage.removeItem('genius_portal_token');
  sessionStorage.removeItem('genius_portal_session');
  } catch { /* Migration cleanup only; cookie authentication needs no JS storage. */ }
};
export const statusOf = (e: unknown): number | undefined => (e as { status?: number } | null)?.status;
export const errMessage = (e: unknown, fallback: string): string => {
  if (statusOf(e) === 403) return 'You do not have permission to do that. Please contact your Company Admin.';
  const d = (e as { data?: { message?: string; error?: string } } | null)?.data;
  return d?.message || d?.error || fallback;
};
export const formatINR = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);
export const formatDate = (s: string | null) => s
  ? new Date(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : 'Not available';
export const formatDateTime = (s: string | null) => s
  ? new Date(s).toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata',
    }) : 'Not available';
export const calendarDate = (s: string | null) => s ? formatDate(`${s.slice(0, 10)}T00:00:00+05:30`) : 'Not available';

export const loginMessage = (e: unknown) => statusOf(e) === 401
  ? /lock|too many attempts/i.test(errMessage(e, '')) ? 'Too many attempts. Try again in 15 minutes.' : 'Incorrect email or password.'
  : errMessage(e, 'Sign in failed. Please try again.');
export function retryAfterSeconds(e: unknown) {
  const headers = (e as { headers?: Headers } | null)?.headers;
  const value = headers?.get?.('Retry-After');
  if (!value) return 60;
  const seconds = /^\d+$/.test(value) ? Number(value) : Math.ceil((Date.parse(value) - Date.now()) / 1000);
  return Number.isFinite(seconds) ? Math.max(1, seconds) : 60;
}

export const statusClass = (s: string) =>
  s === 'Active' || s === 'Paid'
    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
    : s === 'Expiring Soon'
      ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
      : 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300';

export function useClearPortalCache() {
  const qc = useQueryClient();
  return () =>
    qc.removeQueries({
      predicate: (q) => {
        const k = String(q.queryKey[0] ?? '');
        return k.startsWith('/api/portal') || k.startsWith('/api/orders');
      },
    });
}

export function useLogout() {
  const [, setLocation] = useLocation();
  const clear = useClearPortalCache();
  return async () => {
    try { await logoutGatewaySession(); }
    catch (e) { if (statusOf(e) !== 401) throw e; }
    clearSession(); clear(); setLocation('/portal/login');
  };
}

/** Logs out when any given error is a 401. */
export function useLogoutOn401(...errors: unknown[]) {
  const [, setLocation] = useLocation();
  const clear = useClearPortalCache();
  const hit = errors.some((e) => statusOf(e) === 401);
  useEffect(() => {
    if (hit) { clearSession(); clear(); setLocation('/portal/login?expired=1'); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hit]);
}
