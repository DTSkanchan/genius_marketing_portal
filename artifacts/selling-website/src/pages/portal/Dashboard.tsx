import { useGetPortalSubscription, getGetPortalSubscriptionQueryKey, useGetPortalInvoices, getGetPortalInvoicesQueryKey } from '@workspace/api-client-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { usePortal } from './PortalLayout';
import { authRequest, formatDate, statusClass, useLogoutOn401 } from './portalAuth';

export default function Dashboard() {
  const { token, company: meCompany } = usePortal();
  const sub = useGetPortalSubscription({ query: { enabled: !!token, queryKey: getGetPortalSubscriptionQueryKey(), retry: false }, request: authRequest(token) });
  const inv = useGetPortalInvoices({ query: { enabled: !!token, queryKey: getGetPortalInvoicesQueryKey(), retry: false }, request: authRequest(token) });
  useLogoutOn401(sub.error, inv.error);
  const c = sub.data ?? null;
  const outstanding = inv.data?.filter((i) => i.status !== 'Paid').length;

  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-4xl font-extrabold">Dashboard</h1>
      <p className="mb-8 mt-1 text-muted-foreground">{meCompany.name}</p>
      {sub.isError ? (
        <div className="rounded-2xl border border-border bg-card p-8">
          <p className="mb-4 font-semibold">Subscription could not be loaded.</p>
          <Button onClick={() => sub.refetch()} data-testid="button-retry-subscription">Retry</Button>
        </div>
      ) : !c ? (
        <Skeleton className="h-56 w-full" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-6 md:col-span-2">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Package</div>
                <div className="font-display text-3xl font-extrabold" data-testid="text-package-name">{c.packageName}</div>
                <div className="mt-1 text-sm font-semibold capitalize text-[var(--color-core-hr)]" data-testid="text-billing-cycle">{c.billingCycle} billing</div>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass(c.status)}`} data-testid="status-subscription">{c.status}</span>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Subscription ends</div>
            <div className="mt-1 text-2xl font-bold" data-testid="text-end-date">{formatDate(c.endDate)}</div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Outstanding invoices</div>
            {outstanding === undefined ? <Skeleton className="mt-2 h-8 w-32" /> : (
              <div className={`mt-1 text-2xl font-bold ${outstanding ? 'text-amber-600' : ''}`} data-testid="text-outstanding">
                {outstanding ? `${outstanding} unpaid` : 'None outstanding'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
