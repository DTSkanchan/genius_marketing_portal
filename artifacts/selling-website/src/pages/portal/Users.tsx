import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useGetPortalUsers, getGetPortalUsersQueryKey, useInvitePortalUser, type PortalUserRole } from '@workspace/api-client-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePortal } from './PortalLayout';
import { authRequest, errMessage, statusOf, useLogoutOn401 } from './portalAuth';

// Prototype only: mirrors the fixed password the mock API assigns to invited users.
const PROTOTYPE_INVITE_PASSWORD = 'Welcome@123';

export default function Users() {
  const { user } = usePortal();
  if (user.role !== 'company_admin') {
    return <div className="max-w-md rounded-2xl border border-border bg-card p-8" data-testid="text-users-unavailable">
      <h1 className="mb-2 font-display text-2xl font-extrabold">Not available</h1>
      <p className="text-muted-foreground">User management is only available to Company Admins.</p>
    </div>;
  }
  return <UsersAdmin />;
}

function UsersAdmin() {
  const { token } = usePortal();
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<PortalUserRole>('billing_only');
  const [err, setErr] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const q = useGetPortalUsers({ query: { enabled: !!token, queryKey: getGetPortalUsersQueryKey(), retry: false }, request: authRequest(token) });
  const invite = useInvitePortalUser({ request: authRequest(token) });
  useLogoutOn401(q.error, invite.error);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null); setNotice(null);
    if (name.trim().length < 2) { setErr('Enter a name.'); return; }
    invite.mutate({ data: { name: name.trim(), email: email.trim(), role } }, {
      onSuccess: (u) => {
        setNotice(`${u.email} was invited. Prototype notice: no email is sent. They can sign in with the temporary password ${PROTOTYPE_INVITE_PASSWORD}. This is shown once.`);
        setName(''); setEmail('');
        qc.invalidateQueries({ queryKey: getGetPortalUsersQueryKey() });
      },
      onError: (e2) => { if (statusOf(e2) !== 401) setErr(errMessage(e2, 'Invitation failed.')); },
    });
  };

  return (
    <div className="max-w-4xl">
      <h1 className="mb-8 font-display text-4xl font-extrabold">Users</h1>
      <form onSubmit={submit} className="mb-8 space-y-4 rounded-2xl border border-border bg-card p-6">
        <h2 className="font-display text-xl font-bold">Invite user</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="inv-name">Name</Label><Input id="inv-name" className="h-11 bg-muted" value={name} onChange={(e) => setName(e.target.value)} data-testid="input-invite-name" /></div>
          <div className="space-y-2"><Label htmlFor="inv-email">Email</Label><Input id="inv-email" type="email" required className="h-11 bg-muted" value={email} onChange={(e) => setEmail(e.target.value)} data-testid="input-invite-email" /></div>
        </div>
        <RadioGroup value={role} onValueChange={(v) => setRole(v as PortalUserRole)} className="flex flex-col gap-3 sm:flex-row">
          <label className="flex items-center gap-2 text-sm font-semibold"><RadioGroupItem value="company_admin" data-testid="radio-role-admin" /> Company Admin</label>
          <label className="flex items-center gap-2 text-sm font-semibold"><RadioGroupItem value="billing_only" data-testid="radio-role-billing" /> Billing Only</label>
        </RadioGroup>
        {err && <p role="alert" className="text-sm font-semibold text-red-700" data-testid="text-invite-error">{err}</p>}
        <Button type="submit" disabled={invite.isPending} data-testid="button-invite">{invite.isPending ? 'Inviting...' : 'Send invitation'}</Button>
        {notice && (
          <div className="flex items-start justify-between gap-4 rounded-xl bg-amber-100 p-4 text-sm text-amber-900 dark:bg-amber-500/15 dark:text-amber-200" data-testid="text-invite-notice">
            <span>{notice}</span>
            <button type="button" className="font-bold underline" onClick={() => setNotice(null)} data-testid="button-dismiss-notice">Dismiss</button>
          </div>
        )}
      </form>
      {q.isError ? (
        <div className="rounded-2xl border border-border bg-card p-8"><p className="mb-4 font-semibold">Users could not be loaded.</p><Button onClick={() => q.refetch()} data-testid="button-retry-users">Retry</Button></div>
      ) : !q.data ? <Skeleton className="h-40 w-full" /> : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {q.data.map((u) => (
                <TableRow key={u.userId} data-testid={`row-user-${u.userId}`}>
                  <TableCell className="font-semibold">{u.name}</TableCell><TableCell>{u.email}</TableCell>
                  <TableCell>{u.role === 'company_admin' ? 'Company Admin' : 'Billing Only'}</TableCell><TableCell>{u.status}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
