import { AppLayout } from '@/components/layout/AppLayout';
import { useGetPackages } from '@workspace/api-client-react';
import { Check, Minus } from 'lucide-react';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function Compare() {
  const { data: packages, isLoading } = useGetPackages();

  if (isLoading) {
    return (
      <AppLayout>
        <div className="container mx-auto px-4 py-24 flex justify-center">
          <div className="animate-pulse w-full h-96 bg-slate-100 rounded-3xl" />
        </div>
      </AppLayout>
    );
  }

  const publicPackages = packages?.filter(p => p.isPubliclyListed) || [];

  // Extract all unique highlights to form a matrix
  const allFeatures = Array.from(new Set(publicPackages.flatMap(p => p.comparisonHighlights)));

  return (
    <AppLayout>
      <div className="relative overflow-hidden bg-background pt-24 pb-20 border-b border-border">
        <div className="absolute inset-0 bg-dot-pattern opacity-40 pointer-events-none" />
        <div className="absolute top-0 left-0 w-[600px] h-[600px] bg-gradient-to-br from-purple-100 via-pink-50 to-transparent rounded-full blur-[80px] opacity-50 -translate-y-1/2 -translate-x-1/3" />
        <div className="container mx-auto px-4 text-center max-w-3xl relative z-10">
          <div className="text-sm font-bold tracking-wider text-[var(--color-compliance)] uppercase mb-4">Detailed Comparison</div>
          <h1 className="font-display text-5xl md:text-6xl font-bold mb-6 text-slate-800">
            Find the <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-compliance)] to-[var(--color-highlight)]">exact features</span> you need
          </h1>
          <p className="text-slate-600 text-lg md:text-xl">
            From basic attendance to enterprise-grade compliance.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-16 overflow-x-auto pb-32">
        <div className="min-w-[800px] max-w-6xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="p-8 bg-slate-50 border-b border-slate-200 w-1/4 sticky left-0 z-10 font-display text-2xl text-slate-800 shadow-[1px_0_0_0_var(--color-border)]">Features</th>
                {publicPackages.map((pkg, idx) => {
                  const isHighlighted = pkg.marketingBadges?.length > 0;
                  return (
                    <th key={pkg.id} className={cn("p-8 border-b border-slate-200 text-center relative", isHighlighted ? "bg-green-50/30" : "bg-white")}>
                      {isHighlighted && (
                        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[var(--color-payroll)] to-[var(--color-performance)]" />
                      )}
                      <div className="font-display text-2xl font-bold mb-2 text-slate-800">{pkg.name}</div>
                      <div className="text-sm text-slate-500 font-medium mb-6">{pkg.employeeLimits}</div>
                      <Link href={pkg.tier === 'custom' || !pkg.prices?.annual ? '/contact' : `/checkout?packageId=${pkg.id}&cycle=annual`}>
                        <Button className={cn("w-full rounded-full font-bold", isHighlighted ? "bg-[var(--color-payroll)] hover:bg-[var(--color-payroll)]/90 text-white border-0" : "bg-slate-100 hover:bg-slate-200 text-slate-800")}>
                          {pkg.tier === 'custom' || !pkg.prices?.annual ? 'Contact Sales' : 'Get Started'}
                        </Button>
                      </Link>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {allFeatures.map((feat, i) => (
                <tr key={i} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="p-6 border-b border-slate-100 font-medium text-slate-700 sticky left-0 bg-white group-hover:bg-slate-50/50 z-10 shadow-[1px_0_0_0_var(--color-border)]">{feat}</td>
                  {publicPackages.map((pkg, idx) => {
                    const hasFeat = pkg.comparisonHighlights.includes(feat);
                    const isHighlighted = pkg.marketingBadges?.length > 0;
                    return (
                      <td key={pkg.id} className={cn("p-6 border-b border-slate-100 text-center", isHighlighted ? "bg-green-50/10 group-hover:bg-green-50/30" : "")}>
                        {hasFeat ? (
                          <Check className="w-5 h-5 text-[var(--color-payroll)] mx-auto" />
                        ) : (
                          <Minus className="w-5 h-5 text-slate-300 mx-auto" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <td className="p-6 font-bold text-slate-800 sticky left-0 bg-slate-50 z-10 shadow-[1px_0_0_0_var(--color-border)] rounded-bl-3xl">Support Level</td>
                {publicPackages.map((pkg, idx) => {
                  const isHighlighted = pkg.marketingBadges?.length > 0;
                  return (
                    <td key={pkg.id} className={cn("p-6 text-center text-sm font-bold text-slate-700", isHighlighted ? "bg-green-50/30" : "bg-slate-50", idx === publicPackages.length - 1 ? "rounded-br-3xl" : "")}>
                      {pkg.supportLevel}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
