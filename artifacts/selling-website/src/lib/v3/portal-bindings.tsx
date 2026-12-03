/**
 * Data/permission bindings for the generated portal views (src/pages/v3/PortalLoginV3.tsx,
 * PortalDashboardV3.tsx). The generator (scripts/portal-generator.mjs) only references `b.*` / `f.*`.
 */
import { useEffect, useState, type FormEvent, type ReactNode, type MouseEvent } from 'react';
import { useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import {
  useGetPortalMe, getGetPortalMeQueryKey, useGetPortalSubscription, getGetPortalSubscriptionQueryKey,
  useGetPortalInvoices, getGetPortalInvoicesQueryKey, useGetPackages, getGetPackagesQueryKey,
  useRenewPortalSubscription, useGetPortalUsers, getGetPortalUsersQueryKey, useInvitePortalUser,
  useLoginPortal, type Invoice, type PortalUser, type PortalAccount, type PortalUserRole,
} from '@workspace/api-client-react';
import {
  authRequest, errMessage, formatDate, saveSession, statusOf, useClearPortalCache, useLogout, useLogoutOn401,
} from '@/pages/portal/portalAuth';

export type PortalView = 'dashboard' | 'invoices' | 'subscription' | 'users';
const MONTHS = { monthly: 1, quarterly: 3, annual: 12 } as const;

export const fmtINR = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const addMonths = (iso: string, m: number) => { const d = new Date(iso); d.setMonth(d.getMonth() + m); return d.toISOString(); };

const StatusCard = ({ text, retry, testId }: { text: string; retry?: () => void; testId: string }) => (
  <section className={retry ? 'card' : 'card portal-loading'} aria-busy={!retry} data-testid={testId}>
    <p className="note">{text}</p>
    {retry && <div className="row"><button className="btn" type="button" onClick={retry} data-testid={`button-retry-${testId}`}>Retry</button></div>}
  </section>
);
const RetryBtn = ({ onClick, id }: { onClick: () => void; id: string }) => (
  <button className="btn ghost" type="button" onClick={onClick} data-testid={`button-retry-${id}`} style={{ padding: '4px 12px', fontSize: 12 }}>Retry</button>
);

export function usePortalV3Bindings(view: PortalView, token: string | null) {
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const logout = useLogout();
  const req = authRequest(token);
  const me = useGetPortalMe({ query: { enabled: !!token, queryKey: getGetPortalMeQueryKey(), retry: false }, request: req });
  const account: PortalAccount | undefined = me.data;
  const isAdmin = account?.user.role === 'company_admin';
  const sub = useGetPortalSubscription({ query: { enabled: !!token, queryKey: getGetPortalSubscriptionQueryKey(), retry: false }, request: req });
  const inv = useGetPortalInvoices({ query: { enabled: !!token, queryKey: getGetPortalInvoicesQueryKey(), retry: false }, request: req });
  const pkgs = useGetPackages({ query: { enabled: !!sub.data, queryKey: getGetPackagesQueryKey(), retry: false } });
  const users = useGetPortalUsers({ query: { enabled: !!token && isAdmin, queryKey: getGetPortalUsersQueryKey(), retry: false }, request: req });
  const renew = useRenewPortalSubscription({ request: req });
  const invite = useInvitePortalUser({ request: req });
  useLogoutOn401(me.error, sub.error, inv.error, users.error, renew.error, invite.error);

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [sheet, setSheet] = useState<Invoice | null>(null);
  const [renewMsg, setRenewMsg] = useState('');
  const [inv_name, setInvName] = useState('');
  const [inv_email, setInvEmail] = useState('');
  const [inv_role, setInvRole] = useState<PortalUserRole>('billing_only');
  const [inviteMsg, setInviteMsg] = useState('');

  useEffect(() => { setLogoutOpen(false); setSheet(null); }, [view]);
  // Billing Only users cannot access Users.
  const blocked = view === 'users' && !!account && !isAdmin;
  useEffect(() => { if (blocked) setLocation('/portal/dashboard'); }, [blocked, setLocation]);
  const current: PortalView = blocked ? 'dashboard' : view;

  const c = sub.data;
  const company = c ?? account?.company;
  const pkg = c ? pkgs.data?.find((p) => String(p.id) === c.packageId) : undefined;
  const months = c ? MONTHS[c.billingCycle] : 1;
  const rate = c && pkg ? pkg.prices[c.billingCycle] ?? undefined : undefined;
  const amountValue = c && rate !== undefined ? rate * c.employeeCount * months : undefined;
  const formula = c && rate !== undefined ? `${fmtINR(rate)} × ${plural(c.employeeCount, 'employee')} × ${plural(months, 'month')}` : '';
  const pkgLoading = !!c && !pkgs.isError && !pkgs.data;
  const roleLabel = (r: PortalUserRole) => (r === 'company_admin' ? 'Company Admin' : 'Billing Only');

  const gate: ReactNode = account ? null : me.isError
    ? <StatusCard text="We could not load your account." retry={() => me.refetch()} testId="me" />
    : <StatusCard text="Loading your account…" testId="me-loading" />;
  const subGate: ReactNode = sub.isError
    ? <StatusCard text="Subscription could not be loaded." retry={() => sub.refetch()} testId="subscription" />
    : !c ? <StatusCard text="Loading subscription…" testId="subscription-loading" /> : null;
  const modulesGate: ReactNode = pkgs.isError
    ? <p className="note" data-testid="text-modules-error">Modules could not be loaded. <RetryBtn onClick={() => pkgs.refetch()} id="packages" /></p>
    : pkgLoading ? <p className="note portal-loading">Loading modules…</p>
    : !pkg || pkg.features.length === 0 ? <p className="note" data-testid="text-modules-empty">No module details available.</p> : null;
  const totalAmount: ReactNode = pkgs.isError ? <RetryBtn onClick={() => pkgs.refetch()} id="total" />
    : pkgLoading ? <span className="portal-loading">…</span>
    : amountValue === undefined ? 'Not available' : <span data-testid="text-total-payable">{fmtINR(amountValue)}</span>;

  const unpaid = inv.data ? inv.data.filter((i) => i.status !== 'Paid').length : undefined;
  const firstInvoice = inv.data?.reduce<Invoice | undefined>((min, i) => (!min || new Date(i.issuedAt) < new Date(min.issuedAt) ? i : min), undefined);
  const invErr = <>Could not be loaded <RetryBtn onClick={() => inv.refetch()} id="invoices" /></>;

  const hrmsStatus = company?.hrmsSetupStatus ?? 'Under Review';
  const tableGate = (q: { isError: boolean; data?: unknown[]; refetch: () => unknown }, cols: number, label: string, empty: string): ReactNode =>
    q.isError ? <tr><td colSpan={cols}>{label} could not be loaded. <RetryBtn onClick={() => q.refetch()} id={label.toLowerCase()} /></td></tr>
      : !q.data ? <tr><td colSpan={cols} className="portal-loading">Loading {label.toLowerCase()}…</td></tr>
      : q.data.length === 0 ? <tr><td colSpan={cols}>{empty}</td></tr> : null;

  const submitInvite = (e: FormEvent) => {
    e.preventDefault();
    setInviteMsg('');
    if (inv_name.trim().length < 2) { setInviteMsg('Enter a name.'); return; }
    invite.mutate({ data: { name: inv_name.trim(), email: inv_email.trim(), role: inv_role } }, {
      onSuccess: (u) => {
        setInviteMsg(`${u.email} was invited as ${roleLabel(u.role)}.`);
        setInvName(''); setInvEmail('');
        void qc.invalidateQueries({ queryKey: getGetPortalUsersQueryKey() });
      },
      onError: (err) => { if (statusOf(err) !== 401) setInviteMsg(errMessage(err, 'Invitation failed.')); },
    });
  };

  return {
    account,
    gate,
    shown: (logoutOpen ? 'logout' : current === 'invoices' && sheet ? 'invoice' : current) as PortalView | 'logout' | 'invoice',
    tab: (logoutOpen ? 'logout' : current) as PortalView | 'logout',
    isAdmin,
    crumbs: account ? `${account.user.name} · ${company?.name ?? account.company.name} · ${roleLabel(account.user.role)}` : '',
    companyName: company?.name ?? '',
    userName: account?.user.name ?? '',
    nameLabel: isAdmin ? 'Admin name' : 'Your name',
    subGate,
    packageName: c?.packageName ?? '',
    billingLabel: c ? `${c.billingCycle[0].toUpperCase()}${c.billingCycle.slice(1)} Billing` : '',
    subStatus: c?.status ?? '',
    modules: pkg?.features.map(f => f.name) ?? [],
    modulesGate,
    totalLine: `Per billing cycle, before GST and discounts${formula ? ` (${formula})` : ''}`,
    renewLine: formula ? `${formula}, before GST and discounts` : 'Per billing cycle, before GST and discounts',
    totalAmount,
    startDate: c ? formatDate(c.startDate) : '',
    endDate: c ? formatDate(c.endDate) : '',
    employees: c ? String(c.employeeCount) : '',
    paymentDate: (inv.isError ? invErr : !inv.data ? <span className="portal-loading">…</span>
      : firstInvoice ? formatDate(firstInvoice.issuedAt) : 'No payments yet') as ReactNode,
    outstandingCount: unpaid,
    outstandingOther: (inv.isError ? <div className="val">{invErr}</div>
      : unpaid === undefined ? <div className="val portal-loading">…</div>
      : <div className="val" data-testid="text-outstanding">{unpaid} unpaid</div>) as ReactNode,
    hrmsReady: hrmsStatus === 'Ready',
    hrmsStatus,
    hrmsLink: (company?.hrmsPortalUrl
      ? <p><a className="btn" href={company.hrmsPortalUrl} target="_blank" rel="noopener noreferrer" data-testid="link-hrms-portal">Open HRMS Portal</a></p>
      : <p>The HRMS portal link is not available yet.</p>) as ReactNode,
    fmtDate: formatDate,
    fmtINR,
    period: (iso: string) => `${formatDate(iso)} – ${formatDate(addMonths(iso, months))}`,
    invoices: inv.data ?? [],
    invoicesGate: tableGate(inv, 5, 'Invoices', 'No invoices yet.'),
    openInvoice: (i: Invoice) => { setLogoutOpen(false); setSheet(i); },
    closeInvoice: () => setSheet(null),
    sheet: sheet ? {
      invoiceNo: sheet.invoiceId, orderId: sheet.orderId, issued: formatDate(sheet.issuedAt), company: company?.name ?? '',
      status: sheet.status, total: fmtINR(sheet.total),
      breakdown: `Subtotal ${fmtINR(sheet.gross)} − Discount ${fmtINR(sheet.discount)} + GST ${fmtINR(sheet.gst)}`,
    } : null,
    renew: () => {
      setRenewMsg('');
      renew.mutate(undefined, {
        onSuccess: (r) => setLocation(`/checkout?orderId=${encodeURIComponent(r.orderId)}&renewal=true`),
        onError: (e) => { if (statusOf(e) !== 401) setRenewMsg(errMessage(e, 'Renewal could not be started.')); },
      });
    },
    renewPending: renew.isPending,
    renewLabel: renew.isPending ? 'Starting renewal…' : 'Renew subscription',
    renewMsg,
    users: (users.data ?? []) as PortalUser[],
    usersGate: tableGate(users, 4, 'Users', 'No users yet.'),
    roleLabel,
    inviteForm: (isAdmin ? (
      <section className="card" aria-label="Invite user">
        <h2 className="t">Invite user</h2>
        <form className="invite" onSubmit={submitInvite}>
          <label>Name<input value={inv_name} onChange={(e) => setInvName(e.target.value)} required data-testid="input-invite-name" /></label>
          <label>Email<input type="email" value={inv_email} onChange={(e) => setInvEmail(e.target.value)} required data-testid="input-invite-email" /></label>
          <label>Role<select value={inv_role} onChange={(e) => setInvRole(e.target.value as PortalUserRole)} data-testid="select-invite-role">
            <option value="billing_only">Billing Only</option><option value="company_admin">Company Admin</option>
          </select></label>
          <div className="row">
            <button className="btn" type="submit" disabled={invite.isPending} data-testid="button-invite">{invite.isPending ? 'Inviting…' : 'Send invitation'}</button>
            <span className="msg" role="status" data-testid="text-invite-msg">{inviteMsg}</span>
          </div>
        </form>
      </section>
    ) : null) as ReactNode,
    openLogout: (e: MouseEvent) => { e.preventDefault(); setSheet(null); setLogoutOpen(true); },
    closeLogout: () => setLogoutOpen(false),
    confirmLogout: () => logout(),
    logoutMsg: '',
  };
}
export type PortalV3Bindings = ReturnType<typeof usePortalV3Bindings>;

export function usePortalLoginV3() {
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState(() => new URLSearchParams(window.location.search).get('email') ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const login = useLoginPortal({ request: {} });
  const clear = useClearPortalCache();
  return {
    email, password, error, pending: login.isPending,
    signInLabel: login.isPending ? 'Signing in… ' : 'Sign in ',
    onEmail: (e: { target: { value: string } }) => setEmail(e.target.value),
    onPassword: (e: { target: { value: string } }) => setPassword(e.target.value),
    submit: (e: FormEvent) => {
      e.preventDefault();
      setError(null);
      login.mutate({ data: { email, password } }, {
        onSuccess: (res) => { clear(); saveSession(res.token, res.user, res.company); setLocation('/portal/dashboard'); },
        onError: (err) => setError(statusOf(err) === 401 ? 'Incorrect email or password.' : errMessage(err, 'Sign in failed. Please try again.')),
      });
    },
  };
}
