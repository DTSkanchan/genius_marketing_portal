import { AppLayout } from '@/components/layout/AppLayout';
import { useGetModules } from '@workspace/api-client-react';
import type { ModuleContent } from '@workspace/api-client-react';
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

  /* Client order (review D4/E1): Recruitment, Employee, Attendance, Payroll, Performance. Compliance removed.
     The API has no Recruitment module yet, so a front-end card uses only the client-supplied description.
     "Core HR" from the API is shown as "Employee". */
  const ORDER = ['recruitment', 'core-hr', 'attendance', 'payroll', 'performance'];
  const RECRUITMENT_FALLBACK: ModuleContent = {
    id: 'recruitment', name: 'Recruitment', tagline: 'Recruitment',
    description: 'Attract top talent, streamline pipelines, and cut down your time-to-hire.',
    features: [], personas: ['hr'], isUsp: false,
  };
  const orderedModules = modules
    ? [...(modules.some(m => m.id === 'recruitment') ? [] : [RECRUITMENT_FALLBACK]), ...modules]
        .filter(m => ORDER.includes(m.id))
        .map(m => (m.id === 'core-hr' ? { ...m, name: 'Employee' } : m))
        .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id))
    : modules;

  const filteredModules = currentPersona && orderedModules
    ? orderedModules.filter(m => m.personas.includes(currentPersona))
    : orderedModules;

  return (
    <AppLayout>
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-background border-border pt-32 pb-32 border-none">
        {/* Rich Gradient Atmospheres */}
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-gradient-to-br from-[var(--color-core-hr)]/20 via-[var(--color-compliance)]/10 to-transparent rounded-full blur-[100px] opacity-70 -translate-y-1/3 translate-x-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-gradient-to-tr from-[var(--color-payroll)]/20 to-transparent rounded-full blur-[80px] opacity-60 translate-y-1/3 -translate-x-1/4 pointer-events-none" />
        <div className="absolute inset-0 bg-dot-pattern opacity-[0.15] pointer-events-none" />

        <div className="absolute top-0 left-0 w-1/3 h-full opacity-10 pointer-events-none mix-blend-multiply hidden lg:block" style={{ backgroundImage: "url('/assets/human-india-culture.webp')", backgroundSize: "cover", backgroundPosition: "center", maskImage: "linear-gradient(to right, black, transparent)", WebkitMaskImage: "linear-gradient(to right, black, transparent)" }} />

        <div className="container mx-auto px-4 md:px-6 relative z-10 flex flex-col items-center text-center max-w-[800px] gap-6">
          <h1 className="font-display font-extrabold mb-8 text-foreground leading-[1.1] text-5xl md:text-7xl tracking-normal max-w-3xl mx-auto">
            Build your HR tech stack, <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-core-hr)] via-[var(--color-compliance)] to-[var(--color-payroll)]">exactly how you need it.</span>
          </h1>

          <p className="text-muted-foreground dark:text-slate-300 text-lg md:text-2xl max-w-3xl mb-12 leading-relaxed">
            Establish your operational core today, then dynamically unlock payroll, attendance, and performance suites as your workforce expands. GeniusPayHR transforms how organizations grow.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md justify-center">
            <Button asChild size="lg" className="w-full h-14 rounded-full text-lg font-bold bg-[var(--color-core-hr)] hover:bg-[var(--color-core-hr)]/90 text-white shadow-lg shadow-[var(--color-core-hr)]/25">
  <Link href="/demo">
                Explore Platform <ChevronRight className="ml-2 w-5 h-5" />
              </Link>
</Button>
            <Button asChild variant="outline" size="lg" className="w-full h-14 rounded-full text-lg font-bold border-slate-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm">
  <Link href="/pricing">
                View Pricing
              </Link>
