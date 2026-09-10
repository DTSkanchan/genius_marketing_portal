import { AppLayout } from '@/components/layout/AppLayout';
import { useGetModules } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Link, useRoute } from 'wouter';
import { CheckCircle2, Building, ShieldCheck, Users, LineChart, Banknote, ChevronRight, Zap, Star, ArrowRight, Activity, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Modules() {
  const { data: modules, isLoading } = useGetModules();
  const [match, params] = useRoute('/modules/:persona');
  const currentPersona = match ? params.persona : null;

  const personas = [
    { id: 'hr', label: 'For HR Leaders', icon: Users },
    { id: 'cfo', label: 'For CFOs', icon: Banknote },
    { id: 'compliance-officer', label: 'For Compliance Officers', icon: ShieldCheck },
  ];

  const filteredModules = currentPersona && modules
    ? modules.filter(m => m.personas.includes(currentPersona))
    : modules;

  return (
    <AppLayout>
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-background pt-32 pb-24 border-b border-border">
        {/* Rich Gradient Atmospheres */}
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-gradient-to-br from-[var(--color-core-hr)]/20 via-[var(--color-compliance)]/10 to-transparent rounded-full blur-[100px] opacity-70 -translate-y-1/3 translate-x-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-gradient-to-tr from-[var(--color-payroll)]/20 to-transparent rounded-full blur-[80px] opacity-60 translate-y-1/3 -translate-x-1/4 pointer-events-none" />
        <div className="absolute inset-0 bg-dot-pattern opacity-[0.15] pointer-events-none" />

        <div className="container mx-auto px-4 md:px-6 relative z-10 flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 mb-8">
            <span className="flex h-2 w-2 rounded-full bg-[var(--color-core-hr)] animate-pulse" />
            <span className="text-sm font-bold tracking-wide text-slate-800 dark:text-slate-200 uppercase">Modular HR Platform</span>
          </div>

          <h1 className="font-display text-5xl md:text-7xl font-extrabold mb-8 text-slate-900 dark:text-white max-w-5xl leading-[1.1]">
            Build your HR tech stack, <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-core-hr)] via-[var(--color-compliance)] to-[var(--color-payroll)]">exactly how you need it.</span>
          </h1>

          <p className="text-slate-600 dark:text-slate-300 text-lg md:text-2xl max-w-3xl mb-12 leading-relaxed">
            Start with the core, and seamlessly plug in payroll, compliance, and performance as you scale. GeniusPayHR adapts to your growth.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 w-full justify-center max-w-md">
            <Link href="/demo">
              <Button size="lg" className="w-full h-14 rounded-full text-lg font-bold bg-[var(--color-core-hr)] hover:bg-[var(--color-core-hr)]/90 text-white shadow-lg shadow-[var(--color-core-hr)]/25">
                Explore Platform <ChevronRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Link href="/pricing">
              <Button variant="outline" size="lg" className="w-full h-14 rounded-full text-lg font-bold border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm">
                View Pricing
              </Button>
            </Link>
          </div>

          {/* Trust Signals */}
          <div className="mt-20 pt-10 border-t border-border w-full max-w-4xl flex flex-col items-center">
            <p className="text-sm font-semibold text-slate-500 uppercase tracking-widest mb-6">Trusted by High-Growth Enterprises</p>
            <div className="flex flex-wrap justify-center gap-8 md:gap-16 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
              {['Acme Corp', 'TechFlow', 'GlobalSys', 'Nexus', 'Pinnacle'].map((brand) => (
                <div key={brand} className="text-xl font-display font-black text-slate-800 dark:text-slate-300">{brand}</div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Modules Grid Section */}
      <div className="bg-slate-50 dark:bg-slate-900 py-24 relative">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row justify-between items-end gap-6 mb-16">
            <div className="max-w-2xl">
              <h2 className="font-display text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-6">
                Discover the Modules
              </h2>
              <p className="text-slate-600 dark:text-slate-400 text-lg">
                Filter by your role to see the tools designed specifically for your daily workflow.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link href="/modules" className={cn(
                "px-5 py-2.5 rounded-full font-bold text-sm transition-all border shadow-sm flex items-center gap-2",
                !currentPersona ? "bg-slate-800 text-white border-slate-800" : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700"
              )}>
                <Activity className="w-4 h-4" /> All
              </Link>
              {personas.map(p => (
                <Link key={p.id} href={`/modules/${p.id}`} className={cn(
                  "px-5 py-2.5 rounded-full font-bold text-sm transition-all border shadow-sm flex items-center gap-2",
                  currentPersona === p.id ? "bg-slate-800 text-white border-slate-800" : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700"
                )}>
                  <p.icon className="w-4 h-4" /> {p.label}
                </Link>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="h-[500px] bg-slate-200 dark:bg-slate-800 animate-pulse rounded-3xl" />
              ))}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredModules?.map((mod, index) => {
                const colors = [
                  'var(--color-core-hr)', 'var(--color-payroll)', 'var(--color-attendance)',
                  'var(--color-compliance)', 'var(--color-performance)', 'var(--color-recruitment)'
                ];
                const accentColor = mod.isUsp ? 'var(--color-compliance)' : colors[index % colors.length];

                return (
                  <div key={mod.id} className="group bg-white dark:bg-slate-950 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col relative hover:-translate-y-1">
                    <div className="absolute top-0 right-0 w-48 h-48 opacity-[0.08] dark:opacity-[0.15] rounded-bl-full transform translate-x-1/3 -translate-y-1/3 transition-transform duration-700 group-hover:scale-150" style={{ backgroundColor: accentColor }} />

                    <div className="p-8 flex-1 relative z-10">
                      <div className="flex justify-between items-start mb-8">
                        <div className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform duration-300" style={{ backgroundColor: `${accentColor}15`, color: accentColor }}>
                          {mod.isUsp ? <ShieldCheck className="w-8 h-8" /> : <Zap className="w-8 h-8" />}
                        </div>
                        {mod.isUsp && (
                          <span className="px-3 py-1.5 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 text-[10px] font-black uppercase tracking-widest rounded-full flex items-center gap-1.5 border border-amber-200 dark:border-amber-800/50 shadow-sm">
                            <Star className="w-3 h-3 fill-current" /> Key USP
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-2xl font-bold mb-3 text-slate-900 dark:text-white">{mod.name}</h3>
                      <p className="font-semibold text-sm mb-6 uppercase tracking-wider" style={{ color: accentColor }}>{mod.tagline}</p>
                      <p className="text-slate-600 dark:text-slate-400 mb-8 leading-relaxed line-clamp-3">{mod.description}</p>

                      <div className="space-y-4">
                        {mod.features.slice(0, 3).map((feat, i) => (
                          <div key={i} className="flex gap-4 items-start">
                            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" style={{ color: accentColor }} />
                            <div>
                              <p className="font-bold text-slate-900 dark:text-slate-200 text-sm mb-0.5">{feat.title}</p>
                              <p className="text-slate-500 dark:text-slate-500 text-sm leading-relaxed">{feat.description}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-8 pt-0 mt-auto relative z-10">
                      <Link href="/demo">
                        <Button className="w-full justify-between h-14 rounded-xl font-bold text-base bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:text-white border-0 transition-all duration-300 group-hover:shadow-md" style={{ '--tw-hover-bg': accentColor } as React.CSSProperties} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = accentColor} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = ''}>
                          See it in action <ArrowRight className="w-5 h-5" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Integration & Data Flow Section */}
      <div className="py-24 bg-white dark:bg-background border-t border-border">
        <div className="container mx-auto px-4 md:px-6">
          <div className="max-w-4xl mx-auto text-center mb-16">
            <h2 className="font-display text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-6">
              A unified data layer for your entire organization
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-lg md:text-xl">
              Modules don't just sit next to each other—they talk. A salary update in HR instantly reflects in Payroll. A new hire in Recruitment automatically provisions Core HR records.
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-900 rounded-[2.5rem] p-8 md:p-12 border border-slate-200 dark:border-slate-800 shadow-xl flex flex-col md:flex-row items-center gap-12 relative overflow-hidden">
             <div className="absolute top-0 right-0 w-64 h-64 bg-[var(--color-core-hr)]/10 rounded-full blur-3xl" />
             <div className="flex-1 w-full relative z-10">
               <div className="grid grid-cols-2 gap-4">
                 {[
                   { t: 'Employee Data', i: Users, c: 'var(--color-core-hr)' },
                   { t: 'Time & Leaves', i: Clock, c: 'var(--color-attendance)' },
                   { t: 'Compensation', i: Banknote, c: 'var(--color-payroll)' },
                   { t: 'Statutory Reports', i: ShieldCheck, c: 'var(--color-compliance)' }
                 ].map((item, i) => (
                   <div key={i} className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col gap-3">
                     <item.i className="w-8 h-8" style={{ color: item.c }} />
                     <span className="font-bold text-slate-900 dark:text-white text-sm">{item.t}</span>
                   </div>
                 ))}
               </div>
             </div>
             <div className="flex-1 space-y-6 relative z-10">
               <h3 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Zero Data Duplication</h3>
               <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-lg">
                 Say goodbye to CSV uploads and mismatched spreadsheets. Our unified architecture ensures that every stakeholder—from HR to Finance—looks at the exact same truth.
               </p>
               <ul className="space-y-3 pt-4">
                 <li className="flex items-center gap-3 font-medium text-slate-800 dark:text-slate-300">
                   <CheckCircle2 className="w-5 h-5 text-[var(--color-core-hr)]" /> Real-time state syncing
                 </li>
                 <li className="flex items-center gap-3 font-medium text-slate-800 dark:text-slate-300">
                   <CheckCircle2 className="w-5 h-5 text-[var(--color-core-hr)]" /> Automated audit trails
                 </li>
                 <li className="flex items-center gap-3 font-medium text-slate-800 dark:text-slate-300">
                   <CheckCircle2 className="w-5 h-5 text-[var(--color-core-hr)]" /> Bank-grade encryption
                 </li>
               </ul>
             </div>
          </div>
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="py-24 bg-slate-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-dot-pattern opacity-10 pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-[var(--color-core-hr)]/30 rounded-full blur-[120px] pointer-events-none" />

        <div className="container mx-auto px-4 text-center relative z-10 max-w-3xl">
          <h2 className="font-display text-4xl md:text-6xl font-bold mb-8">Ready to see it in action?</h2>
          <p className="text-xl text-slate-300 mb-12">
            Get a personalized walkthrough of the modules that matter most to your business.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link href="/demo">
              <Button size="lg" className="w-full sm:w-auto h-14 px-8 rounded-full text-lg font-bold bg-[var(--color-highlight)] hover:bg-[var(--color-highlight)]/90 text-slate-900 border-0">
                Book a Live Demo
              </Button>
            </Link>
            <Link href="/trial">
              <Button variant="outline" size="lg" className="w-full sm:w-auto h-14 px-8 rounded-full text-lg font-bold border-white/20 hover:bg-white/10 text-white">
                Start Free Trial
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
