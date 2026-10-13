import { useState } from 'react';
import { useLocation } from 'wouter';
import { useGetPortalSubscription, getGetPortalSubscriptionQueryKey, useRenewPortalSubscription, useGetPackages } from '@workspace/api-client-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { usePortal } from './PortalLayout';
import { authRequest, formatDate, statusClass, useLogoutOn401, statusOf, errMessage } from './portalAuth';

export default function Subscription() {
  const { token, user } = usePortal();
  const [, setLocation] = useLocation();
  const [err, setErr] = useState<string | null>(null);
  const sub = useGetPortalSubscription({ query: { enabled: !!token, queryKey: getGetPortalSubscriptionQueryKey(), retry: false }, request: authRequest(token) });
  const { data: packages } = useGetPackages();
  const renew = useRenewPortalSubscription({ request: authRequest(token) });
  useLogoutOn401(sub.error, renew.error);
  const c = sub.data;
  const limit = packages?.find((p) => p.id === c?.packageId)?.employeeLimits ?? '—';
  const isAdmin = user.role === 'company_admin';

  const doRenew = () => {
    setErr(null);
    renew.mutate(undefined, {
      onSuccess: (r) => setLocation(`/checkout?orderId=${encodeURIComponent(r.orderId)}&renewal=true`),
      onError: (e) => { if (statusOf(e) !== 401) setErr(errMessage(e, 'Renewal could not be started.')); },
    });
  };

  const rows = c ? [
    ['Package', c.packageName], ['Billing cycle', c.billingCycle], ['Employee limit', limit],
    ['Start date', formatDate(c.startDate)], ['End date', formatDate(c.endDate)],
  ] : [];

  return (
    <div className="max-w-3xl">
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-4xl font-extrabold">Subscription & Renewal</h1>
        {c && !sub.isError && <span className={`rounded-full px-4 py-1.5 text-sm font-bold ${statusClass(c.status)}`} data-testid="status-subscription">{c.status}</span>}
      </div>
      {sub.isError ? (
        <div className="rounded-2xl border border-border bg-card p-8">
          <p className="mb-4 font-semibold">Subscription could not be loaded.</p>
          <Button onClick={() => sub.refetch()} data-testid="button-retry-subscription">Retry</Button>
        </div>
      ) : !c ? <Skeleton className="h-64 w-full" /> : (
        <div className="rounded-2xl border border-border bg-card p-6 md:p-8">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-4 border-b border-border py-2.5 last:border-0">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{k}</span><span className="font-bold capitalize" data-testid={`text-${k.toLowerCase().replace(/ /g, '-')}`}>{v}</span>
            </div>
          ))}
          <div className="mt-6 border-t border-border pt-6">
            {isAdmin ? (
              <Button className="h-12 rounded-xl px-8 font-bold" onClick={doRenew} disabled={renew.isPending} data-testid="button-renew">
                {renew.isPending ? 'Starting renewal...' : 'Renew subscription'}
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground" data-testid="text-renew-restricted">Renewal can only be started by a Company Admin.</p>
            )}
            {err && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{err}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
