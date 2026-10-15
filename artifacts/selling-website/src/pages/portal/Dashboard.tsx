import { useGetPackages, getGetPackagesQueryKey, useGetPortalSubscription, getGetPortalSubscriptionQueryKey, useGetPortalInvoices, getGetPortalInvoicesQueryKey, useAdvancePortalHrmsStatus, getGetPortalMeQueryKey, type PortalAccount } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { usePortal } from './PortalLayout';
import { authRequest, errMessage, formatDate, formatINR, statusClass, useLogoutOn401 } from './portalAuth';

const BILLING_MONTHS = { monthly: 1, quarterly: 3, annual: 12 } as const;

export default function Dashboard() {
  const { token, user, company: meCompany } = usePortal();
  const qc = useQueryClient();
  const advanceHrms = useAdvancePortalHrmsStatus({ request: authRequest(token) });
  const showDevControl = new URLSearchParams(window.location.search).get('dev') === '1' && user.role === 'company_admin';
  const sub = useGetPortalSubscription({ query: { enabled: !!token, queryKey: getGetPortalSubscriptionQueryKey(), retry: false }, request: authRequest(token) });
  const inv = useGetPortalInvoices({ query: { enabled: !!token, queryKey: getGetPortalInvoicesQueryKey(), retry: false }, request: authRequest(token) });
  useLogoutOn401(sub.error, inv.error, advanceHrms.error);
  const c = sub.data ?? null;
  const outstanding = inv.data?.filter((i) => i.status !== 'Paid').length;
  const hrmsCompany = c ?? meCompany;
  const pkgs = useGetPackages({ query: { enabled: !!c, queryKey: getGetPackagesQueryKey(), retry: false } });
  const pkg = c ? pkgs.data?.find((p) => p.id === c.packageId) : undefined;
  const pkgLoading = !pkgs.isError && !pkgs.data;
  const firstInvoice = inv.data?.reduce<(typeof inv.data)[number] | undefined>(
    (min, i) => (!min || new Date(i.issuedAt).getTime() < new Date(min.issuedAt).getTime() ? i : min), undefined);
  const price = c && pkg ? pkg.prices[c.billingCycle] * c.employeeCount * BILLING_MONTHS[c.billingCycle] : undefined;
  const nameLabel = user.role === 'company_admin' ? 'Admin Name' : 'Your Name';
  const label = 'text-xs font-bold uppercase tracking-wider text-muted-foreground';
  const retryPkgs = <button type="button" onClick={() => pkgs.refetch()} className="text-sm font-semibold text-primary underline-offset-2 hover:underline" data-testid="button-retry-packages">Retry</button>;
  const advanceHrmsStatus = () => advanceHrms.mutate(undefined, {
    onSuccess: (company) => {
      qc.setQueryData(getGetPortalSubscriptionQueryKey(), company);
      qc.setQueryData<PortalAccount>(getGetPortalMeQueryKey(), (account) => account ? { ...account, company } : account);
      void qc.invalidateQueries({ queryKey: getGetPortalSubscriptionQueryKey() });
      void qc.invalidateQueries({ queryKey: getGetPortalMeQueryKey() });
    },
  });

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
                <div className={label}>Package Taken</div>
                <div className="font-display text-3xl font-extrabold" data-testid="text-package-name">{c.packageName}</div>
                <div className="mt-1 text-sm font-semibold capitalize text-[var(--color-core-hr)]" data-testid="text-billing-cycle">{c.billingCycle} billing</div>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass(c.status)}`} data-testid="status-subscription">{c.status}</span>
            </div>
            <div className="mt-5">
              <div className={label}>Modules Taken</div>
              {pkgs.isError ? (
                <div className="mt-2 flex items-center gap-3 text-sm text-muted-foreground" data-testid="text-modules-error">Modules could not be loaded. {retryPkgs}</div>
              ) : pkgLoading ? <Skeleton className="mt-2 h-7 w-2/3" /> : !pkg || pkg.modules.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground" data-testid="text-modules-empty">No module details available.</p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2" data-testid="list-modules">
                  {pkg.modules.map((m, idx) => <span key={m} className="rounded-full bg-muted px-3 py-1 text-xs font-bold" data-testid={`badge-module-${idx}`}>{m}</span>)}
                </div>
              )}
            </div>
            <div className="mt-5 flex items-center justify-between gap-4 border-t border-border pt-4" data-testid="row-total-payable">
              <span>
                <span className="text-xl font-bold">Total Payable</span>
                <span className="mt-1 block text-xs text-muted-foreground">Per billing cycle, before GST and discounts</span>
              </span>
              {pkgs.isError ? (
                <span className="flex items-center gap-3 text-sm text-muted-foreground" data-testid="text-total-payable-error">Unavailable {retryPkgs}</span>
              ) : pkgLoading ? <Skeleton className="h-7 w-32" /> : price === undefined ? (
                <span className="text-sm text-muted-foreground" data-testid="text-total-payable-empty">Not available</span>
              ) : <span className="text-xl font-extrabold" data-testid="text-total-payable">{formatINR(price)}</span>}
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className={label}>{nameLabel}</div>
            <div className="mt-1 text-2xl font-bold" data-testid="text-user-name">{user.name}</div>
            <div className={`mt-4 ${label}`}>Company Name</div>
            <div className="mt-1 text-lg font-bold" data-testid="text-company-name">{c.name}</div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className={label}>Payment Done Date</div>
            {inv.isError ? (
              <div className="mt-2 flex items-center gap-3 text-sm text-muted-foreground" data-testid="text-payment-date-error">Could not be loaded.
                <button type="button" onClick={() => inv.refetch()} className="font-semibold text-primary hover:underline" data-testid="button-retry-invoices">Retry</button></div>
            ) : !inv.data ? <Skeleton className="mt-2 h-8 w-32" /> : (
              <div className="mt-1 text-2xl font-bold" data-testid="text-payment-date">{firstInvoice ? formatDate(firstInvoice.issuedAt) : 'No payments yet'}</div>
            )}
          </div>
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className={label}>Subscription Start Date</div>
                <div className="mt-1 text-2xl font-bold" data-testid="text-start-date">{formatDate(c.startDate)}</div>
              </div>
              <div>
                <div className={label}>Subscription ends</div>
                <div className="mt-1 text-2xl font-bold" data-testid="text-end-date">{formatDate(c.endDate)}</div>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Outstanding invoices</div>
            {inv.isError ? <p className="mt-2 text-sm text-muted-foreground">Could not be loaded.</p> : outstanding === undefined ? <Skeleton className="mt-2 h-8 w-32" /> : (
              <div className={`mt-1 text-2xl font-bold ${outstanding ? 'text-amber-600' : ''}`} data-testid="text-outstanding">
                {outstanding ? `${outstanding} unpaid` : 'None outstanding'}
              </div>
            )}
          </div>
        </div>
      )}
      <div className="mt-4 rounded-2xl border border-border bg-card p-6" data-testid="card-hrms-portal">
        <h2 className="font-display text-2xl font-extrabold">HRMS Portal</h2>
        {hrmsCompany.hrmsSetupStatus === 'Ready' ? (
          hrmsCompany.hrmsPortalUrl ? (
            <a href={hrmsCompany.hrmsPortalUrl} target="_blank" rel="noopener noreferrer"
              className="mt-4 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              data-testid="link-hrms-portal">Open HRMS Portal</a>
          ) : <p className="mt-3 text-sm text-muted-foreground">The HRMS portal link is not available yet.</p>
        ) : (
          <>
            <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-bold ${hrmsCompany.hrmsSetupStatus === 'In Progress' ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' : 'bg-muted text-muted-foreground'}`}
              data-testid="status-hrms-setup">{hrmsCompany.hrmsSetupStatus}</span>
            <p className="mt-3 text-sm text-muted-foreground">Your BD team is setting up your HRMS portal. This will activate once setup is complete.</p>
          </>
        )}
        {showDevControl && (
          <div className="mt-5 rounded-xl border border-dashed border-amber-500/60 p-4" data-testid="control-hrms-dev">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">Prototype only · BD setup demonstration</p>
            <Button variant="outline" className="h-auto whitespace-normal border-dashed text-sm"
              onClick={advanceHrmsStatus} disabled={advanceHrms.isPending || hrmsCompany.hrmsSetupStatus === 'Ready'}
              data-testid="button-advance-hrms-status">
              {advanceHrms.isPending ? 'Advancing…' : 'Advance HRMS status (dev only)'}
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">The real BD setup happens in Genius Admin. Ready uses a placeholder sandbox URL, not a provisioned HRMS tenant.</p>
            {advanceHrms.error && <p role="alert" className="mt-3 text-sm text-red-700">{errMessage(advanceHrms.error, 'HRMS setup status could not be advanced. Please try again.')}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
