import type { ReactNode } from 'react';
import HeaderV3 from '@/components/v3/HeaderV3';
import FooterV3 from '@/components/v3/FooterV3';
import { useTracking } from '@/lib/tracking';
import { Chatbot } from './Chatbot';

/** Only the chrome is scoped: Bootstrap must never reset legacy page bodies. */
export function AppLayout({ children }: { children: ReactNode }) {
  useTracking();
  return (
    <div className="min-h-[100dvh] flex flex-col">
      <div className="v3 v3-site-chrome"><HeaderV3 /></div>
      <main className="legacy-v3 flex-1 flex flex-col">{children}</main>
      <div className="v3 v3-site-chrome"><FooterV3 /></div>
      <Chatbot />
    </div>
  );
}
