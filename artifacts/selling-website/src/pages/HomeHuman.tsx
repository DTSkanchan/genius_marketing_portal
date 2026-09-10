import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';
import { ArrowRight, PlayCircle, Users, CheckCircle, ShieldCheck, Heart, Coffee, Layout, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useGetPackages } from '@workspace/api-client-react';
import { cn } from '@/lib/utils';

export default function HomeHuman() {
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('annual');
  const { data: packages, isLoading } = useGetPackages();

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };
  const assetPath = (name: string) => `${import.meta.env.BASE_URL}assets/${name}`;

  return (
    <AppLayout>
      {/* HUMAN HERO - Soft pastels, floating chips, people imagery */}
      <section className="relative overflow-hidden bg-[#FAFAFA] pt-24 pb-32">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-gradient-to-bl from-rose-100 via-teal-50 to-transparent rounded-full blur-[100px] opacity-70 -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-gradient-to-tr from-blue-100 via-indigo-50 to-transparent rounded-full blur-[80px] opacity-70 translate-y-1/3 -translate-x-1/4 pointer-events-none" />
        
        <div className="container relative mx-auto px-4 md:px-6 z-10">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] text-slate-600 font-medium text-sm mb-8 border border-slate-100/50 backdrop-blur-md">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" /> Trusted by 500+ companies worldwide
              </div>
              
              <h1 className="font-display text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-slate-900 mb-6 leading-[1.1]">
                Empower your <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-teal-500">people</span>, elevate your <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-500 to-orange-400">business.</span>
              </h1>
              
              <p className="text-lg md:text-xl text-slate-600 mb-10 leading-relaxed max-w-lg">
                GeniusPayHR handles the complexity of payroll and compliance, so you can focus on building a culture where people thrive.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center gap-4 mb-8">
                <Link href="/trial" className="w-full sm:w-auto">
                  <Button size="lg" className="h-14 px-8 text-base rounded-full shadow-lg shadow-blue-500/20 bg-blue-600 hover:bg-blue-700 text-white border-0 w-full hover:scale-105 transition-all">
                    Start 14-Day Free Trial <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </Link>
                <Link href="/demo" className="w-full sm:w-auto">
                  <Button size="lg" variant="outline" className="h-14 px-8 text-base rounded-full border-slate-200 bg-white hover:bg-slate-50 w-full text-slate-700 shadow-sm hover:scale-105 transition-all">
                    <PlayCircle className="mr-2 w-5 h-5 text-blue-600" /> Watch Demo
                  </Button>
                </Link>
              </div>
              
              <div className="flex flex-wrap items-center gap-6 text-sm font-medium text-slate-500">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-green-500" /> SOC 2 Compliant
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-500" /> GDPR Ready
                </div>
              </div>
            </div>

            {/* People Imagery with Floating Chips */}
            <div className="relative mt-8 lg:mt-0">
              <div className="relative rounded-[2.5rem] overflow-hidden shadow-[0_20px_50px_-12px_rgba(0,0,0,0.15)] border border-white/50 aspect-[4/5] md:aspect-square group bg-white">
                <img 
                  src={assetPath('human-hero.jpg')} 
                  alt="Team collaborating" 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  loading="eager"
                  fetchPriority="high"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent opacity-80" />
                
                {/* Floating Chips */}
                <div className="absolute top-8 -left-4 sm:-left-8 bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl p-4 flex items-center gap-4 animate-bounce border border-white/50" style={{ animationDuration: '4s' }}>
                  <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center text-teal-600">
                    <Heart className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 font-medium">Employee Happiness</div>
                    <div className="text-lg font-bold text-slate-900">96.5%</div>
                  </div>
                </div>

                <div className="absolute bottom-12 -right-4 sm:-right-8 bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl p-4 flex items-center gap-4 animate-bounce border border-white/50" style={{ animationDuration: '5s', animationDelay: '1s' }}>
                  <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center text-rose-600">
                    <Coffee className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 font-medium">Onboarding Time</div>
                    <div className="text-lg font-bold text-slate-900">-45%</div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* STORY SECTION */}
      <section className="py-24 bg-white relative">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid md:grid-cols-2 gap-20 items-center">
            <div className="order-2 md:order-1 relative">
              <div className="rounded-[2.5rem] overflow-hidden shadow-2xl aspect-square bg-slate-100 border border-slate-100 relative z-10">
                <img 
                  src={assetPath('human-culture.jpg')} 
                  alt="Coworkers walking" 
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="absolute -bottom-8 -left-8 w-64 h-64 bg-teal-50 rounded-full -z-0 blur-2xl" />
              <div className="absolute -top-8 -right-8 w-48 h-48 bg-rose-50 rounded-full -z-0 blur-2xl" />
            </div>
            
            <div className="order-1 md:order-2">
              <div className="inline-flex items-center gap-2 text-sm font-bold tracking-wider text-rose-500 uppercase mb-4 bg-rose-50 px-3 py-1.5 rounded-full">
                <Sparkles className="w-4 h-4" /> Culture First
              </div>
              <h2 className="font-display text-4xl md:text-5xl font-bold text-slate-900 mb-6 leading-tight">Build a workplace people actually love</h2>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed">
                When administrative friction disappears, connection happens. Our platform automates the tedious parts of HR so your team can focus on what matters: each other.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
                {[
                  { title: 'Seamless Onboarding', icon: Users },
                  { title: 'Continuous Feedback', icon: Heart },
                  { title: 'Transparent Pay', icon: Layout },
                  { title: 'Wellness Tracking', icon: Coffee }
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-blue-600 shrink-0 border border-slate-100">
                      <item.icon className="w-5 h-5" />
                    </div>
                    <span className="text-slate-800 font-medium mt-2">{item.title}</span>
                  </div>
                ))}
              </div>

              <Link href="/modules">
                <Button className="rounded-full bg-slate-900 text-white hover:bg-slate-800 h-14 px-8 transition-transform hover:scale-105">
                  Discover our modules <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING PLANS */}
      <section className="py-24 bg-slate-50 border-t border-slate-100">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="font-display text-4xl md:text-5xl font-bold text-slate-900 mb-6">Simple pricing, no surprises</h2>
            <p className="text-lg text-slate-600 mb-8">Choose the perfect plan for your team size.</p>
            
            <div className="inline-flex items-center bg-white rounded-full p-1 border border-slate-200 shadow-sm">
              <button 
                onClick={() => setCycle('monthly')} 
                className={`px-6 py-2 rounded-full text-sm font-semibold transition-all ${cycle === 'monthly' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
              >
                Monthly
              </button>
              <button 
                onClick={() => setCycle('annual')} 
                className={`px-6 py-2 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${cycle === 'annual' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
              >
                Annual <span className="text-[10px] bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">Save 20%</span>
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="grid md:grid-cols-4 gap-8">
              {[1, 2, 3, 4].map(i => <div key={i} className="h-96 bg-white animate-pulse rounded-3xl" />)}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 items-start">
              {packages?.filter(p => p.isPubliclyListed).map((pkg, index) => {
                const price = pkg.prices?.[cycle] || 0;
                const isCustom = pkg.tier.toLowerCase() === 'custom' || price === 0;
                const isFeatured = pkg.tier.toLowerCase() === 'growth' || pkg.marketingBadges?.some(b => b.toLowerCase().includes('popular'));
                
                return (
                  <div key={pkg.id} className={cn(
                    "rounded-[2rem] flex flex-col overflow-hidden relative transition-all duration-300 bg-white border border-slate-100 hover:shadow-xl",
                    isFeatured ? "shadow-2xl shadow-blue-900/5 md:-translate-y-4 ring-2 ring-blue-500" : ""
                  )}>
                    {pkg.marketingBadges?.length > 0 && (
                      <div className={cn(
                        "text-center text-xs font-bold uppercase tracking-wider py-3",
                        isFeatured ? "bg-blue-600 text-white" : "bg-slate-50 text-slate-600 border-b border-slate-100"
                      )}>
                        {pkg.marketingBadges[0]}
                      </div>
                    )}
                    
                    <div className="p-8 border-b border-slate-50 bg-white">
                      <h3 className="font-display text-2xl font-bold mb-2 text-slate-900">{pkg.name}</h3>
                      <p className="text-slate-500 text-sm mb-6 h-10 line-clamp-2">{pkg.publicDescription}</p>
                      
                      <div className="mb-6">
                        {isCustom ? (
                          <div className="text-4xl font-display font-bold text-slate-900">Custom</div>
                        ) : (
                          <div className="flex items-baseline gap-1">
                            <span className="text-4xl font-display font-bold text-slate-900">{formatPrice(price)}</span>
                            <span className="text-slate-500 font-medium">/mo</span>
                          </div>
                        )}
                      </div>

                      {isCustom ? (
                        <Link href="/contact">
                          <Button className="w-full rounded-full h-12 font-bold bg-white text-slate-900 border-2 border-slate-200 hover:bg-slate-50" size="lg">Contact Sales</Button>
                        </Link>
                      ) : (
                        <Link href={`/checkout?packageId=${pkg.id}&cycle=${cycle}`}>
                          <Button className={cn("w-full rounded-full h-12 font-bold border-0 text-white shadow-md transition-transform hover:scale-105", 
                            isFeatured ? "bg-blue-600 hover:bg-blue-700" : "bg-slate-900 hover:bg-slate-800"
                          )} size="lg">
                            Get Started
                          </Button>
                        </Link>
                      )}
                    </div>
                    
                    <div className="p-8 flex-1 bg-slate-50/50">
                      <ul className="space-y-4">
                        {pkg.comparisonHighlights.map((highlight, i) => (
                          <li key={i} className="flex gap-3 text-sm items-start">
                            <CheckCircle className={cn("w-5 h-5 shrink-0 mt-0.5", isFeatured ? "text-blue-500" : "text-slate-400")} />
                            <span className="text-slate-700 font-medium">{highlight}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* IMPACT BANNER */}
      <section className="py-24 bg-slate-900 relative overflow-hidden text-center text-white">
        <img src={assetPath('human-meeting.jpg')} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-center opacity-20 mix-blend-overlay" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/80 to-transparent" />
        <div className="container relative z-10 mx-auto px-4">
          <h2 className="font-display text-4xl md:text-6xl font-bold mb-8 max-w-3xl mx-auto leading-tight">
            Join the companies putting their people first.
          </h2>
          <Link href="/pricing">
            <Button size="lg" className="h-14 px-8 text-base rounded-full bg-white text-slate-900 hover:bg-slate-100 border-0 shadow-xl hover:scale-105 transition-transform font-bold">
              Explore Plans & Pricing
            </Button>
          </Link>
        </div>
      </section>

    </AppLayout>
  );
}