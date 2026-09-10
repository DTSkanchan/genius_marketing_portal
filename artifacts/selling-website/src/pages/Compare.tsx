import { AppLayout } from '@/components/layout/AppLayout';
import { useGetPackages } from '@workspace/api-client-react';
import { Check, Minus, LayoutGrid } from 'lucide-react';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function Compare() {
  const { data: packages, isLoading } = useGetPackages();

  if (isLoading) {
    return (
      <AppLayout>
        <div className="container mx-auto px-4 py-32 flex justify-center">
          <div className="animate-pulse w-full max-w-6xl h-[600px] bg-slate-100 dark:bg-slate-900 rounded-3xl" />
        </div>
      </AppLayout>
    );
  }

  const publicPackages = packages?.filter(p => p.isPubliclyListed) || [];

  // Extract all unique highlights to form a matrix
  const allFeatures = Array.from(new Set(publicPackages.flatMap(p => p.comparisonHighlights)));

  return (
    <AppLayout>
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-background pt-32 pb-24 border-b border-border">
        <div className="absolute inset-0 bg-dot-pattern opacity-40 pointer-events-none" />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-[var(--color-compliance)]/20 via-[var(--color-highlight)]/10 to-transparent rounded-full blur-[100px] opacity-60 -translate-y-1/3 translate-x-1/4 pointer-events-none" />

        <div className="container mx-auto px-4 text-center max-w-4xl relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 mb-8">
            <LayoutGrid className="w-4 h-4 text-[var(--color-compliance)]" />
            <span className="text-sm font-bold tracking-wide text-slate-800 dark:text-slate-200 uppercase">Feature Matrix</span>
          </div>

          <h1 className="font-display text-5xl md:text-7xl font-extrabold mb-8 text-slate-900 dark:text-white leading-[1.1]">
            Compare plans <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-compliance)] to-[var(--color-highlight)]">feature by feature.</span>
          </h1>
          <p className="text-slate-600 dark:text-slate-300 text-xl max-w-2xl mx-auto leading-relaxed">
            Dive deep into the capabilities of each tier to find the perfect fit for your organizational needs.
          </p>
        </div>
      </div>

      {/* Comparison Table Section */}
      <div className="bg-slate-50 dark:bg-slate-900/50 py-24 pb-32 overflow-x-auto relative">
        <div className="container mx-auto px-4 min-w-[1000px] max-w-7xl">
          <div className="bg-white dark:bg-slate-950 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden relative z-10">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="p-8 md:p-10 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 w-1/4 sticky left-0 z-20 shadow-[1px_0_0_0_var(--color-border)] align-bottom">
                    <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white mb-2">Features</h2>
                    <p className="text-sm text-slate-500 font-normal">Compare what's included</p>
                  </th>

                  {publicPackages.map((pkg, idx) => {
                    const isHighlighted = pkg.marketingBadges?.length > 0;
                    return (
                      <th key={pkg.id} className={cn(
                        "p-8 md:p-10 border-b border-slate-200 dark:border-slate-800 text-center relative align-top",
                        isHighlighted ? "bg-green-50/40 dark:bg-green-900/10" : "bg-white dark:bg-slate-950"
                      )}>
                        {isHighlighted && (
                          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[var(--color-payroll)] to-[var(--color-performance)]" />
                        )}
                        {isHighlighted && (
                          <div className="inline-block px-3 py-1 bg-[var(--color-payroll)] text-white text-[10px] font-black uppercase tracking-widest rounded-full mb-4">
                            Recommended
                          </div>
                        )}
                        <h3 className="font-display text-2xl font-bold mb-2 text-slate-900 dark:text-white">{pkg.name}</h3>
                        <p className="text-sm text-slate-500 font-medium mb-8 bg-slate-100 dark:bg-slate-800 py-1.5 px-3 rounded-full inline-block">{pkg.employeeLimits}</p>

                        <Link href={pkg.tier === 'custom' || !pkg.prices?.annual ? '/contact' : `/checkout?packageId=${pkg.id}&cycle=annual`}>
                          <Button className={cn(
                            "w-full rounded-2xl h-12 font-bold transition-all shadow-sm",
                            isHighlighted
                              ? "bg-[var(--color-payroll)] hover:bg-[var(--color-payroll)]/90 text-white border-0"
                              : "bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white"
                          )}>
                            {pkg.tier === 'custom' || !pkg.prices?.annual ? 'Contact Sales' : 'Get Started'}
                          </Button>
                        </Link>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {/* Features rows */}
                {allFeatures.map((feat, i) => (
                  <tr key={i} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/50 transition-colors group">
                    <td className="p-6 px-8 md:px-10 border-b border-slate-100 dark:border-slate-800/50 font-semibold text-slate-700 dark:text-slate-300 sticky left-0 bg-white dark:bg-slate-950 group-hover:bg-slate-50/50 dark:group-hover:bg-slate-900/50 z-10 shadow-[1px_0_0_0_var(--color-border)]">
                      {feat}
                    </td>
                    {publicPackages.map((pkg) => {
                      const hasFeat = pkg.comparisonHighlights.includes(feat);
                      const isHighlighted = pkg.marketingBadges?.length > 0;
                      return (
                        <td key={pkg.id} className={cn(
                          "p-6 border-b border-slate-100 dark:border-slate-800/50 text-center transition-colors",
                          isHighlighted ? "bg-green-50/20 dark:bg-green-900/5 group-hover:bg-green-50/40 dark:group-hover:bg-green-900/20" : ""
                        )}>
                          {hasFeat ? (
                            <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto">
                              <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
                            </div>
                          ) : (
                            <Minus className="w-5 h-5 text-slate-300 dark:text-slate-700 mx-auto" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}

                {/* Support row */}
                <tr>
                  <td className="p-8 md:p-10 font-bold text-slate-900 dark:text-white sticky left-0 bg-slate-50 dark:bg-slate-900 z-10 shadow-[1px_0_0_0_var(--color-border)] rounded-bl-[2.5rem]">
                    Support SLA
                  </td>
                  {publicPackages.map((pkg, idx) => {
                    const isHighlighted = pkg.marketingBadges?.length > 0;
                    return (
                      <td key={pkg.id} className={cn(
                        "p-8 md:p-10 text-center text-sm font-bold text-slate-800 dark:text-slate-200",
                        isHighlighted ? "bg-green-50/40 dark:bg-green-900/10" : "bg-slate-50 dark:bg-slate-900",
                        idx === publicPackages.length - 1 ? "rounded-br-[2.5rem]" : ""
                      )}>
                        {pkg.supportLevel}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="py-24 bg-slate-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-dot-pattern opacity-10 pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-[var(--color-compliance)]/30 rounded-full blur-[120px] pointer-events-none" />

        <div className="container mx-auto px-4 text-center relative z-10 max-w-3xl">
          <h2 className="font-display text-4xl md:text-5xl font-bold mb-8">Need custom requirements?</h2>
          <p className="text-xl text-slate-300 mb-10">
            For businesses with complex organizational structures, multiple entities, or bespoke integrations, our Enterprise plan covers it all.
          </p>
          <Link href="/contact">
            <Button size="lg" className="h-16 px-10 rounded-full text-lg font-bold bg-white text-slate-900 hover:bg-slate-100 shadow-xl">
              Contact Enterprise Sales
            </Button>
          </Link>
        </div>
      </div>
    </AppLayout>
  );
}
