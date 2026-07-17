import { AppLayout } from '@/components/layout/AppLayout';
import { useGetPackages } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Link } from 'wouter';
import { cn } from '@/lib/utils';

export default function Pricing() {
  const { data: packages, isLoading } = useGetPackages();
  const [cycle, setCycle] = useState<'monthly' | 'quarterly' | 'annual'>('annual');

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };

  return (
    <AppLayout>
      <div className="relative overflow-hidden bg-background pt-24 pb-20 border-b border-border">
        <div className="absolute inset-0 bg-dot-pattern opacity-40 pointer-events-none" />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-br from-indigo-100 via-purple-50 to-transparent rounded-full blur-[80px] opacity-50 -translate-y-1/2 translate-x-1/3" />
        <div className="container mx-auto px-4 md:px-6 text-center max-w-3xl relative z-10">
          <div className="text-sm font-bold tracking-wider text-[var(--color-core-hr)] uppercase mb-4">Pricing Plans</div>
          <h1 className="font-display text-5xl md:text-6xl font-bold mb-6 text-slate-800">
            Simple, <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-core-hr)] via-[var(--color-compliance)] to-[var(--color-highlight)]">transparent pricing</span>
          </h1>
          <p className="text-slate-600 text-lg mb-12">
            No hidden fees. No surprise charges. Pick the plan that fits your business size and scale up when you need to.
          </p>
          
          <div className="inline-flex bg-slate-100 p-1 rounded-full border border-slate-200 shadow-sm">
            <button 
              onClick={() => setCycle('monthly')}
              className={cn("px-6 py-2.5 rounded-full text-sm font-bold transition-all", cycle === 'monthly' ? "bg-white shadow text-slate-800" : "text-slate-500 hover:text-slate-700")}
            >
              Monthly
            </button>
            <button 
              onClick={() => setCycle('quarterly')}
              className={cn("px-6 py-2.5 rounded-full text-sm font-bold transition-all", cycle === 'quarterly' ? "bg-white shadow text-slate-800" : "text-slate-500 hover:text-slate-700")}
            >
              Quarterly
            </button>
            <button 
              onClick={() => setCycle('annual')}
              className={cn("px-6 py-2.5 rounded-full text-sm font-bold transition-all flex items-center gap-2", cycle === 'annual' ? "bg-white shadow text-slate-800" : "text-slate-500 hover:text-slate-700")}
            >
              Annual <span className="bg-[var(--color-highlight)] text-white px-2.5 py-0.5 rounded-full text-[10px] uppercase font-black tracking-wider shadow-sm">Save 20%</span>
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 py-20 pb-24">
        {isLoading ? (
          <div className="grid md:grid-cols-4 gap-8">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-96 bg-slate-100 animate-pulse rounded-3xl" />)}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 items-start">
            {packages?.filter(p => p.isPubliclyListed).map((pkg, index) => {
              const price = pkg.prices?.[cycle] || 0;
              const isCustom = pkg.tier.toLowerCase() === 'custom' || price === 0;
              const isFeatured = pkg.tier.toLowerCase() === 'growth' || pkg.marketingBadges?.some(b => b.toLowerCase().includes('popular'));
              
              const colors = [
                { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', hex: 'var(--color-core-hr)' },
                { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200', hex: '#0ea5e9' },
                { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', hex: 'var(--color-payroll)' },
                { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', hex: 'var(--color-compliance)' },
              ];
              const theme = colors[index % colors.length];

              return (
                <div key={pkg.id} className={cn(
                  "rounded-3xl flex flex-col overflow-hidden relative transition-transform hover:shadow-xl bg-white",
                  isFeatured ? "border-[3px] border-[var(--color-core-hr)] shadow-2xl shadow-indigo-500/20 md:-translate-y-4" : "border border-slate-200 shadow-sm"
                )}>
                  {pkg.marketingBadges?.length > 0 && (
                    <div className={cn(
                      "text-center text-xs font-bold uppercase tracking-wider py-2.5",
                      isFeatured ? "bg-[var(--color-highlight)] text-white" : cn("border-b", theme.bg, theme.text, theme.border)
                    )}>
                      {pkg.marketingBadges[0]}
                    </div>
                  )}
                  
                  <div className={cn("p-6 xl:p-8 border-b border-slate-100", isFeatured ? "bg-gradient-to-b from-indigo-50/50 to-white" : "bg-white", (!pkg.marketingBadges || pkg.marketingBadges.length === 0) ? "pt-10" : "")}>
                    <h3 className="font-display text-2xl font-bold mb-2 text-slate-800">{pkg.name}</h3>
                    <p className="text-slate-500 text-sm mb-6 h-10 line-clamp-2">{pkg.publicDescription}</p>
                    
                    <div className="mb-6">
                      {isCustom ? (
                        <div className="text-4xl font-display font-bold text-slate-800">Custom</div>
                      ) : (
                        <div className="flex items-baseline gap-1">
                          <span className="text-4xl font-display font-bold text-slate-800">{formatPrice(price)}</span>
                          <span className="text-slate-500 font-medium">/mo</span>
                        </div>
                      )}
                      {!isCustom && <p className="text-xs text-slate-500 font-medium mt-1">Billed {cycle}</p>}
                    </div>

                    {isCustom ? (
                      <Link href="/contact">
                        <Button className="w-full rounded-full h-12 font-bold bg-white text-slate-800 border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 shadow-sm" size="lg">Contact Sales</Button>
                      </Link>
                    ) : (
                      <Link href={`/checkout?packageId=${pkg.id}&cycle=${cycle}`}>
                        <Button className={cn("w-full rounded-full h-12 font-bold border-0 text-white shadow-sm", 
                          isFeatured ? "bg-gradient-to-r from-[var(--color-core-hr)] to-[var(--color-compliance)] hover:opacity-90" : "bg-[var(--color-core-hr)] hover:bg-indigo-700"
                        )} size="lg">
                          Get Started
                        </Button>
                      </Link>
                    )}
                  </div>
                  
                  <div className="p-6 xl:p-8 flex-1 bg-white">
                    <p className="font-bold text-xs text-slate-800 mb-4 uppercase tracking-wide">What's included:</p>
                    <ul className="space-y-4 mb-8">
                      {pkg.comparisonHighlights.map((highlight, i) => (
                        <li key={i} className="flex gap-3 text-sm items-start">
                          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" style={{ color: isFeatured ? 'var(--color-core-hr)' : theme.hex }} />
                          <span className="text-slate-600 font-medium leading-tight">{highlight}</span>
                        </li>
                      ))}
                    </ul>
                    
                    <div className="mt-auto pt-6 border-t border-slate-100 text-sm text-slate-500">
                      <div className="flex justify-between py-2">
                        <span>Max Employees</span>
                        <span className="font-bold text-slate-800">{pkg.employeeLimits}</span>
                      </div>
                      <div className="flex justify-between py-2">
                        <span>Support</span>
                        <span className="font-bold text-slate-800 text-right">{pkg.supportLevel}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        
        <div className="mt-24 max-w-4xl mx-auto bg-gradient-to-br from-[var(--color-navy)] to-slate-800 rounded-3xl p-8 md:p-12 text-center text-white relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
          <h3 className="font-display text-3xl font-bold mb-4 relative z-10">Need help deciding?</h3>
          <p className="text-slate-300 mb-8 max-w-2xl mx-auto relative z-10 text-lg">Our product experts can help you assess your exact requirements and recommend the most cost-effective tier.</p>
          <div className="flex flex-col sm:flex-row justify-center gap-4 relative z-10">
            <Link href="/demo">
              <Button size="lg" className="rounded-full bg-white text-[var(--color-navy)] hover:bg-slate-100 h-14 px-8 font-bold border-0 w-full sm:w-auto">Book a Demo</Button>
            </Link>
            <Link href="/contact">
              <Button variant="outline" size="lg" className="rounded-full bg-transparent border-white/30 text-white hover:bg-white/10 h-14 px-8 font-bold w-full sm:w-auto">Contact Sales</Button>
            </Link>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}