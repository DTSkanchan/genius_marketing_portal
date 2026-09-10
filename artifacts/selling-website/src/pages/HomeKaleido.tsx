import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';
import { ArrowRight, PlayCircle, Zap, Star, Users, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';

const LOGOS = ["Acme Corp", "TechFlow", "Nexus", "GlobalSystems", "Innovate HR", "Vertex"];

const EXPLORE_MODULES = [
  { id: 'payroll', label: 'Magic Payroll', color: 'var(--color-payroll)', 
    features: ['Automated PF, ESI, PT', 'One-click pay slip generation', 'TDS calculation & Form 16', 'Bank integrations'],
    stats: [ { label: 'Time Saved', value: '80%' }, { label: 'Accuracy', value: '99.9%' } ] },
  { id: 'attendance', label: 'Time & Attendance', color: 'var(--color-attendance)', 
    features: ['Biometric & Geo-fencing', 'Shift & Roster Management', 'Overtime calculation', 'Real-time tracking'],
    stats: [ { label: 'Compliance', value: '100%' }, { label: 'Tracking', value: 'Real-time' } ] },
  { id: 'performance', label: 'Performance', color: 'var(--color-performance)', 
    features: ['OKRs & Goal setting', '360° Feedback', 'Continuous check-ins', 'Appraisal cycles'],
    stats: [ { label: 'Engagement', value: '+35%' }, { label: 'Turnover', value: '-15%' } ] },
];

export default function HomeKaleido() {
  const [activeModule, setActiveModule] = useState(EXPLORE_MODULES[0]);
  return (
    <AppLayout>
      {/* KALEIDO HERO */}
      <section className="relative overflow-hidden bg-background pt-32 pb-32">
        <div className="absolute inset-0 bg-dot-pattern opacity-30 pointer-events-none" />
        <div className="absolute top-1/4 right-0 w-[500px] h-[500px] bg-pink-500/20 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/4 animate-pulse" style={{ animationDuration: '4s' }} />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-purple-500/20 rounded-full blur-[100px] translate-y-1/4 -translate-x-1/4 animate-pulse" style={{ animationDuration: '6s' }} />
        
        <div className="container relative mx-auto px-4 md:px-6 z-10">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-pink-50 text-pink-600 font-bold text-sm mb-8 border border-pink-100 shadow-sm">
              <Zap className="w-4 h-4" /> Next Generation HRMS
            </div>
            
            <h1 className="font-display text-5xl md:text-7xl lg:text-8xl font-black tracking-tight text-foreground mb-8 leading-[1.1]">
              Workforce magic, <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500">powered by AI.</span>
            </h1>
            
            <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
              Ditch the spreadsheets. GeniusPayHR brings your payroll, attendance, and people operations into one colorful, magical platform.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
              <Link href="/trial" className="w-full sm:w-auto">
                <Button size="lg" className="h-16 px-10 text-lg rounded-full shadow-[0_0_40px_-10px_rgba(236,72,153,0.5)] bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white border-0 w-full transition-all hover:scale-105">
                  Start Free Trial <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
              <Link href="/demo" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="h-16 px-10 text-lg rounded-full border-2 border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 w-full text-slate-800 transition-all">
                  <PlayCircle className="mr-2 w-6 h-6 text-purple-500" /> Watch Demo
                </Button>
              </Link>
            </div>
            
            {/* Glassmorphic Mockup */}
            <div className="relative mt-20 mx-auto max-w-5xl perspective-[1000px]">
              <div className="relative rounded-3xl border border-white/40 bg-white/60 backdrop-blur-2xl shadow-2xl p-4 transform rotateX-[5deg] hover:rotateX-[0deg] transition-transform duration-700">
                <div className="bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-inner">
                  <div className="h-12 bg-slate-800 border-b border-slate-700 flex items-center px-4 gap-4">
                    <div className="flex gap-2">
                      <div className="w-3.5 h-3.5 rounded-full bg-red-500" />
                      <div className="w-3.5 h-3.5 rounded-full bg-amber-500" />
                      <div className="w-3.5 h-3.5 rounded-full bg-green-500" />
                    </div>
                  </div>
                  <div className="p-6 grid grid-cols-3 gap-6">
                    <div className="col-span-1 bg-slate-800/50 rounded-xl p-6 border border-slate-700/50">
                      <div className="w-12 h-12 rounded-full bg-pink-500/20 text-pink-400 flex items-center justify-center mb-4">
                        <Users className="w-6 h-6" />
                      </div>
                      <div className="text-sm text-slate-400 mb-1">Active Employees</div>
                      <div className="text-3xl font-bold text-white">1,248</div>
                    </div>
                    <div className="col-span-1 bg-slate-800/50 rounded-xl p-6 border border-slate-700/50">
                      <div className="w-12 h-12 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center mb-4">
                        <Zap className="w-6 h-6" />
                      </div>
                      <div className="text-sm text-slate-400 mb-1">Payroll Efficiency</div>
                      <div className="text-3xl font-bold text-white">+42%</div>
                    </div>
                    <div className="col-span-1 bg-slate-800/50 rounded-xl p-6 border border-slate-700/50">
                      <div className="w-12 h-12 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center mb-4">
                        <Star className="w-6 h-6" />
                      </div>
                      <div className="text-sm text-slate-400 mb-1">Happiness Score</div>
                      <div className="text-3xl font-bold text-white">9.4</div>
                    </div>
                    <div className="col-span-3 bg-slate-800/50 rounded-xl p-6 border border-slate-700/50 h-48 flex items-end gap-3">
                      {[40, 70, 45, 90, 65, 85, 100, 75, 60, 95].map((h, i) => (
                        <div key={i} className="flex-1 bg-gradient-to-t from-pink-500 to-purple-500 rounded-t-md opacity-80 hover:opacity-100 transition-opacity" style={{ height: `${h}%` }} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
          </div>
        </div>
      </section>

      {/* MARQUEE LOGOS */}
      <section className="py-12 bg-white border-y border-slate-100 overflow-hidden flex">
        <div className="flex gap-8 items-center whitespace-nowrap animate-in fade-in duration-1000">
          {[...LOGOS, ...LOGOS, ...LOGOS].map((logo, i) => (
            <span key={i} className="font-display font-black text-2xl text-slate-300 mx-8">{logo}</span>
          ))}
        </div>
      </section>

      {/* VIBRANT FEATURES */}
      <section className="py-32 bg-slate-50">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <h2 className="font-display text-4xl md:text-6xl font-black mb-6 text-slate-900">Do more, stress less.</h2>
            <p className="text-xl text-slate-600">The entire employee lifecycle handled in one beautiful place.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              { title: 'Lightning Payroll', desc: 'Run payroll in 3 clicks with automated compliance.', color: 'from-pink-500 to-rose-500', shadow: 'shadow-pink-500/20' },
              { title: 'Smart Attendance', desc: 'Geo-fenced check-ins that sync instantly to pay slips.', color: 'from-purple-500 to-indigo-500', shadow: 'shadow-purple-500/20' },
              { title: 'Talent Acquisition', desc: 'AI screening to find the best candidates faster.', color: 'from-cyan-500 to-blue-500', shadow: 'shadow-cyan-500/20' },
            ].map((mod, i) => (
              <div key={i} className="bg-white rounded-3xl p-10 hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 border border-slate-100 group">
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${mod.color} shadow-lg ${mod.shadow} mb-8 flex items-center justify-center transform group-hover:rotate-6 transition-transform`}>
                  <Star className="w-8 h-8 text-white" />
                </div>
                <h3 className="font-display font-bold text-2xl text-slate-900 mb-4">{mod.title}</h3>
                <p className="text-slate-600 text-lg leading-relaxed">{mod.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* EXPLORE MODULES */}
      <section className="py-24 bg-white overflow-hidden">
        <div className="container mx-auto px-4 md:px-6">
          <div className="mb-16">
            <h2 className="font-display text-4xl md:text-6xl font-black text-slate-900 mb-6">Explore the Magic</h2>
          </div>

          <div className="flex flex-col lg:flex-row gap-12">
            <div className="lg:w-1/3 flex flex-col gap-4">
              {EXPLORE_MODULES.map(mod => (
                <button 
                  key={mod.id}
                  onClick={() => setActiveModule(mod)}
                  className={`text-left px-8 py-6 rounded-3xl flex items-center gap-4 transition-all duration-300 ${
                    activeModule.id === mod.id 
                      ? 'bg-slate-900 text-white shadow-2xl scale-105' 
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <div className="w-4 h-4 rounded-full shadow-inner" style={{ backgroundColor: mod.color }} />
                  <span className="font-bold text-xl">
                    {mod.label}
                  </span>
                </button>
              ))}
            </div>

            <div className="lg:w-2/3">
              <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-[2.5rem] p-8 sm:p-12 shadow-2xl transition-all duration-500 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-20 blur-3xl -translate-y-1/2 translate-x-1/2 transition-colors duration-1000" style={{ backgroundColor: activeModule.color }} />
                
                <h3 className="font-display text-4xl font-black mb-10 relative z-10" style={{ color: activeModule.color }}>
                  {activeModule.label}
                </h3>
                
                <div className="grid md:grid-cols-2 gap-12 relative z-10">
                  <div>
                    <ul className="space-y-6 mb-10">
                      {activeModule.features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-4">
                          <CheckCircle2 className="w-6 h-6 mt-0.5 shrink-0" style={{ color: activeModule.color }} />
                          <span className="font-medium text-lg text-slate-200">{feat}</span>
                        </li>
                      ))}
                    </ul>
                    <Link href={`/modules/${activeModule.id}`}>
                      <Button className="rounded-full text-white border-0 h-14 px-8 text-base shadow-lg hover:scale-105 transition-transform" style={{ backgroundColor: activeModule.color }}>
                        Learn More <ArrowRight className="w-5 h-5 ml-2" />
                      </Button>
                    </Link>
                  </div>
                  
                  <div className="space-y-6">
                    {activeModule.stats.map((stat, i) => (
                      <div key={i} className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/10 shadow-sm flex flex-col gap-2">
                        <span className="text-slate-400 font-medium uppercase tracking-wider text-sm">{stat.label}</span>
                        <span className="font-display font-black text-4xl" style={{ color: activeModule.color }}>{stat.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BIG CALL TO ACTION */}
      <section className="py-32 bg-slate-900 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-pink-500/20 via-purple-500/20 to-cyan-500/20 opacity-50" />
        <div className="container relative z-10 mx-auto px-4 text-center">
          <h2 className="font-display text-5xl md:text-7xl font-black text-white mb-8">Ready for magic?</h2>
          <Link href="/pricing">
            <Button size="lg" className="h-16 px-10 text-lg rounded-full bg-white text-slate-900 hover:bg-slate-100 border-0 font-bold hover:scale-105 transition-transform">
              Join the future of HR
            </Button>
          </Link>
        </div>
      </section>
    </AppLayout>
  );
}