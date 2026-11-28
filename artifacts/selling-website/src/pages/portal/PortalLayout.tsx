import { createContext, useContext, useEffect } from 'react';
import { useLocation } from 'wouter';
import type { Company, PortalUser } from '@workspace/api-client-react';
import PortalDashboardV3 from '@/pages/v3/PortalDashboardV3';
import { usePortalV3Bindings, type PortalView } from '@/lib/v3/portal-bindings';
import { getToken } from './portalAuth';

interface Ctx { user: PortalUser; company: Company; token: string }
const PortalCtx = createContext<Ctx | null>(null);
export const usePortal = () => {
  const c = useContext(PortalCtx);
  if (!c) throw new Error('usePortal outside PortalLayout');
  return c;
};

/** Guarded standalone portal (no site header/footer): renders CustomerPortalDashboard.html's view. */
export default function PortalLayout({ view }: { view: PortalView }) {
  const [, setLocation] = useLocation();
  const token = getToken();
  const b = usePortalV3Bindings(view, token);
  useEffect(() => {
    if (!token) setLocation('/portal/login');
  }, [token, setLocation]);
  if (!token) return null;
  const ctx = b.account ? { user: b.account.user, company: b.account.company, token } : null;
  return (
    <PortalCtx.Provider value={ctx}>
      <PortalDashboardV3 b={b} />
    </PortalCtx.Provider>
  );
}
