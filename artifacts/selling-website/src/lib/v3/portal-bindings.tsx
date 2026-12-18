/**
 * Data/permission bindings for the generated portal views (src/pages/v3/PortalLoginV3.tsx,
 * PortalDashboardV3.tsx). The generator (scripts/portal-generator.mjs) only references `b.*` / `f.*`.
 */
import { useEffect, useState, type FormEvent, type ReactNode, type MouseEvent } from 'react';
import { useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import {
  useGetPortalMe, getGetPortalMeQueryKey, useGetPortalSubscription, getGetPortalSubscriptionQueryKey,
  useGetPortalInvoices, getGetPortalInvoicesQueryKey, useGetGatewayHrmsStatus,
  useGetPortalUsers, getGetPortalUsersQueryKey, useInvitePortalUser,
  useLoginPortal, type AdminInvoice, type AdminAccount, type PortalUserRole,
} from '@workspace/api-client-react';
import {
  calendarDate, errMessage, formatDate, formatDateTime, loginMessage, retryAfterSeconds, saveSession, statusOf, useClearPortalCache, useLogout, useLogoutOn401,
} from '@/pages/portal/portalAuth';
import { usePortalRenewal } from '@/pages/portal/usePortalRenewal';
import PaymentReceipt from '@/pages/portal/PaymentReceipt';

export type PortalView = 'dashboard' | 'invoices' | 'subscription' | 'users';

export const fmtINR = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);

const StatusCard = ({ text, retry, testId }: { text: string; retry?: () => void; testId: string }) => (
  <section className={retry ? 'card' : 'card portal-loading'} aria-busy={!retry} data-testid={testId}>
    <p className="note">{text}</p>
    {retry && <div className="row"><button className="btn" type="button" onClick={retry} data-testid={`button-retry-${testId}`}>Retry</button></div>}
  </section>
);
const RetryBtn = ({ onClick, id }: { onClick: () => void; id: string }) => (
  <button className="btn ghost" type="button" onClick={onClick} data-testid={`button-retry-${id}`} style={{ padding: '4px 12px', fontSize: 12 }}>Retry</button>
);

