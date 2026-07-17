import { AppLayout } from '@/components/layout/AppLayout';
import { useGetPackages } from '@workspace/api-client-react';
import { Check, Minus } from 'lucide-react';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';

export default function Compare() {
  const { data: packages, isLoading } = useGetPackages();

  if (isLoading) {
    return (
      <AppLayout>
        <div className="container mx-auto px-4 py-24 flex justify-center">
          <div className="animate-pulse w-full h-96 bg-muted rounded-xl" />
        </div>
      </AppLayout>
    );
  }

  const publicPackages = packages?.filter(p => p.isPubliclyListed) || [];

  // Extract all unique highlights to form a matrix
  const allFeatures = Array.from(new Set(publicPackages.flatMap(p => p.comparisonHighlights)));

  return (
    <AppLayout>
      <div className="bg-background py-20 border-b border-border">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <h1 className="font-display text-4xl font-bold mb-4">Compare Plans</h1>
          <p className="text-muted-foreground text-lg">Find the exact features you need. From basic attendance to enterprise-grade compliance.</p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-16 overflow-x-auto">
        <div className="min-w-[800px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="p-6 bg-card border-b border-border w-1/4 sticky left-0 z-10 font-display text-xl">Features</th>
                {publicPackages.map(pkg => (
                  <th key={pkg.id} className="p-6 bg-card border-b border-border text-center">
                    <div className="font-display text-xl mb-2">{pkg.name}</div>
                    <div className="text-sm text-muted-foreground font-normal mb-4">{pkg.employeeLimits}</div>
                    <Link href={`/checkout?packageId=${pkg.id}&cycle=annual`}>
                      <Button variant={pkg.marketingBadges?.length > 0 ? "default" : "outline"} className="w-full">Get Started</Button>
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {allFeatures.map((feat, i) => (
                <tr key={i} className="hover:bg-muted/50 transition-colors">
                  <td className="p-6 border-b border-border font-medium text-sm sticky left-0 bg-background z-10">{feat}</td>
                  {publicPackages.map(pkg => {
                    const hasFeat = pkg.comparisonHighlights.includes(feat);
                    return (
                      <td key={pkg.id} className="p-6 border-b border-border text-center">
                        {hasFeat ? (
                          <Check className="w-5 h-5 text-success mx-auto" />
                        ) : (
                          <Minus className="w-5 h-5 text-muted-foreground/30 mx-auto" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <td className="p-6 border-b border-border font-medium text-sm sticky left-0 bg-background z-10">Support Level</td>
                {publicPackages.map(pkg => (
                  <td key={pkg.id} className="p-6 border-b border-border text-center text-sm font-medium">
                    {pkg.supportLevel}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
