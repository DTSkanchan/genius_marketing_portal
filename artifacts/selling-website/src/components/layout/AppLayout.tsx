import type { CSSProperties, ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Menu, X, CheckCircle, Mail, Linkedin, Facebook, Instagram, Youtube, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { useTracking } from '@/lib/tracking';
import { Chatbot } from './Chatbot';

const BASE = import.meta.env.BASE_URL;
const FULL_LOGO = `${BASE}assets/geniuspayhr-logo-full.png`;
const PARENT_LOGO = `${BASE}assets/genius-parent-logo.png`;

function GeniusParentLogo({ className = '' }: { className?: string }) {
  return (
    <div className={`shrink-0 items-center justify-center bg-white ${className}`}>
      <img
        src={PARENT_LOGO}
        alt="Genius parent company"
        width={90}
        height={90}
        className="h-full w-full object-contain"
        style={{ borderRadius: 0 }}
        data-testid="logo-genius-parent"
      />
    </div>
  );
}

function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [location] = useLocation();

  const links = [
    { href: '/modules', label: 'Modules' },
    { href: '/pricing', label: 'Pricing' },
    { href: '/modules#performance', label: 'Performance' },
    { href: '/compare', label: 'Compare' },
    { href: '/contact', label: 'Contact' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full transition-all duration-300 border-b border-border bg-background/95 shadow-sm backdrop-blur-lg">
      <div className="container mx-auto flex items-center justify-between px-4 md:px-6 h-20">
        <div className="flex items-center gap-4 min-w-0">
          <Link href="/" aria-label="GeniusPayHR home" className="flex shrink-0 items-center bg-white">
            <img
              src={FULL_LOGO}
              alt="GeniusPayHR — Streamline • Simplify • Succeed"
              width={251}
              height={71}
              className="h-auto w-44 sm:w-52 object-contain"
              style={{ borderRadius: 0 }}
              data-testid="logo-geniuspayhr"
            />
          </Link>
          <div className="hidden 2xl:flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-primary/10 text-primary rounded-xl">
            <CheckCircle className="w-3.5 h-3.5" />
            Trusted by 500+ HR Leaders
          </div>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden xl:flex items-center gap-4">
          {links.map(link => (
            <Link key={link.label} href={link.href} className={`text-sm font-medium transition-colors hover:text-primary ${location === link.href ? 'text-primary' : 'text-muted-foreground'}`}>
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden xl:flex items-center gap-4">
          <Link href="/portal/login" className="whitespace-nowrap text-sm font-medium text-muted-foreground transition-colors hover:text-primary" data-testid="link-customer-login-desktop">
            Customer Login
          </Link>
          <Button asChild variant="outline" className="text-primary hover:bg-primary/5 rounded-xl border-primary">
  <Link href="/demo">Book Demo</Link>
</Button>
          <Button asChild className="rounded-xl">
  <Link href="/pricing">Sign Up</Link>
</Button>
        </div>

        <GeniusParentLogo className="hidden xl:flex h-16 w-16" />

        {/* Mobile Toggle */}
        <div className="flex items-center gap-2 xl:hidden">
        <button
          type="button"
          aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isOpen}
          className="xl:hidden p-2 text-foreground"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
        <GeniusParentLogo className="flex h-14 w-14 sm:h-16 sm:w-16" />
        </div>
      </div>

      {/* Mobile Nav */}
      {isOpen && (
        <div className="xl:hidden absolute left-0 w-full bg-background border-b border-border shadow-lg py-4 px-4 flex flex-col gap-4 top-20">
          {links.map(link => (
            <Link key={link.label} href={link.href} onClick={() => setIsOpen(false)} className={`text-base font-medium p-2 rounded-md ${location === link.href ? 'bg-primary/5 text-primary' : 'text-foreground'}`}>
              {link.label}
            </Link>
          ))}
          <hr className="my-2 border-border" />
          <Link href="/portal/login" onClick={() => setIsOpen(false)} className="p-2 text-base font-medium text-muted-foreground hover:text-primary" data-testid="link-customer-login-mobile">
            Customer Login
          </Link>
          <Button asChild variant="outline" className="w-full justify-center text-primary rounded-xl">
            <Link href="/demo" onClick={() => setIsOpen(false)}>Book Demo</Link>
          </Button>
          <Button asChild className="w-full justify-center rounded-xl">
            <Link href="/pricing" onClick={() => setIsOpen(false)}>Sign Up</Link>
          </Button>
        </div>
      )}
    </header>
  );
}

/* Original brand colours (exempt from palette tokens). Official URLs not yet supplied: href null = pending. */
const SOCIAL_BASE = 'w-10 h-10 rounded-full flex items-center justify-center hover:scale-110 transition-transform';
const SOCIALS: { id: string; name: string; href: string | null; className: string; style?: CSSProperties; icon: ReactNode }[] = [
  { id: 'linkedin', name: 'LinkedIn', href: null, className: `${SOCIAL_BASE} bg-white text-[#0A66C2]`, icon: <Linkedin className="w-5 h-5" fill="currentColor" strokeWidth={0} /> },
  { id: 'facebook', name: 'Facebook', href: null, className: `${SOCIAL_BASE} bg-white text-[#1877F2]`, icon: <Facebook className="w-5 h-5" fill="currentColor" strokeWidth={0} /> },
  { id: 'instagram', name: 'Instagram', href: null, className: `${SOCIAL_BASE} text-white`, style: { background: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)' }, icon: <Instagram className="w-5 h-5" /> },
  { id: 'x', name: 'X', href: null, className: `${SOCIAL_BASE} bg-white text-[#000000]`, icon: <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg> },
  { id: 'youtube', name: 'YouTube', href: null, className: `${SOCIAL_BASE} bg-white text-[#FF0000]`, icon: <Youtube className="w-5 h-5" /> },
];

function Footer() {
  return (
    <footer className="pt-20 pb-8 text-slate-300 bg-[var(--color-navy)]">
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 mb-16">
          <div className="lg:col-span-2">
            <div className="mb-4">
              <img src={FULL_LOGO} width={251} height={71} alt="GeniusPayHR" className="h-14 w-auto rounded-md bg-white p-1" />
            </div>
            <p className="text-slate-400 text-sm mb-6 max-w-sm">
              Streamline • Simplify • Succeed. The definitive HRMS & Payroll solution for modern Indian enterprises.
            </p>
            <form className="flex gap-2 max-w-sm" onSubmit={(e) => e.preventDefault()}>
              <div className="relative flex-1">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input type="email" placeholder="Enter your email" className="pl-9 bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-400 focus-visible:ring-primary rounded-full h-10" />
              </div>
              <Button size="icon" type="submit" className="rounded-full h-10 w-10 shrink-0">
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </div>
          
          <div>
            <h4 className="font-display font-semibold text-white mb-6">Product</h4>
            <ul className="space-y-4 text-sm">
              <li><Link href="/modules" className="hover:text-primary transition-colors">Core HR</Link></li>
              <li><Link href="/modules" className="hover:text-primary transition-colors">Payroll Processing</Link></li>
              <li><a href={`${BASE}#module-attendance`} className="hover:text-primary transition-colors" data-testid="link-footer-attendance">Time & Attendance</a></li>
              <li><a href={`${BASE}#module-leave`} className="hover:text-primary transition-colors" data-testid="link-footer-leave">Leave</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-display font-semibold text-white mb-6">Solutions/Company</h4>
            <ul className="space-y-4 text-sm">
              <li><Link href="/modules/hr" className="hover:text-primary transition-colors">For HR Leaders</Link></li>
              <li><Link href="/modules/cfo" className="hover:text-primary transition-colors">For CFOs</Link></li>
              <li><Link href="/contact" className="hover:text-primary transition-colors">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-primary transition-colors">Contact Sales</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-display font-semibold text-white mb-6">Resources & Legal</h4>
            <ul className="space-y-4 text-sm">
              <li><Link href="/resources" className="hover:text-primary transition-colors">Case Studies</Link></li>
              <li><Link href="/resources" className="hover:text-primary transition-colors">HR Guides</Link></li>
              <li><Link href="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-primary transition-colors">Terms of Service</Link></li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row items-center justify-between gap-6 text-sm">
          <p>© {new Date().getFullYear()} Genius HRTech Limited. All rights reserved.</p>
          <ul className="flex gap-4" aria-label="Social media">
            {SOCIALS.map((social) => (
              <li key={social.name}>
                {social.href ? (
                  <a href={social.href} target="_blank" rel="noopener noreferrer" aria-label={`GeniusPayHR on ${social.name}`} className={social.className} style={social.style} data-testid={`link-social-${social.id}`}>
                    {social.icon}
                  </a>
                ) : (
                  /* PENDING: official profile URL not yet supplied by Genius. */
                  <span role="img" aria-label={`GeniusPayHR on ${social.name} (link pending)`} title={`${social.name}: link pending`} data-pending="social-url" className={social.className} style={social.style} data-testid={`link-social-${social.id}`}>
                    {social.icon}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

export function AppLayout({ children }: { children: ReactNode }) {
  useTracking(); // Initialize tracking for page views and conversion entry
  
  return (
    <div className="min-h-[100dvh] flex flex-col">
      <Navbar />
      <main className="flex-1 flex flex-col">
        {children}
      </main>
      <Footer />
      <Chatbot />
    </div>
  );
}