</Button>
          </div>

          {/* Trust Signals */}
          <div className="mt-20 pt-10 border-t border-border w-full max-w-4xl flex flex-col items-center">
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-widest mb-6">Trusted by High-Growth Enterprises</p>
            <p className="mb-6 text-sm text-muted-foreground">Placeholder client logos — approved logos pending from Genius HRTech.</p>
            <div className="flex flex-wrap justify-center gap-8 md:gap-16 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
              {['Acme Corp', 'TechFlow', 'GlobalSys', 'Nexus', 'Pinnacle'].map((brand) => (
                <div key={brand} className="text-xl font-display font-black text-foreground dark:text-slate-300">{brand}</div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Modules Grid Section */}
      <div className="bg-muted py-24 relative">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row justify-between items-end gap-6 mb-16">
            <div className="max-w-2xl">
              <h2 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-6">
                Discover the Modules
              </h2>
              <p className="text-muted-foreground text-lg">
                Filter by your role to see the tools designed specifically for your daily workflow.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link href="/modules" className={cn(
                "px-5 py-2.5 rounded-full font-bold text-sm transition-all border shadow-sm flex items-center gap-2",
                !currentPersona ? "bg-slate-800 text-white border-slate-800" : "bg-white dark:bg-slate-800 text-muted-foreground dark:text-slate-300 border-border hover:bg-muted dark:hover:bg-slate-700"
              )}>
                <Activity className="w-4 h-4" /> All
              </Link>
              {personas.map(p => (
                <Link key={p.id} href={`/modules/${p.id}`} className={cn(
                  "px-5 py-2.5 rounded-full font-bold text-sm transition-all border shadow-sm flex items-center gap-2",
                  currentPersona === p.id ? "bg-slate-800 text-white border-slate-800" : "bg-white dark:bg-slate-800 text-muted-foreground dark:text-slate-300 border-border hover:bg-muted dark:hover:bg-slate-700"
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
                  <div key={mod.id} className="group bg-card rounded-3xl border border-border shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col relative hover:-translate-y-1">
                    <div className="absolute top-0 right-0 w-48 h-48 opacity-[0.08] dark:opacity-[0.15] rounded-bl-full transform translate-x-1/3 -translate-y-1/3 transition-transform duration-700 group-hover:scale-150" style={{ backgroundColor: accentColor }} />

                    <div className="p-8 flex-1 relative z-10">
                      <div className="flex justify-between items-start mb-8">
                        <div className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform duration-300" style={{ backgroundColor: `color-mix(in srgb, ${accentColor} 8%, transparent)`, color: accentColor }}>
                          {mod.isUsp ? <ShieldCheck className="w-8 h-8" /> : <Zap className="w-8 h-8" />}
                        </div>
                        {mod.isUsp && (
                          <span className="px-3 py-1.5 bg-[var(--color-compliance)]/10 text-[var(--color-compliance)] text-[10px] font-black uppercase tracking-widest rounded-full flex items-center gap-1.5 border border-[var(--color-compliance)]/20 shadow-sm">
                            <Star className="w-3 h-3 fill-current" /> Key USP
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-2xl font-bold mb-3 text-foreground">{mod.name}</h3>
                      <p className="font-semibold text-sm mb-6 uppercase tracking-wider" style={{ color: accentColor }}>{mod.tagline}</p>
                      <p className="text-muted-foreground mb-8 leading-relaxed line-clamp-3">{mod.description}</p>

                      <div className="space-y-4">
                        {mod.features.slice(0, 3).map((feat, i) => (
                          <div key={i} className="flex gap-4 items-start">
                            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" style={{ color: accentColor }} />
                            <div>
                              <p className="font-bold text-foreground dark:text-slate-200 text-sm mb-0.5">{feat.title}</p>
                              <p className="text-muted-foreground text-sm leading-relaxed">{feat.description}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-8 pt-0 mt-auto relative z-10">
                      <Button asChild className="w-full justify-between h-14 rounded-xl font-bold text-base bg-muted text-foreground hover:text-white border-0 transition-all duration-300 group-hover:shadow-md" style={{ '--tw-hover-bg': accentColor } as React.CSSProperties} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = accentColor} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = ''}>
                        <Link href="/demo">
                          See it in action <ArrowRight className="w-5 h-5" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Integration & Data Flow Section */}
      <div className="py-24 bg-background border-t border-border">
        <div className="container mx-auto px-4 md:px-6">
          <div className="max-w-4xl mx-auto text-center mb-16">
            <h2 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-6">
              A unified data layer for your entire organization
            </h2>
            <p className="text-muted-foreground text-lg md:text-xl">
              Modules don't just sit next to each other—they talk. A salary update in HR instantly reflects in Payroll. A new hire in Recruitment automatically provisions Core HR records.
            </p>
          </div>

          <div className="bg-muted rounded-3xl p-8 md:p-12 border border-border shadow-xl flex flex-col md:flex-row items-center gap-12 relative overflow-hidden">
             <div className="absolute top-0 right-0 w-64 h-64 bg-[var(--color-core-hr)]/10 rounded-full blur-3xl" />
             <div className="flex-1 w-full relative z-10">
               <div className="grid grid-cols-2 gap-4">
                 {[
                   { t: 'Employee Data', i: Users, c: 'var(--color-core-hr)' },
                   { t: 'Time & Leaves', i: Clock, c: 'var(--color-attendance)' },
                   { t: 'Compensation', i: Banknote, c: 'var(--color-payroll)' },
                   { t: 'Statutory Reports', i: ShieldCheck, c: 'var(--color-compliance)' }
                 ].map((item, i) => (
                   <div key={i} className="bg-card p-6 rounded-2xl border border-border shadow-sm flex flex-col gap-3">
                     <item.i className="w-8 h-8" style={{ color: item.c }} />
                     <span className="font-bold text-foreground text-sm">{item.t}</span>
                   </div>
                 ))}
               </div>
             </div>
             <div className="flex-1 space-y-6 relative z-10">
               <h3 className="font-display text-3xl font-bold text-foreground">Zero Data Duplication</h3>
               <p className="text-muted-foreground leading-relaxed text-lg">
                 Say goodbye to CSV uploads and mismatched spreadsheets. Our unified architecture ensures that every stakeholder—from HR to Finance—looks at the exact same truth.
               </p>
               <ul className="space-y-3 pt-4">
                 <li className="flex items-center gap-3 font-medium text-foreground dark:text-slate-300">
                   <CheckCircle2 className="w-5 h-5 text-[var(--color-core-hr)]" /> Real-time state syncing
                 </li>
                 <li className="flex items-center gap-3 font-medium text-foreground dark:text-slate-300">
                   <CheckCircle2 className="w-5 h-5 text-[var(--color-core-hr)]" /> Automated audit trails
                 </li>
                 <li className="flex items-center gap-3 font-medium text-foreground dark:text-slate-300">
                   <CheckCircle2 className="w-5 h-5 text-[var(--color-core-hr)]" /> Bank-grade encryption
                 </li>
               </ul>
             </div>
          </div>
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="py-24 relative overflow-hidden bg-[var(--color-navy)] text-white">
        <div className="absolute inset-0 bg-dot-pattern opacity-10 pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-[var(--color-core-hr)]/30 rounded-full blur-[120px] pointer-events-none" />

        <div className="container mx-auto px-4 text-center relative z-10 max-w-3xl">
          <h2 className="font-display text-4xl md:text-6xl font-bold mb-8">Ready to see it in action?</h2>
          <p className="text-xl text-slate-300 mb-12">
            Get a personalized walkthrough of the modules that matter most to your business.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Button asChild size="lg" className="w-full sm:w-auto h-14 px-8 rounded-full text-lg font-bold bg-[var(--color-highlight)] hover:bg-[var(--color-highlight)]/90 text-foreground border-0">
  <Link href="/demo">
                Book a Live Demo
              </Link>
</Button>
            <Button asChild variant="outline" size="lg" className="w-full sm:w-auto h-14 px-8 rounded-full text-lg font-bold border-white/20 hover:bg-white/10 text-white">
  <Link href="/trial">
                Start Free Trial
              </Link>
</Button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
