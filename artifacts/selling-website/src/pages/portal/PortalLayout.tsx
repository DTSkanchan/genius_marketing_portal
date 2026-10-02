import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { useGetPortalMe, getGetPortalMeQueryKey, type Company, type PortalUser } from '@workspace/api-client-react';
import { LayoutDashboard, FileText, RefreshCw, Users, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { authRequest, getToken, useLogout, useLogoutOn401 } from './portalAuth';

interface Ctx { user: PortalUser; company: Company; token: string }
const PortalCtx = createContext<Ctx | null>(null);
export const usePortal = () => {
  const c = useContext(PortalCtx);
  if (!c) throw new Error('usePortal outside PortalLayout');
  return c;
};

const NAV = [
  { href: '/portal/dashboard', label: 'Dashboard', icon: LayoutDashboard, admin: false },
  { href: '/portal/invoices', label: 'Invoices', icon: FileText, admin: false },
  { href: '/portal/subscription', label: 'Subscription & Renewal', icon: RefreshCw, admin: false },
  { href: '/portal/users', label: 'Users', icon: Users, admin: true },
];

export default function PortalLayout({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const token = getToken();
  const logout = useLogout();
  const { data, error, isError, refetch } = useGetPortalMe({
    query: { enabled: !!token, queryKey: getGetPortalMeQueryKey(), retry: false },
    request: authRequest(token),
  });
  useLogoutOn401(error);
  useEffect(() => {
    if (!token) setLocation('/portal/login');
  }, [token, setLocation]);

  if (!token) return null;

  return (
    <div className="min-h-[100dvh] bg-background text-foreground md:flex">
      <aside className="shrink-0 border-b border-border bg-card md:min-h-[100dvh] md:w-64 md:border-b-0 md:border-r">
        <div className="p-6">
          <div className="font-display text-xl font-extrabold">GeniusPayHR</div>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Customer Portal</div>
        </div>
        <nav className="grid grid-cols-2 gap-1 px-3 pb-3 md:flex md:flex-col md:pb-0">
          {NAV.filter((n) => !n.admin || data?.user.role === 'company_admin').map((n) => (
            <Link key={n.href} href={n.href} data-testid={`link-nav-${n.label.split(' ')[0].toLowerCase()}`}
              className={cn('flex min-w-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors',
                location === n.href ? 'bg-slate-900 text-white dark:bg-white dark:text-foreground' : 'text-muted-foreground hover:bg-muted')}>
              <n.icon className="h-4 w-4 shrink-0" /> {n.label}
            </Link>
          ))}
          <button onClick={logout} data-testid="button-logout"
            className="flex min-w-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-muted-foreground hover:bg-muted md:mt-6">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-6 md:p-12">
        {data ? (
          <PortalCtx.Provider value={{ user: data.user, company: data.company, token }}>
            <div className="mb-8 text-sm text-muted-foreground" data-testid="text-portal-user">
              {data.user.name} · {data.company.name} · {data.user.role === 'company_admin' ? 'Company Admin' : 'Billing Only'}
            </div>
            {location === '/portal/users' && data.user.role !== 'company_admin' ? (
              <div className="max-w-md rounded-2xl border border-border bg-card p-8" data-testid="text-users-unavailable">
                <h1 className="mb-2 font-display text-2xl font-extrabold">Not available</h1>
                <p className="text-muted-foreground">User management is only available to Company Admins.</p>
              </div>
            ) : children}
          </PortalCtx.Provider>
        ) : isError ? (
          <div className="max-w-md rounded-2xl border border-border bg-card p-8">
            <p className="mb-4 font-semibold">We could not load your account.</p>
            <Button onClick={() => refetch()} data-testid="button-retry-me">Retry</Button>
          </div>
        ) : (
          <div className="space-y-4"><Skeleton className="h-8 w-64" /><Skeleton className="h-48 w-full max-w-3xl" /></div>
        )}
      </main>
    </div>
  );
}