export function usePortalV3Bindings(view: PortalView) {
  const qc = useQueryClient();
  const logout = useLogout();
  const me = useGetPortalMe({ query: { queryKey: getGetPortalMeQueryKey(), retry: false, refetchInterval: 60_000, staleTime: 0 } });
  const account: AdminAccount | undefined = me.data;
  const isAdmin = account?.user.role === 'company_admin';
  const sub = useGetPortalSubscription({ query: { enabled: !!account && view === 'subscription', queryKey: getGetPortalSubscriptionQueryKey(), retry: false, refetchInterval: 60_000 } });
  const inv = useGetPortalInvoices({ query: { enabled: !!account, queryKey: getGetPortalInvoicesQueryKey(), retry: false, refetchInterval: 60_000 } });
  const hrms = useGetGatewayHrmsStatus({ query: { enabled: !!account, queryKey: ['/api/portal/hrms-status'], retry: false, refetchInterval: 60_000 } });
  const users = useGetPortalUsers({ query: { enabled: !!account && isAdmin && view === 'users', queryKey: getGetPortalUsersQueryKey(), retry: false, refetchInterval: 60_000 } });
  const invite = useInvitePortalUser();
  const renew = usePortalRenewal(account, async () => {
    await Promise.all([qc.invalidateQueries({ queryKey: getGetPortalMeQueryKey() }), qc.invalidateQueries({ queryKey: getGetPortalSubscriptionQueryKey() }), qc.invalidateQueries({ queryKey: getGetPortalInvoicesQueryKey() })]);
  });
  useLogoutOn401(me.error, sub.error, inv.error, users.error, hrms.error, invite.error);

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [sheet, setSheet] = useState<AdminInvoice | null>(null);
  const [logoutMsg, setLogoutMsg] = useState('');
  const [logoutPending, setLogoutPending] = useState(false);
  const [inv_name, setInvName] = useState('');
  const [inv_email, setInvEmail] = useState('');
  const [inv_role, setInvRole] = useState<PortalUserRole>('billing_only');
  const [inviteMsg, setInviteMsg] = useState('');

  useEffect(() => { setLogoutOpen(false); setSheet(null); }, [view]);
  // Billing Only users cannot access Users.
  const blocked = view === 'users' && !!account && !isAdmin;
  const current = view;

  const c = sub.data;
  const company = account?.company;
  const summary = view === 'subscription' ? c : company;
  const roleLabel = (r: PortalUserRole) => (r === 'company_admin' ? 'Company Admin' : 'Billing Only');

  const gate: ReactNode = blocked ? <StatusCard text="You do not have permission to view Users. Please contact your Company Admin." retry={() => me.refetch()} testId="permission" /> : account ? null : me.isError
    ? <StatusCard text={errMessage(me.error, "We could not load your account.")} retry={() => me.refetch()} testId="me" />
    : <StatusCard text="Loading your account…" testId="me-loading" />;
  const subGate: ReactNode = view !== 'subscription' ? null : sub.isError
    ? <StatusCard text={errMessage(sub.error, "Subscription could not be loaded.")} retry={() => sub.refetch()} testId="subscription" />
    : !c ? <StatusCard text="Loading subscription…" testId="subscription-loading" /> : null;
  const modulesGate: ReactNode = !company?.modulesTaken.length ? <p className="note" data-testid="text-modules-empty">No module details available.</p> : null;
  const totalAmount: ReactNode = company?.totalPayable == null ? 'Not available'
    : <span data-testid="text-total-payable">{fmtINR(company.totalPayable)}</span>;

  const unpaid = inv.data ? inv.data.filter((i) => i.status !== 'Paid').length : undefined;

  const hrmsStatus = hrms.data?.hrmsSetupStatus ?? company?.hrmsSetupStatus ?? 'Under Review';
  const hrmsUrl = hrms.data?.hrmsPortalUrl;
  const safeHrmsUrl = hrmsStatus === 'Ready' && typeof hrmsUrl === 'string' && /^https:\/\//i.test(hrmsUrl) ? hrmsUrl : null;
  const tableGate = (q: { isError: boolean; data?: unknown[]; refetch: () => unknown }, cols: number, label: string, empty: string): ReactNode =>
    q.isError ? <tr><td colSpan={cols}>Could not load {label.toLowerCase()}. Please check your access or retry. <RetryBtn onClick={() => q.refetch()} id={label.toLowerCase()} /></td></tr>
      : !q.data ? <tr><td colSpan={cols} className="portal-loading">Loading {label.toLowerCase()}…</td></tr>
      : q.data.length === 0 ? <tr><td colSpan={cols}>{empty}</td></tr> : null;

  const submitInvite = (e: FormEvent) => {
    e.preventDefault();
    setInviteMsg('');
    if (!inv_name.trim()) { setInviteMsg('Enter a name.'); return; }
    invite.mutate({ data: { name: inv_name.trim(), email: inv_email.trim(), role: inv_role } }, {
      onSuccess: (u) => {
        setInviteMsg(`${u.email} was invited as ${roleLabel(u.role)}.`);
        setInvName(''); setInvEmail('');
        void qc.invalidateQueries({ queryKey: getGetPortalUsersQueryKey() });
      },
      onError: (err) => { if (statusOf(err) !== 401) setInviteMsg(statusOf(err) === 409 ? 'An account with this email already exists.' : errMessage(err, 'Invitation failed.')); },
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
    companyIndustry: company?.industry ?? 'Not available',
    companyLocation: company ? [company.location.city, company.location.state, company.location.country].filter(Boolean).join(', ') || 'Not available' : '',
    userName: account?.user.name ?? '',
    nameLabel: isAdmin ? 'Admin name' : 'Your name',
    subGate,
    packageName: summary?.package ?? 'No subscription',
    billingLabel: summary?.billingCycle
      ? `${summary.billingCycle === 'halfyearly' ? 'Half-yearly' : `${summary.billingCycle[0].toUpperCase()}${summary.billingCycle.slice(1)}`} Billing`
      : 'Not available',
    subStatus: summary?.status ?? 'No subscription',
    modules: company?.modulesTaken.map(f => f.name) ?? [],
    modulesGate,
    totalLine: 'Per billing cycle, after discount, before GST',
    renewLine: 'Current subscription amount before GST. Renewal totals are confirmed by the API.',
    totalAmount,
    startDate: formatDateTime(summary?.startDate ?? null),
    endDate: calendarDate(summary?.endDate ?? null),
    employees: company ? String(company.employeeCount) : '',
    paymentDate: company?.paymentDoneDate ? formatDateTime(company.paymentDoneDate) : 'No payments yet',
    outstandingCount: unpaid,
    outstandingOther: (inv.isError ? <div className="val">Could not be loaded <RetryBtn onClick={() => inv.refetch()} id="invoices" /></div>
      : unpaid === undefined ? <div className="val portal-loading">…</div>
      : <div className="val" data-testid="text-outstanding">{unpaid} unpaid</div>) as ReactNode,
    hrmsReady: hrmsStatus === 'Ready',
    hrmsStatus: hrms.isError ? 'HRMS status unavailable' : hrmsStatus,
    hrmsLink: (safeHrmsUrl && !hrms.isError
      ? <p><a className="btn" href={safeHrmsUrl} target="_blank" rel="noopener noreferrer" data-testid="link-hrms-portal">Open HRMS Portal</a></p>
      : <p>The HRMS portal link is not available yet.</p>) as ReactNode,
    fmtDate: formatDate,
    fmtINR,
    invoices: inv.data ?? [],
    invoicesGate: tableGate(inv, 8, 'Invoices', 'No invoices yet.'),
    openInvoice: (i: AdminInvoice) => { setLogoutOpen(false); setSheet(i); },
    closeInvoice: () => setSheet(null),
    sheet: sheet ? {
      invoiceNo: sheet.invoiceNumber, orderId: sheet.orderId, issued: formatDate(sheet.issuedAt), company: company?.name ?? '',
      status: sheet.status, total: fmtINR(sheet.total),
      breakdown: `Subtotal ${fmtINR(sheet.gross)} − Discount ${fmtINR(sheet.discount)} + GST ${fmtINR(sheet.gst)}`,
    } : null,
    receipt: sheet ? <PaymentReceipt invoiceId={sheet.invoiceId} /> : null,
    renew: renew.start,
    renewPending: renew.busy,
    renewLabel: renew.label,
    renewMsg: <>{renew.message}{renew.checkStatus && <button className="btn ghost" onClick={renew.checkStatus}>Check status</button>}{renew.message && <> <a href="/contact">Contact support</a></>}</>,
    users: users.data ?? [],
    usersGate: tableGate(users, 4, 'Users', 'No users yet.'),
    roleLabel,
    inviteForm: (isAdmin ? (
      <section className="card" aria-label="Invite user">
        <h2 className="t">Invite user</h2>
        <p className="note">Invited users can sign in once the invitation e-mail feature is available.</p>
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
    confirmLogout: async () => {
      if (logoutPending) return;
      setLogoutPending(true); setLogoutMsg('Signing out…');
      try { await logout(); } catch (e) { setLogoutMsg(errMessage(e, 'Sign out failed. Please retry.')); }
      finally { setLogoutPending(false); }
    },
    logoutMsg,
  };
}
export type PortalV3Bindings = ReturnType<typeof usePortalV3Bindings>;

export function usePortalLoginV3() {
  useEffect(() => { document.title = 'Sign in | Genius Customer Portal'; }, []);
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState(() => new URLSearchParams(window.location.search).get('email') ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(() => new URLSearchParams(window.location.search).has('expired') ? 'Your session expired.' : null);
  const [retryAt, setRetryAt] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const login = useLoginPortal({ request: {} });
  const clear = useClearPortalCache();
  useEffect(() => {
    if (!retryAt) return;
    const update = () => setRemaining(Math.max(0, Math.ceil((retryAt - Date.now()) / 1000)));
    update(); const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [retryAt]);
  return {
    email, password, error, pending: login.isPending || remaining > 0,
    signInLabel: login.isPending ? 'Signing in… ' : remaining > 0 ? `Try again in ${remaining}s ` : 'Sign in ',
    onEmail: (e: { target: { value: string } }) => setEmail(e.target.value),
    onPassword: (e: { target: { value: string } }) => setPassword(e.target.value),
    submit: (e: FormEvent) => {
      e.preventDefault();
      if (login.isPending || retryAt > Date.now()) return;
      setError(null);
      login.mutate({ data: { email, password } }, {
        onSuccess: (res) => { clear(); saveSession(res); setPassword(''); setLocation('/portal/dashboard'); },
        onError: (err) => {
          if (statusOf(err) === 429) {
            const seconds = retryAfterSeconds(err); setRetryAt(Date.now() + seconds * 1000); setRemaining(seconds);
            setError(`Too many attempts. Try again after ${seconds} seconds.`);
          } else setError(loginMessage(err));
        },
      });
    },
  };
}
