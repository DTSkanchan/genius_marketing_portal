import { AppLayout } from '@/components/layout/AppLayout';
import { useGetModules } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Link, useRoute } from 'wouter';
import { CheckCircle2, Building, ShieldCheck, Users, LineChart, Banknote, ChevronRight, Zap, Star } from 'lucide-react';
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
      <div className="relative overflow-hidden bg-background pt-24 pb-20 border-b border-border">
        <div className="absolute inset-0 bg-dot-pattern opacity-40 pointer-events-none" />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-br from-blue-100 via-purple-100 to-transparent rounded-full blur-[80px] opacity-50 -translate-y-1/2 translate-x-1/3" />
        <div className="container mx-auto px-4 md:px-6 text-center max-w-4xl relative z-10">
          <div className="text-sm font-bold tracking-wider text-[var(--color-core-hr)] uppercase mb-4">Module Showcase</div>
          <h1 className="font-display text-5xl md:text-6xl font-bold mb-6 text-slate-800">
            Built for <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-core-hr)] to-[var(--color-compliance)]">every stage</span> of growth
          </h1>
          <p className="text-slate-600 text-lg md:text-xl">
            Explore the powerful modules that make up GeniusPayHR. Mix, match, and scale as your business evolves.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 py-16">
        <div className="flex flex-col md:flex-row gap-4 justify-center mb-16">
          <Link href="/modules" className={cn(
            "px-6 py-3 rounded-full font-bold text-sm transition-all text-center border",
            !currentPersona ? "bg-slate-800 text-white border-slate-800 shadow-md" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
          )}>
            All Modules
          </Link>
          {personas.map(p => (
            <Link key={p.id} href={`/modules/${p.id}`} className={cn(
              "px-6 py-3 rounded-full font-bold text-sm transition-all text-center border flex items-center justify-center gap-2",
              currentPersona === p.id ? "bg-slate-800 text-white border-slate-800 shadow-md" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
            )}>
              <p.icon className="w-4 h-4" /> {p.label}
            </Link>
          ))}
        </div>

        {isLoading ? (
          <div className="grid md:grid-cols-2 gap-8">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-80 bg-slate-100 animate-pulse rounded-3xl" />
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
            {filteredModules?.map((mod, index) => {
              // Assign distinct colors per card
              const colors = [
                'var(--color-core-hr)', 'var(--color-payroll)', 'var(--color-attendance)', 
                'var(--color-compliance)', 'var(--color-performance)', 'var(--color-recruitment)'
              ];
              const accentColor = mod.isUsp ? 'var(--color-compliance)' : colors[index % colors.length];

              return (
                <div key={mod.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col group relative">
                  <div className="absolute top-0 right-0 w-32 h-32 opacity-10 rounded-bl-full transform translate-x-1/2 -translate-y-1/2 transition-transform duration-500 group-hover:scale-150" style={{ backgroundColor: accentColor }} />
                  <div className="p-8 md:p-10 flex-1 relative z-10">
                    <div className="flex justify-between items-start mb-6">
                      <div className="w-14 h-14 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform" style={{ backgroundColor: `${accentColor}20`, color: accentColor }}>
                        {mod.isUsp ? <ShieldCheck className="w-7 h-7" /> : <Zap className="w-7 h-7" />}
                      </div>
                      {mod.isUsp && (
                        <span className="px-3 py-1 bg-amber-100 text-amber-700 text-xs font-bold uppercase tracking-wider rounded-full flex items-center gap-1 border border-amber-200">
                          <Star className="w-3 h-3 fill-current" /> Key USP
                        </span>
                      )}
                    </div>
                    
                    <h2 className="font-display text-2xl font-bold mb-2 text-slate-800">{mod.name}</h2>
                    <p className="font-medium text-sm mb-6" style={{ color: accentColor }}>{mod.tagline}</p>
                    <p className="text-slate-600 mb-8 line-clamp-3 leading-relaxed">{mod.description}</p>
                    
                    <div className="space-y-4">
                      {mod.features.slice(0, 3).map((feat, i) => (
                        <div key={i} className="flex gap-3">
                          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" style={{ color: accentColor }} />
                          <div>
                            <p className="font-medium text-slate-800 text-sm">{feat.title}</p>
                            <p className="text-slate-500 text-sm">{feat.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="p-8 pt-0 mt-auto relative z-10">
                    <Link href="/demo">
                      <Button variant="outline" className="w-full justify-between border-slate-200 text-slate-800 hover:text-white transition-colors rounded-full h-12 group-hover:border-transparent" style={{ '--tw-hover-bg': accentColor } as React.CSSProperties} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = accentColor} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = ''}>
                        See it in action <ChevronRight className="w-4 h-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

