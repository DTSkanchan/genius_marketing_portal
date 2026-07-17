import { AppLayout } from '@/components/layout/AppLayout';
import { useGetPackages, useValidateCoupon } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { CheckCircle2, HelpCircle } from 'lucide-react';
import { Link } from 'wouter';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';

export default function Pricing() {
  const { data: packages, isLoading } = useGetPackages();
  const [cycle, setCycle] = useState<'monthly' | 'quarterly' | 'annual'>('annual');

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };

  return (
    <AppLayout>
      <div className="bg-background py-20">
        <div className="container mx-auto px-4 md:px-6 text-center max-w-3xl">
          <h1 className="font-display text-4xl md:text-5xl font-bold mb-6">Simple, transparent pricing</h1>
          <p className="text-muted-foreground text-lg mb-12">
            No hidden fees. No surprise charges. Pick the plan that fits your business size and scale up when you need to.
          </p>
          
          <div className="inline-flex bg-muted p-1 rounded-full border border-border">
            <button 
              onClick={() => setCycle('monthly')}
              className={cn("px-6 py-2 rounded-full text-sm font-medium transition-all", cycle === 'monthly' ? "bg-white shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              Monthly
            </button>
            <button 
              onClick={() => setCycle('quarterly')}
              className={cn("px-6 py-2 rounded-full text-sm font-medium transition-all", cycle === 'quarterly' ? "bg-white shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              Quarterly
            </button>
            <button 
              onClick={() => setCycle('annual')}
              className={cn("px-6 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2", cycle === 'annual' ? "bg-white shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              Annual <span className="bg-success/20 text-success px-2 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider">Save 20%</span>
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 pb-24">
        {isLoading ? (
          <div className="grid md:grid-cols-3 gap-8">
            {[1, 2, 3].map(i => <div key={i} className="h-96 bg-muted animate-pulse rounded-3xl" />)}
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto items-start">
            {packages?.filter(p => p.isPubliclyListed).map((pkg) => {
              const isEnterprise = pkg.tier.toLowerCase() === 'enterprise';
              const price = pkg.prices[cycle];
              
              return (
                <div key={pkg.id} className={cn(
                  "rounded-3xl border flex flex-col overflow-hidden relative",
                  pkg.marketingBadges?.length > 0 ? "border-primary shadow-xl shadow-primary/10 transform md:-translate-y-4" : "border-border bg-white"
                )}>
                  {pkg.marketingBadges?.map((badge, i) => (
                    <div key={i} className="bg-primary text-primary-foreground text-center text-xs font-bold uppercase tracking-wider py-1.5">
                      {badge}
                    </div>
                  ))}
                  
                  <div className="p-8 border-b border-border/50 bg-card/50">
                    <h3 className="font-display text-2xl font-bold mb-2">{pkg.name}</h3>
                    <p className="text-muted-foreground text-sm mb-6 h-10">{pkg.publicDescription}</p>
                    
                    <div className="mb-6">
                      {isEnterprise ? (
                        <div className="text-4xl font-display font-bold">Custom</div>
                      ) : (
                        <div className="flex items-baseline gap-1">
                          <span className="text-4xl font-display font-bold">{formatPrice(price)}</span>
                          <span className="text-muted-foreground">/mo</span>
                        </div>
                      )}
                      {!isEnterprise && <p className="text-xs text-muted-foreground mt-1">Billed {cycle}</p>}
                    </div>

                    {isEnterprise ? (
                      <Link href="/contact">
                        <Button className="w-full rounded-full" size="lg" variant="outline">Contact Sales</Button>
                      </Link>
                    ) : (
                      <Link href={`/checkout?packageId=${pkg.id}&cycle=${cycle}`}>
                        <Button className="w-full rounded-full" size="lg" variant={pkg.marketingBadges?.length > 0 ? "default" : "outline"}>
                          Get Started
                        </Button>
                      </Link>
                    )}
                  </div>
                  
                  <div className="p-8 flex-1 bg-white">
                    <p className="font-semibold text-sm mb-4">What's included:</p>
                    <ul className="space-y-4 mb-8">
                      {pkg.comparisonHighlights.map((highlight, i) => (
                        <li key={i} className="flex gap-3 text-sm">
                          <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
                          <span className="text-foreground">{highlight}</span>
                        </li>
                      ))}
                    </ul>
                    
                    <div className="mt-auto pt-6 border-t border-border/50 text-sm text-muted-foreground">
                      <div className="flex justify-between py-2">
                        <span>Max Employees</span>
                        <span className="font-semibold text-foreground">{pkg.employeeLimits}</span>
                      </div>
                      <div className="flex justify-between py-2">
                        <span>Support</span>
                        <span className="font-semibold text-foreground">{pkg.supportLevel}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        
        <div className="mt-20 max-w-4xl mx-auto bg-primary/5 rounded-3xl p-8 md:p-12 text-center border border-primary/10">
          <h3 className="font-display text-2xl font-bold mb-4">Need help deciding?</h3>
          <p className="text-muted-foreground mb-8">Our product experts can help you assess your exact requirements and recommend the most cost-effective tier.</p>
          <div className="flex justify-center gap-4">
            <Link href="/demo">
              <Button size="lg" className="rounded-full">Book a Demo</Button>
            </Link>
            <Link href="/compare">
              <Button variant="outline" size="lg" className="rounded-full bg-white">Compare full features</Button>
            </Link>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
