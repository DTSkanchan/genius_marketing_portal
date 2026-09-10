import { AppLayout } from '@/components/layout/AppLayout';
import { useTheme } from '@/components/ThemeProvider';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

function LegalPage({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  const isPrism = theme === 'prism';
  const isKaleido = theme === 'kaleido';

  return (
    <AppLayout>
      <main
        className={cn(
          'min-h-[70vh] px-4 py-20 md:py-28',
          isPrism && 'bg-muted/40',
          isKaleido && 'bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/0.14),transparent_34%),radial-gradient(circle_at_bottom_right,hsl(var(--secondary)/0.14),transparent_36%)]',
          theme === 'human' && 'bg-[#f6f0e8]',
        )}
      >
        <article
          className={cn(
            'prose prose-slate mx-auto max-w-3xl text-foreground prose-headings:text-foreground prose-p:text-muted-foreground prose-li:text-muted-foreground',
            isPrism && 'border-l-4 border-primary bg-card px-6 py-10 shadow-sm md:px-12',
            isKaleido && 'max-w-4xl rounded-[3rem] border border-white/70 bg-white/70 px-7 py-12 shadow-2xl shadow-primary/10 backdrop-blur-xl md:px-16',
            theme === 'human' && 'max-w-2xl rounded-[2.5rem] border-0 bg-[#fffaf4] px-7 py-12 shadow-[0_24px_70px_rgba(91,64,47,0.09)] md:px-14 prose-headings:font-display prose-headings:font-normal',
          )}
        >
          {children}
        </article>
      </main>
    </AppLayout>
  );
}

export function Privacy() {
  return (
    <LegalPage>
        <h1 className="font-display">Privacy Policy</h1>
        <p>Last updated: July 2026</p>
        <p>At GeniusPayHR, we take your privacy seriously. This Privacy Policy describes our policies and procedures on the collection, use and disclosure of your information when you use the Service.</p>
        
        <h3>Information We Collect</h3>
        <p>We collect personal data you provide to us, including but not limited to:</p>
        <ul>
          <li>Name and Contact Data</li>
          <li>Credentials</li>
          <li>Payment Data</li>
          <li>HR and Employee Data (when acting as a processor)</li>
        </ul>

        <h3>How We Use Your Information</h3>
        <p>We use the information we collect to operate, maintain, and improve our platform, to communicate with you, and to comply with legal obligations.</p>

        <h3>Data Security</h3>
        <p>We implement commercially reasonable security measures to protect your data, including ISO 27001 certified practices, encryption at rest and in transit.</p>
    </LegalPage>
  );
}

export function Terms() {
  return (
    <LegalPage>
        <h1 className="font-display">Terms of Service</h1>
        <p>Last updated: July 2026</p>
        <p>Please read these terms and conditions carefully before using Our Service.</p>
        
        <h3>1. Acceptance of Terms</h3>
        <p>By accessing or using GeniusPayHR, you agree to be bound by these Terms. If you disagree with any part of the terms, you may not access the Service.</p>
        
        <h3>2. Service Provision</h3>
        <p>We provide a cloud-based HRMS and Payroll software. We reserve the right to withdraw or amend our service, and any service or material we provide, in our sole discretion without notice.</p>
        
        <h3>3. User Responsibilities</h3>
        <p>You are responsible for making all arrangements necessary for you to have access to the platform and ensuring that all persons who access the platform through your internet connection are aware of these Terms of Use and comply with them.</p>

        <h3>4. Limitation of Liability</h3>
        <p>In no event will Genius HRTech Limited, nor its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential or punitive damages.</p>
    </LegalPage>
  );
}
