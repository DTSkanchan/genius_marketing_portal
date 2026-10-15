import { useState } from 'react';
import { useLocation } from 'wouter';
import { useLoginPortal } from '@workspace/api-client-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { AppLayout } from '@/components/layout/AppLayout';
import { saveSession, statusOf, errMessage, useClearPortalCache } from './portalAuth';

// Public prototype account only; never put real customer credentials here.
const DEMO_EMAIL = 'portal.demo.1791925716@example.com';
const DEMO_PASSWORD = 'PortalDemo@123';

export default function Login() {
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState(new URLSearchParams(window.location.search).get('email') ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const login = useLoginPortal({ request: {} });
  const clear = useClearPortalCache();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    login.mutate({ data: { email, password } }, {
      onSuccess: (res) => {
        clear();
        saveSession(res.token, res.user, res.company);
        setLocation('/portal/dashboard');
      },
      onError: (err) => setError(statusOf(err) === 401 ? 'Incorrect email or password.' : errMessage(err, 'Sign in failed. Please try again.')),
    });
  };

  return (
    <AppLayout>
      <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4 pb-16 pt-32">
        <form onSubmit={submit} className="w-full max-w-md space-y-6 rounded-3xl border border-border bg-card p-8 shadow-xl md:p-10">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-foreground">Customer Portal</h1>
            <p className="mt-2 text-sm text-muted-foreground">Sign in with the credentials you set at checkout, or the ones you were invited with.</p>
            <p className="mt-2 text-xs text-muted-foreground">Prototype only: use test credentials. Sessions and accounts you create reset when the mock API restarts; the demo account below is recreated automatically.</p>
          </div>
          <section aria-labelledby="demo-login-heading" className="space-y-3 rounded-2xl border border-border bg-muted/50 p-4" data-testid="panel-demo-credentials">
            <h2 id="demo-login-heading" className="text-sm font-bold text-foreground">Try the demo account</h2>
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="break-all font-mono text-foreground">{DEMO_EMAIL}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Password</dt>
                <dd className="break-all font-mono text-foreground">{DEMO_PASSWORD}</dd>
              </div>
            </dl>
            <Button
              type="button"
              variant="outline"
              className="w-full rounded-xl"
              disabled={login.isPending}
              data-testid="button-use-demo-credentials"
              onClick={() => {
                setEmail(DEMO_EMAIL);
                setPassword(DEMO_PASSWORD);
                setError(null);
              }}
            >
              Use demo credentials
            </Button>
            <p className="text-xs text-muted-foreground">Shared demo access only. These credentials work after every mock API restart. If your session resets, sign in again.</p>
          </section>
          <div className="space-y-2">
            <Label htmlFor="portal-email">Email</Label>
            <Input id="portal-email" type="email" autoComplete="username" required className="h-12 rounded-xl bg-muted" value={email} onChange={(e) => setEmail(e.target.value)} data-testid="input-email" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="portal-password">Password</Label>
            <Input id="portal-password" type="password" autoComplete="current-password" required className="h-12 rounded-xl bg-muted" value={password} onChange={(e) => setPassword(e.target.value)} data-testid="input-password" />
          </div>
          {error && <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm font-semibold text-red-800 dark:bg-red-500/15 dark:text-red-300" data-testid="text-login-error">{error}</p>}
          <Button type="submit" className="h-12 w-full rounded-xl font-bold" disabled={login.isPending} data-testid="button-login">
            {login.isPending ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>
      </div>
    </AppLayout>
  );
}
