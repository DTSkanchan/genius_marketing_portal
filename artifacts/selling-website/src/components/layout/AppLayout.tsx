import { cn } from '@/lib/utils';
import { ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Menu, X, CheckCircle, Mail, Twitter, Linkedin, Facebook, Instagram, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { useTracking } from '@/lib/tracking';
import { Chatbot } from './Chatbot';
import { useTheme } from '@/components/ThemeProvider';

function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [location] = useLocation();
  const { theme } = useTheme();

  const isKaleido = theme === 'kaleido';
  const isHuman = theme === 'human';

  const links = [
    { href: '/modules', label: 'Products' },
    { href: '/modules/hr', label: 'Modules' },
    { href: '/pricing', label: 'Pricing' },
    { href: '/modules#performance', label: 'Performance' },
    { href: '/compare', label: 'Compare' },
    { href: '/contact', label: 'Contact' },
  ];

  return (
    <header className={cn(
      "sticky top-0 z-40 w-full transition-all duration-300",
      isKaleido ? "pt-4 px-4" : "border-b border-border bg-background/80 backdrop-blur-lg"
    )}>
      <div className={cn(
        "container mx-auto flex items-center justify-between",
        isKaleido ? "bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-full px-6 h-16 shadow-lg shadow-pink-500/5" : "px-4 md:px-6 h-20"
      )}>
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <div className={cn(
              "flex items-center justify-center text-white font-display font-bold text-xl",
              isKaleido ? "w-8 h-8 rounded-full bg-gradient-to-br from-pink-500 to-purple-600" :
              isHuman ? "w-8 h-8 rounded-xl bg-primary" :
              "w-8 h-8 rounded-lg bg-primary"
            )}>G</div>
            <span className={cn(
              "font-display font-bold tracking-tight text-foreground",
              isKaleido ? "text-xl" : "text-xl"
            )}>GeniusPayHR</span>
          </Link>
          <div className={cn(
            "hidden xl:flex items-center gap-1.5 px-3 py-1 text-xs font-medium",
            isKaleido ? "bg-pink-50 text-pink-700 rounded-full border border-pink-100" :
            isHuman ? "bg-primary/10 text-primary rounded-xl" :
            "bg-green-50 text-green-700 rounded-full border border-green-200"
          )}>
            <CheckCircle className="w-3.5 h-3.5" />
            Trusted by 500+ HR Leaders
          </div>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-6">
          {links.map(link => (
            <Link key={link.label} href={link.href} className={`text-sm font-medium transition-colors hover:text-primary ${location === link.href ? 'text-primary' : 'text-muted-foreground'}`}>
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-4">
          <Button asChild variant="outline" className={cn(
              "text-primary hover:bg-primary/5",
              isKaleido ? "rounded-full border-pink-200 hover:bg-pink-50" :
              isHuman ? "rounded-xl border-primary" : "border-primary rounded-full"
            )}>
  <Link href="/demo">Book Demo</Link>
</Button>
          <Button asChild className={cn(
              isKaleido ? "rounded-full bg-gradient-to-r from-pink-500 to-purple-600 border-0 text-white hover:opacity-90 shadow-lg shadow-pink-500/20" :
              isHuman ? "rounded-xl" : "rounded-full"
            )}>
  <Link href="/trial">Sign Up</Link>
</Button>
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isOpen}
          className="lg:hidden p-2 text-foreground"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Nav */}
      {isOpen && (
        <div className={cn(
          "lg:hidden absolute left-0 w-full bg-background border-b border-border shadow-lg py-4 px-4 flex flex-col gap-4",
          isKaleido ? "top-24 rounded-3xl mx-4 w-[calc(100%-32px)] border" : "top-20"
        )}>
          {links.map(link => (
            <Link key={link.label} href={link.href} onClick={() => setIsOpen(false)} className={`text-base font-medium p-2 rounded-md ${location === link.href ? 'bg-primary/5 text-primary' : 'text-foreground'}`}>
              {link.label}
            </Link>
          ))}
          <hr className="my-2 border-border" />
          <Button asChild variant="outline" className={cn("w-full justify-center text-primary", isKaleido ? "rounded-full" : isHuman ? "rounded-xl" : "border-primary rounded-full")}>
            <Link href="/demo" onClick={() => setIsOpen(false)}>Book Demo</Link>
          </Button>
          <Button asChild className={cn("w-full justify-center", isKaleido ? "rounded-full bg-gradient-to-r from-pink-500 to-purple-600" : isHuman ? "rounded-xl" : "rounded-full")}>
            <Link href="/trial" onClick={() => setIsOpen(false)}>Sign Up</Link>
          </Button>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const { theme } = useTheme();
  const isHuman = theme === 'human';

  return (
    <footer className={cn(
      "pt-20 pb-8 text-slate-300",
      isHuman ? "bg-[var(--color-navy)]" : "bg-[#0F172A]"
    )}>
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 mb-16">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white font-display font-bold text-xl">G</div>
              <span className="font-display font-bold text-2xl tracking-tight text-white">GeniusPayHR</span>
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
              <li><Link href="/modules" className="hover:text-primary transition-colors">Time & Attendance</Link></li>
              <li><Link href="/modules" className="hover:text-primary transition-colors">Compliance (PF/ESI)</Link></li>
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
          <div className="flex gap-4">
            <Link href="#" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:bg-primary hover:text-white transition-colors">
              <Twitter className="w-4 h-4" />
            </Link>
            <Link href="#" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:bg-primary hover:text-white transition-colors">
              <Linkedin className="w-4 h-4" />
            </Link>
            <Link href="#" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:bg-primary hover:text-white transition-colors">
              <Facebook className="w-4 h-4" />
            </Link>
            <Link href="#" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:bg-primary hover:text-white transition-colors">
              <Instagram className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function AppLayout({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  useTracking(theme); // Initialize tracking for page views and conversion entry
  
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
