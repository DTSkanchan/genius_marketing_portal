import { createContext, useContext } from 'react';
import type { AdminAccount } from '@workspace/api-client-react';
import PortalDashboardV3 from '@/pages/v3/PortalDashboardV3';
import { usePortalV3Bindings, type PortalView } from '@/lib/v3/portal-bindings';

const PortalCtx = createContext<AdminAccount | null>(null);
export const usePortal = () => {
  const c = useContext(PortalCtx);
  if (!c) throw new Error('usePortal outside PortalLayout');
  return c;
};

/** Guarded standalone portal (no site header/footer): renders CustomerPortalDashboard.html's view. */
export default function PortalLayout({ view }: { view: PortalView }) {
  const b = usePortalV3Bindings(view);
  const ctx = b.account ?? null;
  return (
    <PortalCtx.Provider value={ctx}>
      <PortalDashboardV3 b={b} />
    </PortalCtx.Provider>
  );
}
