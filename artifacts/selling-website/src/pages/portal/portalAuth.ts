import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import type { Company, PortalUser } from '@workspace/api-client-react';

export const TOKEN_KEY = 'genius_portal_token';
const SESSION_KEY = 'genius_portal_session';

export const getToken = () => sessionStorage.getItem(TOKEN_KEY);
export const authRequest = (token: string | null) => ({ headers: { Authorization: `Bearer ${token ?? ''}` } });
export const saveSession = (token: string, user: PortalUser, company: Company) => {
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ user, company }));
};
export const clearSession = () => {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(SESSION_KEY);
};
export const statusOf = (e: unknown): number | undefined => (e as { status?: number } | null)?.status;
export const errMessage = (e: unknown, fallback: string): string => {
  const d = (e as { data?: { message?: string; error?: string } } | null)?.data;
  return d?.message || d?.error || fallback;
};
export const formatINR = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);
export const formatDate = (s: string) =>
  new Date(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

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
  return () => {
    clearSession();
    clear();
    setLocation('/portal/login');
  };
}

/** Logs out when any given error is a 401. */
export function useLogoutOn401(...errors: unknown[]) {
  const logout = useLogout();
  const hit = errors.some((e) => statusOf(e) === 401);
  useEffect(() => {
    if (hit) logout();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hit]);
}
