import type { CSSProperties, ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Menu, X, Mail, Linkedin, Facebook, Instagram, Youtube, Send, Phone, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { useTracking } from '@/lib/tracking';
import { Chatbot } from './Chatbot';

const BASE = import.meta.env.BASE_URL;
const FULL_LOGO = `${BASE}assets/geniuspayhr-v3-full-logo.png`;
const BRAND_MARK = `${BASE}assets/genius-v3-brand-mark.png`;

function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [location] = useLocation();

  const links = [
    { href: '/modules', label: 'Modules' },
    { href: '/pricing', label: 'Pricing' },
    { href: '/modules#performance', label: 'Performance' },
    { href: '/#testimonials', label: 'Testimonials' },
    { href: '/compare', label: 'Compare' },
    { href: '/contact', label: 'Contact' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-900/5 bg-transparent">
      <div className="mx-auto flex h-[82px] max-w-[1280px] items-center justify-between px-5 md:px-8">
        <Link href="/" aria-label="GeniusPayHR home" className="flex shrink-0 items-center" data-testid="logo-geniuspayhr">
          <img src={BRAND_MARK} alt="GeniusPayHR" width={60} height={60} className="h-11 w-11 object-contain sm:h-12 sm:w-12" data-testid="logo-genius-parent" />
        </Link>
        <nav className="hidden items-center gap-5 lg:flex" aria-label="Main navigation">
          {links.map(link => (
            <Link key={link.label} href={link.href} className={`whitespace-nowrap text-[13px] font-medium transition-colors hover:text-[#2563eb] ${location === link.href ? 'text-[#2b2d8e]' : 'text-[#1f2937]'}`}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <Button asChild className="h-10 rounded-[10px] bg-[#8bc34a] px-3.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(139,195,74,.28)] hover:bg-[#7cb342]">
            <Link href="/demo" className="inline-flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/25"><Phone className="h-3.5 w-3.5" /></span>Book Demo</Link>
          </Button>
          <Link href="/portal/login" className="inline-flex items-center gap-1.5 whitespace-nowrap px-1 text-[13px] font-medium text-[#1f2937] transition-colors hover:text-[#2563eb]" data-testid="link-customer-login-desktop">
            <LogIn className="h-4 w-4" />Customer Login
          </Link>
          <Button asChild className="h-10 rounded-[10px] bg-[#1c0f85] px-5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(37,99,235,.25)] hover:bg-[#25169a]">
            <Link href="/pricing">Sign Up</Link>
          </Button>
        </div>
        <button
          type="button"
          aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isOpen}
          className="rounded-lg p-2 text-[#111827] transition-colors hover:bg-white/60 lg:hidden"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>
      {isOpen && (
        <div className="absolute left-0 top-full flex w-full flex-col gap-1 border-b border-white/70 bg-white/85 px-5 py-4 shadow-lg backdrop-blur-xl lg:hidden">
          {links.map(link => (
            <Link key={link.label} href={link.href} onClick={() => setIsOpen(false)} className={`rounded-lg px-3 py-2.5 text-sm font-medium ${location === link.href ? 'bg-[#eef1fd] text-[#2b2d8e]' : 'text-[#1f2937]'}`}>
              {link.label}
            </Link>
          ))}
          <div className="my-2 h-px bg-slate-900/10" />
          <Button asChild className="h-11 justify-center rounded-[10px] bg-[#8bc34a] font-semibold text-white hover:bg-[#7cb342]">
            <Link href="/demo" onClick={() => setIsOpen(false)} className="inline-flex items-center gap-2"><Phone className="h-4 w-4" />Book Demo</Link>
          </Button>
          <Link href="/portal/login" onClick={() => setIsOpen(false)} className="flex h-11 items-center justify-center gap-2 rounded-[10px] text-sm font-medium text-[#1f2937]" data-testid="link-customer-login-mobile">
            <LogIn className="h-4 w-4" />Customer Login
          </Link>
          <Button asChild className="h-11 justify-center rounded-[10px] bg-[#1c0f85] font-semibold text-white hover:bg-[#25169a]">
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
    <footer className="bg-black pt-16 pb-8 text-white">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <div className="mb-14 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-12">
          <div>
            <div className="mb-5 inline-flex rounded-md bg-white p-1.5">
              <img src={FULL_LOGO} width={251} height={71} alt="GeniusPayHR" className="h-12 w-auto object-contain sm:h-14" data-testid="logo-geniuspayhr-footer" />
            </div>
            <p className="mb-6 max-w-sm text-sm leading-6 text-slate-400">
              Streamline • Simplify • Succeed. The definitive HRMS & Payroll solution for modern Indian enterprises.
            </p>
            <form className="flex max-w-sm gap-2" onSubmit={(e) => e.preventDefault()}>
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
            <h4 className="mb-5 font-display font-semibold text-white">Product</h4>
            <ul className="space-y-3.5 text-sm text-slate-400">
              <li><Link href="/modules" className="hover:text-primary transition-colors">Core HR</Link></li>
              <li><Link href="/modules" className="hover:text-primary transition-colors">Payroll Processing</Link></li>
              <li><a href={`${BASE}#module-attendance`} className="hover:text-primary transition-colors" data-testid="link-footer-attendance">Time & Attendance</a></li>
              <li><a href={`${BASE}#module-leave`} className="hover:text-primary transition-colors" data-testid="link-footer-leave">Leave</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="mb-5 font-display font-semibold text-white">Solutions/Company</h4>
            <ul className="space-y-3.5 text-sm text-slate-400">
              <li><Link href="/modules/hr" className="hover:text-primary transition-colors">For HR Leaders</Link></li>
              <li><Link href="/modules/cfo" className="hover:text-primary transition-colors">For CFOs</Link></li>
              <li><Link href="/contact" className="hover:text-primary transition-colors">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-primary transition-colors">Contact Sales</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="mb-5 font-display font-semibold text-white">Resources & Legal</h4>
            <ul className="space-y-3.5 text-sm text-slate-400">
              <li><Link href="/resources" className="hover:text-primary transition-colors">Case Studies</Link></li>
              <li><Link href="/resources" className="hover:text-primary transition-colors">HR Guides</Link></li>
              <li><Link href="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-primary transition-colors">Terms of Service</Link></li>
            </ul>
          </div>
        </div>
        
        <div className="flex flex-col items-center justify-between gap-6 border-t border-white/15 pt-8 text-sm text-slate-400 md:flex-row">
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

