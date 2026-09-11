import { AppLayout } from '@/components/layout/AppLayout';
import { useGetPackages } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { CheckCircle2, Check, HelpCircle, Shield, Zap, Sparkles } from 'lucide-react';
import { Link } from 'wouter';
import { useTheme } from '@/components/ThemeProvider';
import { cn } from '@/lib/utils';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

export default function Pricing() {
  const { theme } = useTheme();
  const isKaleido = theme === 'kaleido';
  const isHuman = theme === 'human';
  const isPrism = theme === 'prism';

  const { data: packages, isLoading } = useGetPackages();
  const [cycle, setCycle] = useState<'monthly' | 'quarterly' | 'annual'>('annual');

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };

  const faqs = [
    { q: "What happens when we exceed our employee limit?", a: "You will be notified as you approach your limit. Upgrading to the next tier is seamless and pro-rated for the remainder of your billing cycle. No data is ever locked." },
    { q: "Are there any setup or implementation fees?", a: "Our Growth and Enterprise plans include dedicated onboarding support at no extra cost. For lower tiers, we provide extensive self-serve documentation and a nominal fee if you need assisted implementation." },
    { q: "Can we switch billing cycles later?", a: "Yes, you can switch from monthly to annual billing at any time to take advantage of the 20% discount." },
    { q: "Do you offer custom integrations?", a: "Yes! The Enterprise plan includes API access and custom integrations with your existing ERP, Active Directory, or accounting software." },
  ];

  return (
    <AppLayout>
      {/* Hero Section */}
      <div className={cn("relative overflow-hidden bg-background border-border", isPrism ? "pt-40 pb-20 border-b-4 border-b-primary/10" : isHuman ? "pt-32 pb-32 border-none" : "pt-32 pb-24 border-b border-border bg-gradient-to-b from-purple-500/5 to-transparent")}>
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-br from-[var(--color-core-hr)]/20 via-[var(--color-payroll)]/10 to-transparent rounded-full blur-[100px] opacity-60 -translate-y-1/2 translate-x-1/3 pointer-events-none" />

        {isHuman && (
          <div className="absolute top-0 right-0 w-1/2 h-full opacity-15 pointer-events-none mix-blend-multiply hidden lg:block" style={{ backgroundImage: "url('/assets/human-india-advisory.webp')", backgroundSize: "cover", backgroundPosition: "center", maskImage: "linear-gradient(to left, black, transparent)", WebkitMaskImage: "linear-gradient(to left, black, transparent)" }} />
        )}

        <div className={cn("container mx-auto px-4 md:px-6 relative z-10 flex flex-col", isPrism ? "items-start text-left max-w-[1200px] border-l-4 border-primary pl-8" : isHuman ? "items-center text-center max-w-[800px] gap-6" : "items-center text-center max-w-5xl")}>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted/50 border border-border mb-8">
            <Sparkles className="w-4 h-4 text-[var(--color-core-hr)]" />
            <span className="text-sm font-bold tracking-wide text-foreground uppercase">Transparent Pricing</span>
          </div>

          <h1 className={cn("font-display font-extrabold mb-8 text-foreground leading-[1.1]", isPrism ? "text-5xl md:text-6xl tracking-tight" : isHuman ? "text-5xl md:text-7xl tracking-normal" : "text-5xl md:text-7xl tracking-tight")}>
            Plans that scale with <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-core-hr)] via-[var(--color-payroll)] to-[var(--color-compliance)]">your ambition.</span>
          </h1>
          <p className="text-muted-foreground dark:text-slate-300 text-lg md:text-2xl mb-12 max-w-2xl mx-auto leading-relaxed">
            No hidden fees. No surprise charges. Just powerful HR software priced perfectly for your company size.
          </p>

          {/* Billing Cycle Toggle */}
          <div className="inline-flex bg-muted p-1.5 rounded-full border border-border shadow-inner">
            {(['monthly', 'quarterly', 'annual'] as const).map((c) => (
              <button
                key={c}
                onClick={() => setCycle(c)}
                className={cn(
                  "px-8 py-3 rounded-full text-sm font-bold transition-all relative flex items-center gap-2 capitalize",
                  cycle === c
                    ? "bg-white dark:bg-slate-800 shadow-md text-foreground"
                    : "text-muted-foreground hover:text-foreground dark:hover:text-slate-200"
                )}
              >
                {c}
                {c === 'annual' && (
                  <span className="absolute -top-3 -right-2 bg-[var(--color-highlight)] text-white px-2 py-0.5 rounded-md text-[10px] uppercase font-black tracking-wider shadow-sm transform rotate-6">
                    Save 20%
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Pricing Cards Section */}
      <div className={cn("py-24 pb-32", isPrism ? "bg-background border-t border-border" : isHuman ? "bg-[#F9F7F4] dark:bg-slate-900" : "bg-muted")}>
        <div className="container mx-auto px-4 md:px-6">
          {isLoading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              {[1, 2, 3, 4].map(i => <div key={i} className="h-[600px] bg-slate-200 dark:bg-slate-800 animate-pulse rounded-3xl" />)}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 items-end">
              {packages?.filter(p => p.isPubliclyListed).map((pkg, index) => {
                const price = pkg.prices?.[cycle] || 0;
                const isCustom = pkg.tier.toLowerCase() === 'custom' || price === 0;
                const isFeatured = pkg.tier.toLowerCase() === 'growth' || pkg.marketingBadges?.some(b => b.toLowerCase().includes('popular'));

                const colors = [
                  { accent: 'var(--color-core-hr)', bg: 'bg-indigo-50/50 dark:bg-indigo-900/10' },
                  { accent: '#0ea5e9', bg: 'bg-sky-50/50 dark:bg-sky-900/10' },
                  { accent: 'var(--color-payroll)', bg: 'bg-emerald-50/50 dark:bg-emerald-900/10' },
                  { accent: 'var(--color-compliance)', bg: 'bg-purple-50/50 dark:bg-purple-900/10' },
                ];
                const theme = colors[index % colors.length];

                return (
                  <div key={pkg.id} className={cn(
                    "rounded-3xl flex flex-col relative transition-all duration-300",
                    isFeatured
                      ? "bg-card border-2 shadow-2xl shadow-[var(--color-core-hr)]/10 z-10 scale-105"
                      : "bg-card border border-border shadow-lg hover:shadow-xl",
                  )}
                  style={{ borderColor: isFeatured ? theme.accent : undefined }}
                  >
                    {isFeatured && (
                      <div className="absolute -top-5 inset-x-0 mx-auto w-max px-4 py-1.5 rounded-full bg-gradient-to-r from-[var(--color-core-hr)] to-[var(--color-payroll)] text-white text-xs font-black uppercase tracking-widest shadow-md">
                        {pkg.marketingBadges?.[0] || 'Most Popular'}
                      </div>
                    )}

                    <div className={cn("p-8 xl:p-10 rounded-t-[2.5rem]", theme.bg)}>
                      <h3 className="font-display text-3xl font-bold mb-3 text-foreground">{pkg.name}</h3>
                      <p className="min-h-24 text-sm leading-relaxed text-muted-foreground">{pkg.publicDescription}</p>

                      <div className="mb-8">
                        {isCustom ? (
                          <div className="text-5xl font-display font-extrabold text-foreground h-[60px] flex items-end">Custom</div>
                        ) : (
                          <div className="flex items-end gap-1.5 h-[60px]">
                            <span className="text-5xl font-display font-extrabold text-foreground">{formatPrice(price)}</span>
                            <span className="text-muted-foreground font-medium mb-1.5">/mo</span>
                          </div>
                        )}
                        {!isCustom && <p className="text-sm text-muted-foreground font-medium mt-2">Billed {cycle}</p>}
                      </div>

                      {isCustom ? (
                        <Button asChild className="w-full rounded-2xl h-14 font-bold text-base bg-slate-900 dark:bg-white text-white dark:text-foreground hover:bg-slate-800 dark:hover:bg-slate-100 shadow-md">
  <Link href="/contact">Contact Sales</Link>
</Button>
                      ) : (
                        <Button asChild className={cn("w-full rounded-2xl h-14 font-bold text-base border-0 text-white shadow-md transition-all hover:-translate-y-0.5",
                            isFeatured ? "" : "hover:opacity-90"
                          )} style={{ backgroundColor: theme.accent, backgroundImage: isFeatured ? 'linear-gradient(to right, var(--color-core-hr), var(--color-payroll))' : 'none' }}>
  <Link href={`/checkout?packageId=${pkg.id}&cycle=${cycle}`}>
                            Start 14-Day Trial
                          </Link>
</Button>
                      )}
                    </div>

                    <div className="p-8 xl:p-10 flex-1">
                      <p className="font-bold text-sm text-foreground mb-6 uppercase tracking-wider">Features Include:</p>
                      <ul className="space-y-4 mb-8">
                        {pkg.comparisonHighlights.map((highlight, i) => (
                          <li key={i} className="flex gap-4 items-start">
                            <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: theme.accent }} />
                            <span className="text-foreground font-medium text-sm leading-relaxed">{highlight}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-auto pt-8 border-t border-border/50 space-y-4">
                        <div className="flex justify-between items-center bg-muted p-3 rounded-xl">
                          <span className="text-sm text-muted-foreground font-medium">Employee Limit</span>
                          <span className="font-bold text-foreground">{pkg.employeeLimits}</span>
                        </div>
                        <div className="flex justify-between items-center bg-muted p-3 rounded-xl">
                          <span className="text-sm text-muted-foreground font-medium">Support</span>
                          <span className="font-bold text-foreground">{pkg.supportLevel}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Enterprise Grade / Trust Section */}
      <div className="py-24 bg-background">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="grid md:grid-cols-3 gap-12 text-center">
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-6">
                <Shield className="w-8 h-8" />
              </div>
              <h4 className="font-display text-2xl font-bold mb-3">Bank-Grade Security</h4>
              <p className="text-muted-foreground">SOC2 Type II certified. 256-bit encryption for all employee data at rest and in transit.</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-6">
                <Zap className="w-8 h-8" />
              </div>
              <h4 className="font-display text-2xl font-bold mb-3">Guaranteed Uptime</h4>
              <p className="text-muted-foreground">99.99% SLA guarantee on Enterprise plans. Your payroll runs flawlessly, every time.</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-6">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="font-display text-2xl font-bold mb-3">100% Compliant</h4>
              <p className="text-muted-foreground">Always updated with the latest PF, ESI, and tax regulations across all Indian states.</p>
            </div>
          </div>
        </div>
      </div>

      {/* FAQ Section */}
      <div className={cn("py-24", isPrism ? "bg-background border-t border-border" : isHuman ? "bg-[#F9F7F4] dark:bg-slate-900" : "bg-muted")}>
        <div className="container mx-auto px-4 max-w-3xl">
          <div className={cn("mb-16", isPrism ? "text-left" : "text-center")}>
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-800 mb-6">
              <HelpCircle className="w-6 h-6 text-muted-foreground" />
            </div>
            <h2 className="font-display text-4xl font-bold text-foreground mb-4">Frequently Asked Questions</h2>
            <p className="text-lg text-muted-foreground">Everything you need to know about billing and plans.</p>
          </div>

          <Accordion type="single" collapsible className="w-full space-y-4">
            {faqs.map((faq, i) => (
              <AccordionItem key={i} value={`item-${i}`} className="bg-card border border-border rounded-2xl px-6 data-[state=open]:shadow-md transition-all">
                <AccordionTrigger className="hover:no-underline py-6 font-bold text-lg text-foreground text-left">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground text-base leading-relaxed pb-6">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>

      {/* Final CTA */}
      <div className={cn("py-24 relative overflow-hidden", isHuman ? "bg-[var(--color-navy)]" : "")}>
        {!isHuman && <div className="absolute inset-0 bg-slate-950" />}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSJub25lIi8+CjxjaXJjbGUgY3g9IjEiIGN5PSIxIiByPSIxIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4=')] opacity-20" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-r from-[var(--color-core-hr)] to-[var(--color-payroll)] rounded-full blur-[150px] opacity-40 pointer-events-none" />

        <div className="container mx-auto px-4 text-center relative z-10 max-w-4xl">
          <h2 className="font-display text-5xl md:text-6xl font-extrabold text-white mb-8">Not sure which plan is right?</h2>
          <p className="text-xl text-slate-300 mb-12 max-w-2xl mx-auto">
            Let our product experts analyze your current HR setup and recommend the most cost-effective tier.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-6">
            <Button asChild size="lg" className="w-full sm:w-auto h-16 px-10 rounded-full text-lg font-bold bg-white text-foreground hover:bg-slate-100 shadow-xl">
  <Link href="/demo">
                Book a Consultation
              </Link>
</Button>
            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto h-16 px-10 rounded-full text-lg font-bold border-white/30 text-white hover:bg-white/10 backdrop-blur-sm">
  <Link href="/compare">
                View Feature Matrix
              </Link>
</Button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
