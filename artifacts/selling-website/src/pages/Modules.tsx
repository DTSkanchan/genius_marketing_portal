import { AppLayout } from '@/components/layout/AppLayout';
import { useGetModules } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Link, useRoute } from 'wouter';
import { CheckCircle2, Building, ShieldCheck, Users, LineChart, Banknote, ChevronRight } from 'lucide-react';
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
      <div className="bg-primary text-primary-foreground py-16 md:py-24">
        <div className="container mx-auto px-4 md:px-6 text-center max-w-4xl">
          <h1 className="font-display text-4xl md:text-6xl font-bold mb-6">Built for every stage of growth</h1>
          <p className="text-primary-foreground/80 text-lg md:text-xl">
            Explore the powerful modules that make up GeniusPayHR. Mix, match, and scale as your business evolves.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 py-12">
        <div className="flex flex-col md:flex-row gap-4 justify-center mb-16">
          <Link href="/modules" className={cn(
            "px-6 py-3 rounded-full font-medium text-sm transition-colors text-center border",
            !currentPersona ? "bg-primary text-primary-foreground border-primary" : "bg-white border-border text-foreground hover:bg-muted"
          )}>
            All Modules
          </Link>
          {personas.map(p => (
            <Link key={p.id} href={`/modules/${p.id}`} className={cn(
              "px-6 py-3 rounded-full font-medium text-sm transition-colors text-center border flex items-center justify-center gap-2",
              currentPersona === p.id ? "bg-primary text-primary-foreground border-primary" : "bg-white border-border text-foreground hover:bg-muted"
            )}>
              <p.icon className="w-4 h-4" /> {p.label}
            </Link>
          ))}
        </div>

        {isLoading ? (
          <div className="grid md:grid-cols-2 gap-8">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-80 bg-muted animate-pulse rounded-3xl" />
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
            {filteredModules?.map((mod) => (
              <div key={mod.id} className="bg-white rounded-3xl border border-border overflow-hidden flex flex-col group">
                <div className="p-8 md:p-10 flex-1">
                  <div className="flex justify-between items-start mb-6">
                    <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                      {mod.isUsp ? <ShieldCheck className="w-7 h-7" /> : <Building className="w-7 h-7" />}
                    </div>
                    {mod.isUsp && (
                      <span className="px-3 py-1 bg-warning/20 text-warning-foreground text-xs font-bold uppercase tracking-wider rounded-full">Key USP</span>
                    )}
                  </div>
                  
                  <h2 className="font-display text-2xl font-bold mb-2">{mod.name}</h2>
                  <p className="text-primary font-medium text-sm mb-6">{mod.tagline}</p>
                  <p className="text-muted-foreground mb-8 line-clamp-3">{mod.description}</p>
                  
                  <div className="space-y-4">
                    {mod.features.slice(0, 3).map((feat, i) => (
                      <div key={i} className="flex gap-3">
                        <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
                        <div>
                          <p className="font-medium text-foreground text-sm">{feat.title}</p>
                          <p className="text-muted-foreground text-sm">{feat.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="p-8 pt-0 mt-auto">
                  <Link href="/demo">
                    <Button variant="outline" className="w-full justify-between group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-colors">
                      See it in action <ChevronRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
