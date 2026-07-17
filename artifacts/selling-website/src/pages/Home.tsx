import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Link } from 'wouter';
import { useState } from 'react';
import { 
  ArrowRight, PlayCircle, ShieldCheck, Clock, Users, Building, Globe, Zap, 
  BarChart3, FileText, CheckCircle2, Star, ChevronLeft, ChevronRight, Phone, 
  Mail, MessageCircle, ChevronDown, Check, ArrowUpRight, Briefcase,
  MessageSquare, FileSpreadsheet, Video, Layout, Cloud, Box
} from 'lucide-react';
import { useGetPackages, useCreateLead } from '@workspace/api-client-react';
import { toast } from 'sonner';

// --- Data Constants ---
const LOGOS = ["Acme Corp", "TechFlow", "Nexus", "GlobalSystems", "Innovate HR", "Vertex"];

const EXPLORE_MODULES = [
  { id: 'payroll', label: 'Payroll', color: 'var(--color-payroll)', 
    features: ['Automated PF, ESI, PT', 'One-click pay slip generation', 'TDS calculation & Form 16', 'Bank integrations'],
    stats: [ { label: 'Time Saved', value: '80%' }, { label: 'Accuracy', value: '99.9%' }, { label: 'Disbursals', value: 'Instant' } ] },
  { id: 'attendance', label: 'Time & Attendance', color: 'var(--color-attendance)', 
    features: ['Biometric & Geo-fencing', 'Shift & Roster Management', 'Overtime calculation', 'Real-time tracking'],
    stats: [ { label: 'Compliance', value: '100%' }, { label: 'Discrepancies', value: '0' }, { label: 'Tracking', value: 'Real-time' } ] },
  { id: 'recruitment', label: 'Recruitment & ATS', color: 'var(--color-recruitment)', 
    features: ['Job board syndication', 'AI resume screening', 'Interview scheduling', 'Offer letter generation'],
    stats: [ { label: 'Time to Hire', value: '-40%' }, { label: 'Quality', value: 'Top 10%' }, { label: 'Sourcing', value: '5x Faster' } ] },
  { id: 'performance', label: 'Performance', color: 'var(--color-performance)', 
    features: ['OKRs & Goal setting', '360° Feedback', 'Continuous check-ins', 'Appraisal cycles'],
    stats: [ { label: 'Engagement', value: '+35%' }, { label: 'Turnover', value: '-15%' }, { label: 'Goal Alignment', value: '100%' } ] },
  { id: 'leave', label: 'Leave', color: 'var(--color-highlight)', 
    features: ['Custom leave policies', 'Multi-level approval workflows', 'Holiday calendar', 'Accrual logic'],
    stats: [ { label: 'Admin Time', value: '-90%' }, { label: 'Self-serve', value: '100%' }, { label: 'Errors', value: '0' } ] },
  { id: 'analytics', label: 'Analytics & Reports', color: 'var(--color-core-hr)', 
    features: ['Headcount & Diversity', 'Turnover analytics', 'Compensation planning', 'Custom report builder'],
    stats: [ { label: 'Insights', value: 'Real-time' }, { label: 'Data accuracy', value: '100%' }, { label: 'Reports', value: '50+' } ] },
  { id: 'learning', label: 'Learning & Development', color: 'var(--color-compliance)', 
    features: ['LMS Integration', 'Skill gap analysis', 'Certification tracking', 'Training budgets'],
    stats: [ { label: 'Completion', value: '85%' }, { label: 'Upskilling', value: 'Continuous' }, { label: 'Compliance', value: '100%' } ] },
  { id: 'hr_admin', label: 'HR Administration', color: 'var(--color-navy)', 
    features: ['Employee self-service', 'Document management', 'Helpdesk ticketing', 'Asset tracking'],
    stats: [ { label: 'Queries', value: '-70%' }, { label: 'Paperless', value: '100%' }, { label: 'SLA', value: '<2hrs' } ] },
];

export default function Home() {
  const { data: packages } = useGetPackages();
  const createLead = useCreateLead();
  const [activeModule, setActiveModule] = useState(EXPLORE_MODULES[0]);
  const [isAnnual, setIsAnnual] = useState(false);
  const [activeTestimonialIdx, setActiveTestimonialIdx] = useState(0);

  const handleContactSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createLead.mutate({
      data: {
        contactName: formData.get('name') as string,
        email: formData.get('email') as string,
        phone: 'Not provided',
        company: formData.get('company') as string,
        notes: formData.get('message') as string,
        entryPoint: 'Contact Form'
      }
    }, {
      onSuccess: () => {
        toast.success("Message sent! Our team will reach out shortly.");
        (e.target as HTMLFormElement).reset();
      },
      onError: () => toast.error("Failed to send message. Please try again.")
    });
  };

  return (
    <AppLayout>
      {/* 2. HERO SECTION */}
      <section className="relative overflow-hidden bg-background pt-24 pb-32">
        <div className="absolute inset-0 bg-dot-pattern opacity-40 pointer-events-none" />
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-gradient-to-br from-blue-100 via-purple-100 to-orange-50 rounded-full blur-[100px] opacity-60 -translate-y-1/2 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-gradient-to-tr from-blue-50 via-teal-50 to-emerald-50 rounded-full blur-[80px] opacity-60 translate-y-1/3 -translate-x-1/4" />
        
        <div className="container relative mx-auto px-4 md:px-6 z-10">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            
            <div className="max-w-2xl">
              <h1 className="font-display text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-foreground mb-6 leading-[1.1]">
                Transform Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-core-hr)] via-[var(--color-compliance)] to-[var(--color-recruitment)]">HR Operations</span> with AI-Powered ERP
              </h1>
              
              <p className="text-lg md:text-xl text-muted-foreground mb-8 leading-relaxed max-w-lg">
                Unify your workforce, automate complex payroll compliance, and drive performance with a platform that adapts to your growth.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center gap-4 mb-8">
                <Link href="/trial" className="w-full sm:w-auto">
                  <Button size="lg" className="h-14 px-8 text-base rounded-full shadow-lg shadow-primary/20 w-full bg-primary hover:bg-primary/90 text-white border-0">
                    Start Free Trial <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </Link>
                <Link href="/demo" className="w-full sm:w-auto">
                  <Button size="lg" variant="outline" className="h-14 px-8 text-base rounded-full border-border bg-white hover:bg-muted w-full">
                    <PlayCircle className="mr-2 w-5 h-5 text-primary" /> Watch Demo
                  </Button>
                </Link>
              </div>
              
              <div className="flex flex-wrap items-center gap-6 text-sm font-medium text-slate-600">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[var(--color-payroll)]" /> SOC 2 Compliant
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[var(--color-payroll)]" /> 99.9% Uptime SLA
                </div>
              </div>
            </div>

            {/* Live Dashboard Mockup */}
            <div className="relative mt-8 lg:mt-0">
              <div className="relative rounded-2xl border border-white/20 bg-white/40 backdrop-blur-xl shadow-2xl p-4 transform rotate-[-2deg] hover:rotate-0 transition-transform duration-500">
                {/* Floating Chip */}
                <div className="absolute -top-6 -right-6 bg-white rounded-xl shadow-xl p-4 flex items-center gap-3 animate-bounce z-20" style={{ animationDuration: '3s' }}>
                  <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                    <ArrowUpRight className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground font-medium">Efficiency</div>
                    <div className="text-lg font-bold text-foreground">+12%</div>
                  </div>
                </div>

                {/* Dashboard Frame */}
                <div className="bg-slate-50 rounded-xl overflow-hidden border border-slate-100 shadow-inner">
                  <div className="h-12 bg-white border-b border-slate-100 flex items-center px-4 gap-4">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-red-400" />
                      <div className="w-3 h-3 rounded-full bg-amber-400" />
                      <div className="w-3 h-3 rounded-full bg-green-400" />
                    </div>
                    <div className="h-6 w-48 bg-slate-100 rounded-md" />
                  </div>
                  <div className="p-4 sm:p-6 grid grid-cols-2 gap-4">
                    <div className="col-span-2 flex flex-col sm:flex-row gap-4">
                      <div className="flex-1 bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                        <div className="text-xs text-slate-500 mb-1">Payroll Processed</div>
                        <div className="text-2xl font-bold text-slate-800">₹42.5M</div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
                          <div className="h-full bg-[var(--color-core-hr)] w-[85%]" />
                        </div>
                      </div>
                      <div className="flex-1 bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                        <div className="text-xs text-slate-500 mb-1">Active Employees</div>
                        <div className="text-2xl font-bold text-slate-800">1,248</div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
                          <div className="h-full bg-[var(--color-performance)] w-[92%]" />
                        </div>
                      </div>
                    </div>
                    <div className="col-span-2 bg-white p-4 rounded-xl border border-slate-100 shadow-sm h-40 flex items-end gap-2 px-6">
                      {/* Animated Chart Bars */}
                      {[40, 70, 45, 90, 65, 85, 100].map((h, i) => (
                        <div key={i} className="flex-1 bg-gradient-to-t from-[var(--color-core-hr)] to-[var(--color-compliance)] rounded-t-sm opacity-80" style={{ height: `${h}%` }} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 3. CLIENT LOGO BAR */}
      <section className="py-10 border-y border-border bg-white overflow-hidden">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm font-medium text-muted-foreground mb-6">Powering HR for 500+ Companies Worldwide</p>
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 opacity-60 grayscale hover:grayscale-0 transition-all duration-500">
            {LOGOS.map((logo, i) => (
              <span key={i} className="font-display font-bold text-xl md:text-2xl text-slate-800">{logo}</span>
            ))}
          </div>
        </div>
      </section>

      {/* 4. QUICK STATS ROW */}
      <section className="py-16 bg-slate-50">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center md:divide-x divide-slate-200">
            <div>
              <div className="font-display text-4xl font-bold text-slate-800 mb-2">500+</div>
              <div className="text-slate-600 font-medium">Companies</div>
            </div>
            <div>
              <div className="font-display text-4xl font-bold text-slate-800 mb-2">100k+</div>
              <div className="text-slate-600 font-medium">Employees Managed</div>
            </div>
            <div>
              <div className="font-display text-4xl font-bold text-slate-800 mb-2">45+</div>
              <div className="text-slate-600 font-medium">Countries Served</div>
            </div>
            <div>
              <div className="font-display text-4xl font-bold text-slate-800 mb-2">99.9%</div>
              <div className="text-slate-600 font-medium">Uptime</div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. MID-PAGE PHOTO/GRADIENT BANNER */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-blue-900 to-indigo-900 aspect-[21/9] md:aspect-[21/7] flex items-center justify-center text-center p-8">
            <div className="absolute inset-0 bg-black/20" />
            <div className="relative z-10">
              <h2 className="font-display text-3xl md:text-5xl font-bold text-white mb-6">Empower your workforce to do their best work</h2>
              <Button size="lg" className="rounded-full bg-white text-indigo-900 hover:bg-slate-100 border-0">
                <PlayCircle className="w-5 h-5 mr-2" /> See How We Do It
              </Button>
            </div>
            {/* Carousel dots placeholder */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-white" />
              <div className="w-2.5 h-2.5 rounded-full bg-white/40" />
              <div className="w-2.5 h-2.5 rounded-full bg-white/40" />
            </div>
            <button className="absolute left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/20">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button className="absolute right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/20">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </section>

      {/* 6. GRADIENT KPI BAND */}
      <section className="py-20 bg-gradient-to-r from-blue-600 via-purple-600 via-pink-500 to-orange-500 text-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 text-center">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20">
              <div className="text-5xl md:text-6xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-br from-white to-white/70 mb-4">₹10B+</div>
              <div className="text-lg font-medium text-white/90">Payroll Processed Monthly</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20 transform md:-translate-y-6">
              <div className="text-5xl md:text-6xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-br from-white to-white/70 mb-4">2.5M+</div>
              <div className="text-lg font-medium text-white/90">Attendance Events Daily</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20">
              <div className="text-5xl md:text-6xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-br from-white to-white/70 mb-4">0</div>
              <div className="text-lg font-medium text-white/90">Compliance Penalties</div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. EVERYTHING YOU NEED TO MANAGE YOUR WORKFORCE */}
      <section className="py-24 bg-slate-50">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="text-sm font-bold tracking-wider text-[var(--color-core-hr)] uppercase mb-4">Complete HR Suite</div>
            <h2 className="font-display text-4xl md:text-5xl font-bold mb-6 text-slate-800">Everything You Need to Manage Your Workforce</h2>
            <p className="text-lg text-slate-600">A unified platform built for speed, accuracy, and employee satisfaction.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {[
              { title: 'Employee Management', icon: Users, color: 'var(--color-core-hr)', bg: 'bg-indigo-50' },
              { title: 'Smart Payroll', icon: Zap, color: 'var(--color-payroll)', bg: 'bg-green-50' },
              { title: 'Time & Attendance', icon: Clock, color: 'var(--color-attendance)', bg: 'bg-red-50' },
              { title: 'Leave Management', icon: FileText, color: 'var(--color-highlight)', bg: 'bg-amber-50' },
              { title: 'Performance & Goals', icon: Star, color: 'var(--color-performance)', bg: 'bg-teal-50' },
              { title: 'Recruitment & ATS', icon: Briefcase, color: 'var(--color-recruitment)', bg: 'bg-orange-50' },
              { title: 'Analytics & Reports', icon: BarChart3, color: 'var(--color-core-hr)', bg: 'bg-blue-50' },
              { title: 'Compliance & Security', icon: ShieldCheck, color: 'var(--color-compliance)', bg: 'bg-purple-50' }
            ].map((mod, i) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition-shadow group cursor-pointer">
                <div className={`w-12 h-12 rounded-xl ${mod.bg} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                  <mod.icon className="w-6 h-6" style={{ color: mod.color }} />
                </div>
                <h3 className="font-display font-semibold text-lg text-slate-800 mb-2">{mod.title}</h3>
                <p className="text-sm text-slate-500">Automate and streamline your daily operations with AI.</p>
              </div>
            ))}
          </div>
          
          <div className="text-center">
            <Link href="/modules" className="inline-flex items-center text-primary font-medium hover:text-primary/80 transition-colors">
              Explore All Modules <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* 8. EXPLORE OUR HRMS MODULES */}
      <section className="py-24 bg-white overflow-hidden">
        <div className="container mx-auto px-4 md:px-6">
          <div className="mb-12">
            <div className="text-sm font-bold tracking-wider text-[var(--color-compliance)] uppercase mb-4">Powered by AI</div>
            <h2 className="font-display text-4xl md:text-5xl font-bold text-slate-800">Explore Our HRMS Modules</h2>
          </div>

          <div className="flex flex-col lg:flex-row gap-12">
            <div className="lg:w-1/3 flex flex-col gap-2">
              {EXPLORE_MODULES.map(mod => (
                <button 
                  key={mod.id}
                  onClick={() => setActiveModule(mod)}
                  className={`text-left px-6 py-4 rounded-xl flex items-center gap-4 transition-all ${
                    activeModule.id === mod.id 
                      ? 'bg-slate-50 shadow-sm border border-slate-200' 
                      : 'hover:bg-slate-50/50 border border-transparent'
                  }`}
                >
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: mod.color }} />
                  <span className={`font-semibold text-lg ${activeModule.id === mod.id ? 'text-slate-900' : 'text-slate-500'}`}>
                    {mod.label}
                  </span>
                </button>
              ))}
            </div>

            <div className="lg:w-2/3">
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 sm:p-8 md:p-12 transition-all duration-500">
                <h3 className="font-display text-3xl font-bold mb-8" style={{ color: activeModule.color }}>
                  {activeModule.label}
                </h3>
                
                <div className="grid md:grid-cols-2 gap-8 md:gap-12">
                  <div>
                    <ul className="space-y-4 mb-8">
                      {activeModule.features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-3">
                          <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0" style={{ color: activeModule.color }} />
                          <span className="text-slate-700 font-medium">{feat}</span>
                        </li>
                      ))}
                    </ul>
                    <Link href={`/modules/${activeModule.id}`}>
                      <Button className="rounded-full text-white border-0" style={{ backgroundColor: activeModule.color }}>
                        Learn More <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </Link>
                  </div>
                  
                  <div className="space-y-4">
                    {activeModule.stats.map((stat, i) => (
                      <div key={i} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap items-center justify-between gap-2">
                        <span className="text-slate-500 font-medium">{stat.label}</span>
                        <span className="font-display font-bold text-2xl" style={{ color: activeModule.color }}>{stat.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9. WHY TEAMS CHOOSE GENIUSPAYHR */}
      <section className="py-24 bg-slate-50">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="text-sm font-bold tracking-wider text-[var(--color-recruitment)] uppercase mb-4">Why Choose Us</div>
            <h2 className="font-display text-4xl md:text-5xl font-bold text-slate-800">Built to Scale With You</h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              { title: 'AI-Powered Automation', desc: 'Eliminate manual data entry and let AI handle the heavy lifting.', color: 'var(--color-core-hr)', icon: Zap },
              { title: 'Save 80% of HR Time', desc: 'Redirect focus from administrative tasks to strategic people initiatives.', color: 'var(--color-payroll)', icon: Clock },
              { title: 'Enterprise-Grade Security', desc: 'Bank-level encryption, SOC 2 compliance, and role-based access.', color: 'var(--color-compliance)', icon: ShieldCheck },
              { title: 'Reduce Costs by 60%', desc: 'Consolidate multiple tools into one unified platform.', color: 'var(--color-recruitment)', icon: BarChart3 },
              { title: 'Built for Every Team Size', desc: 'From 50 to 50,000 employees, our architecture scales seamlessly.', color: 'var(--color-highlight)', icon: Building },
              { title: 'Real-Time Analytics', desc: 'Make data-driven decisions with instant access to workforce metrics.', color: 'var(--color-performance)', icon: Globe },
            ].map((item, i) => (
              <div key={i} className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 opacity-10 rounded-bl-full transform translate-x-1/2 -translate-y-1/2 transition-transform duration-500 group-hover:scale-150" style={{ backgroundColor: item.color }} />
                <div className="w-14 h-14 rounded-2xl mb-6 flex items-center justify-center" style={{ backgroundColor: `${item.color}20`, color: item.color }}>
                  <item.icon className="w-7 h-7" />
                </div>
                <h3 className="font-display text-xl font-bold text-slate-800 mb-3">{item.title}</h3>
                <p className="text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10 & 11. THE GENIUSPAYHR DIFFERENCE + STAT STRIP */}
      <section className="bg-[var(--color-navy)] py-24 text-white overflow-hidden">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-center mb-16">
            <div>
              <h2 className="font-display text-4xl md:text-5xl font-bold mb-6">The GeniusPayHR Difference</h2>
              <p className="text-slate-400 text-lg mb-8 max-w-lg">Unlike legacy systems that take months to deploy and nickel-and-dime you for support, we partner in your success.</p>
              
              <ul className="space-y-5 mb-10">
                {['Zero implementation fees', 'Dedicated account manager', 'Free data migration', 'Unlimited training sessions'].map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center text-green-400 shrink-0">
                      <Check className="w-4 h-4" />
                    </div>
                    <span className="font-medium text-slate-200">{item}</span>
                  </li>
                ))}
              </ul>
              
              <Link href="/demo">
                <Button size="lg" className="rounded-full bg-white text-[var(--color-navy)] hover:bg-slate-200 h-14 px-8 border-0">
                  See It In Action <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
            
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/30 to-purple-500/30 blur-3xl rounded-full" />
              <div className="bg-slate-800 border border-slate-700 rounded-3xl p-6 sm:p-8 relative z-10">
                <div className="flex justify-between items-center pb-6 border-b border-slate-700 mb-6 text-sm font-medium text-slate-400">
                  <span>Feature</span>
                  <div className="flex gap-4 sm:gap-8">
                    <span className="text-white">GeniusPayHR</span>
                    <span className="hidden sm:inline">Legacy ERP</span>
                  </div>
                </div>
                {[
                  { label: 'Setup Time', us: '< 24 hours', them: '3-6 months' },
                  { label: 'UI/UX', us: 'Modern & Intuitive', them: 'Clunky & Dated' },
                  { label: 'Hidden Fees', us: 'None', them: 'High' },
                  { label: 'Updates', us: 'Continuous, Free', them: 'Annual, Paid' }
                ].map((row, i) => (
                  <div key={i} className="flex justify-between items-center py-4 text-sm md:text-base">
                    <span className="text-slate-300 w-1/3">{row.label}</span>
                    <div className="flex gap-4 sm:gap-8 text-right w-2/3 justify-end">
                      <span className="font-semibold text-green-400 w-1/2">{row.us}</span>
                      <span className="text-slate-500 w-1/2 hidden sm:inline">{row.them}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          {/* 11. DIFFERENITIATOR STAT STRIP */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pt-12 border-t border-slate-800 text-center">
            <div>
              <div className="font-display text-4xl font-bold text-[var(--color-core-hr)] mb-2">24/7</div>
              <div className="text-slate-400 text-sm font-medium uppercase tracking-wider">Expert Support</div>
            </div>
            <div>
              <div className="font-display text-4xl font-bold text-[var(--color-compliance)] mb-2">45+</div>
              <div className="text-slate-400 text-sm font-medium uppercase tracking-wider">Countries</div>
            </div>
            <div>
              <div className="font-display text-4xl font-bold text-[var(--color-highlight)] mb-2">4.9/5</div>
              <div className="text-slate-400 text-sm font-medium uppercase tracking-wider">Customer Rating</div>
            </div>
            <div>
              <div className="font-display text-4xl font-bold text-[var(--color-payroll)] mb-2">&lt;24h</div>
              <div className="text-slate-400 text-sm font-medium uppercase tracking-wider">Setup Time</div>
            </div>
          </div>
        </div>
      </section>

      {/* 12. PRICING */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="text-sm font-bold tracking-wider text-blue-600 uppercase mb-4">Simple, Transparent Pricing</div>
            <h2 className="font-display text-4xl md:text-5xl font-bold text-slate-800 mb-8">Choose the right plan for your team</h2>
            
            <div className="inline-flex items-center bg-slate-100 rounded-full p-1 border border-slate-200">
              <button 
                onClick={() => setIsAnnual(false)} 
                className={`px-6 py-2 rounded-full text-sm font-semibold transition-all ${!isAnnual ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}
              >
                Monthly
              </button>
              <button 
                onClick={() => setIsAnnual(true)} 
                className={`px-6 py-2 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${isAnnual ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500'}`}
              >
                Annual <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Save 20%</span>
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto items-center">
            {packages ? packages.slice(0, 3).map((pkg, i) => {
              const isPopular = i === 1;
              const price = isAnnual ? pkg.prices?.annual : pkg.prices?.monthly;
              const isCustom = pkg.tier === 'custom' || !price;
              
              return (
                <div key={pkg.id} className={`relative rounded-3xl bg-white ${isPopular ? 'border-2 border-primary shadow-xl md:-translate-y-4' : 'border border-slate-200 shadow-sm'} p-8`}>
                  {isPopular && (
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-[var(--color-core-hr)] to-[var(--color-compliance)] text-white px-4 py-1 rounded-full text-sm font-bold shadow-lg whitespace-nowrap">
                      Most Popular
                    </div>
                  )}
                  <h3 className="font-display text-2xl font-bold text-slate-800 mb-2">{pkg.name}</h3>
                  <p className="text-slate-500 text-sm mb-6 h-10">{pkg.publicDescription}</p>
                  
                  <div className="mb-8">
                    {isCustom ? (
                      <span className="text-4xl font-display font-bold text-slate-800">Custom</span>
                    ) : (
                      <>
                        <span className="text-4xl font-display font-bold text-slate-800">
                          ₹{price?.toLocaleString('en-IN')}
                        </span>
                        <span className="text-slate-500">/mo</span>
                        {isAnnual && <div className="text-sm text-green-600 font-medium mt-1">Billed annually</div>}
                      </>
                    )}
                  </div>
                  
                  <ul className="space-y-4 mb-8">
                    {pkg.comparisonHighlights?.map((feat, j) => (
                      <li key={j} className="flex items-start gap-3">
                        <CheckCircle2 className={`w-5 h-5 mt-0.5 shrink-0 ${isPopular ? 'text-primary' : 'text-slate-400'}`} />
                        <span className="text-slate-600 text-sm">{feat}</span>
                      </li>
                    ))}
                  </ul>
                  
                  <Link href={isCustom ? '/contact' : `/checkout?packageId=${pkg.id}&cycle=${isAnnual ? 'annual' : 'monthly'}`}>
                    <Button className={`w-full rounded-full h-12 border-0 ${isPopular ? 'bg-primary hover:bg-primary/90 text-white' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'}`}>
                      {isCustom ? 'Contact Sales' : 'Get Started'}
                    </Button>
                  </Link>
                </div>
              );
            }) : (
              // Fallback skeleton
              [1,2,3].map(i => <div key={i} className="h-96 bg-slate-100 rounded-3xl animate-pulse" />)
            )}
          </div>
        </div>
      </section>

      {/* 13. FAQ ACCORDION */}
      <section className="py-24 bg-slate-50">
        <div className="container mx-auto px-4 md:px-6 max-w-3xl">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl md:text-4xl font-bold text-slate-800 mb-4">Frequently Asked Questions</h2>
          </div>
          
          <Accordion type="single" collapsible className="w-full bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm">
            <AccordionItem value="item-1">
              <AccordionTrigger className="text-left font-semibold text-slate-800">Is there a free trial?</AccordionTrigger>
              <AccordionContent className="text-slate-600">
                Yes, we offer a 14-day full-featured free trial. No credit card is required to sign up. You can explore all modules and invite your team members.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-2">
              <AccordionTrigger className="text-left font-semibold text-slate-800">Can I change plans later?</AccordionTrigger>
              <AccordionContent className="text-slate-600">
                Absolutely. You can upgrade or downgrade your plan at any time. Prorated charges or credits will automatically be applied to your account.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-3">
              <AccordionTrigger className="text-left font-semibold text-slate-800">What payment methods do you accept?</AccordionTrigger>
              <AccordionContent className="text-slate-600">
                We accept all major credit cards, UPI, Net Banking, and NEFT/RTGS transfers for Indian customers. We also provide compliant GST invoicing.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-4">
              <AccordionTrigger className="text-left font-semibold text-slate-800">Is my data secure?</AccordionTrigger>
              <AccordionContent className="text-slate-600">
                Security is our top priority. We are SOC 2 Type II compliant, use 256-bit AES encryption, and host all data in highly secure AWS data centers located in India to comply with local regulations.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </section>

      {/* 14. SEAMLESS INTEGRATIONS */}
      <section className="py-24 bg-white border-y border-slate-100">
        <div className="container mx-auto px-4 md:px-6 text-center">
          <div className="text-sm font-bold tracking-wider text-[var(--color-payroll)] uppercase mb-4">Seamless Integrations</div>
          <h2 className="font-display text-4xl font-bold text-slate-800 mb-12">Connects With Your Favorite Tools</h2>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-8 max-w-4xl mx-auto">
            {[
              { icon: MessageSquare, name: "Slack", color: "#E01E5A" },
              { icon: FileSpreadsheet, name: "QuickBooks", color: "#2CA01C" },
              { icon: Video, name: "Zoom", color: "#0B5CFF" },
              { icon: Layout, name: "Microsoft 365", color: "#00A4EF" },
              { icon: Globe, name: "Google Workspace", color: "#4285F4" },
              { icon: Cloud, name: "Salesforce", color: "#00A1E0" },
              { icon: Box, name: "Dropbox", color: "#0061FF" },
              { icon: Zap, name: "Zapier", color: "#FF4A00" },
            ].map((tool, i) => (
              <div key={i} className="flex flex-col items-center gap-3 p-4 sm:p-6 rounded-2xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                <tool.icon size={40} className="sm:w-12 sm:h-12" style={{ color: tool.color }} />
                <span className="font-medium text-slate-600">{tool.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 15. TRUSTED BY INDUSTRY LEADERS */}
      <section className="py-24 bg-slate-50 overflow-hidden">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-16">
            <div className="text-sm font-bold tracking-wider text-[var(--color-core-hr)] uppercase mb-4">Customer Success</div>
            <h2 className="font-display text-4xl md:text-5xl font-bold text-slate-800">Trusted by Industry Leaders</h2>
          </div>

          <div className="max-w-5xl mx-auto">
            <div className="bg-white rounded-3xl p-6 sm:p-8 md:p-12 shadow-xl shadow-slate-200/50 border border-slate-100 relative">
              <div className="absolute top-8 sm:top-12 right-8 sm:right-12 text-7xl sm:text-9xl text-slate-100 font-display leading-none font-black opacity-50">"</div>
              
              <div className="flex gap-1 text-amber-400 mb-8">
                {[1,2,3,4,5].map(i => <Star key={i} className="fill-current w-5 h-5 sm:w-6 sm:h-6" />)}
              </div>
              
              <p className="text-xl sm:text-2xl md:text-3xl text-slate-800 font-medium leading-relaxed mb-12 relative z-10">
                "GeniusPayHR completely transformed how we handle employee management. We're now processing payroll <span className="inline-block px-3 py-1 bg-green-100 text-[var(--color-payroll)] rounded-lg mx-1 -rotate-2 transform font-bold">75% faster</span> and the team loves the self-service portal. We've seen a <span className="inline-block px-3 py-1 bg-purple-100 text-[var(--color-compliance)] rounded-lg mx-1 rotate-2 transform font-bold">3.4x ROI</span> in just the first six months."
              </p>
              
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-indigo-100 flex items-center justify-center text-[var(--color-core-hr)] font-bold text-xl shrink-0">
                  AS
                </div>
                <div>
                  <div className="font-bold text-lg text-slate-800">Anjali Sharma</div>
                  <div className="text-slate-500">VP of HR, TechFlow India</div>
                </div>
              </div>
            </div>
            
            <div className="flex justify-center gap-2 mt-8">
              {[0,1,2].map(i => (
                <button 
                  key={i} 
                  onClick={() => setActiveTestimonialIdx(i)}
                  className={`w-3 h-3 rounded-full transition-all ${activeTestimonialIdx === i ? 'bg-primary w-8' : 'bg-slate-300'}`}
                />
              ))}
            </div>
            
            <div className="flex flex-wrap justify-center items-center gap-8 mt-12 opacity-50 grayscale">
              {LOGOS.slice(0, 4).map((logo, i) => (
                <span key={i} className="font-display font-bold text-xl text-slate-800">{logo}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 16. STAY AHEAD WITH HR INSIGHTS */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex justify-between items-end mb-12">
            <div>
              <div className="text-sm font-bold tracking-wider text-[var(--color-performance)] uppercase mb-4">Resources & Insights</div>
              <h2 className="font-display text-4xl font-bold text-slate-800">Stay Ahead in HR</h2>
            </div>
            <Link href="/resources" className="hidden md:flex items-center text-primary font-medium hover:text-primary/80">
              View All <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { tag: 'Guide', category: 'Payroll', title: 'The 2026 Guide to Indian Payroll Compliance', color: 'from-[var(--color-core-hr)] to-[var(--color-compliance)]', icon: FileText },
              { tag: 'Case Study', category: 'Culture', title: 'How Nexus scaled from 50 to 500 employees', color: 'from-[var(--color-payroll)] to-[var(--color-performance)]', icon: Users },
              { tag: 'Webinar', category: 'Compliance', title: 'Mastering the New Labour Codes', color: 'from-[var(--color-recruitment)] to-[var(--color-attendance)]', icon: Video },
              { tag: 'Report', category: 'AI & Data', title: 'State of Employee Engagement in IT', color: 'from-[var(--color-compliance)] to-pink-500', icon: BarChart3 },
            ].map((article, i) => (
              <div key={i} className="group cursor-pointer">
                <div className={`h-56 rounded-2xl mb-4 bg-gradient-to-br ${article.color} p-6 flex flex-col justify-between transform transition-transform group-hover:-translate-y-2 relative overflow-hidden`}>
                  <div className="absolute inset-0 opacity-20 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSJub25lIi8+CjxjaXJjbGUgY3g9IjEiIGN5PSIxIiByPSIxIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4=')]"></div>
                  <div className="relative z-10 flex justify-between items-start">
                    <span className="inline-block bg-white/20 text-white backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border border-white/30">
                      {article.category}
                    </span>
                    <ArrowUpRight className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <div className="relative z-10 self-end opacity-50 mt-auto">
                     <article.icon className="w-16 h-16 text-white" strokeWidth={1} />
                  </div>
                </div>
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">{article.tag}</div>
                <h3 className="font-bold text-slate-800 text-lg group-hover:text-[var(--color-core-hr)] transition-colors">{article.title}</h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 17. NEWSLETTER SUBSCRIBE BANNER */}
      <section className="py-12 bg-slate-900 border-b border-slate-800">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8 bg-slate-800/50 rounded-3xl p-6 sm:p-8 border border-slate-700">
            <div>
              <h3 className="font-display text-2xl font-bold text-white mb-2">Get HR insights delivered weekly</h3>
              <p className="text-slate-400">Join 10,000+ HR professionals reading our newsletter.</p>
            </div>
            <form className="flex w-full md:w-auto gap-2" onSubmit={(e) => e.preventDefault()}>
              <Input 
                type="email" 
                placeholder="Enter your work email" 
                className="bg-slate-900 border-slate-700 text-white w-full md:w-72 h-12 rounded-full px-6 focus-visible:ring-[var(--color-core-hr)]"
              />
              <Button type="submit" className="h-12 rounded-full px-6 sm:px-8 bg-gradient-to-r from-[var(--color-core-hr)] to-[var(--color-compliance)] hover:opacity-90 text-white border-0 shrink-0">
                Subscribe
              </Button>
            </form>
          </div>
        </div>
      </section>

      {/* 18. FINAL CTA + CONTACT */}
      <section className="py-24 bg-[#0F172A] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-[var(--color-core-hr)]/20 to-transparent pointer-events-none" />
        
        <div className="container mx-auto px-4 md:px-6 relative z-10">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
                Ready to upgrade your HR experience?
              </h2>
              <p className="text-slate-300 text-lg mb-12 max-w-lg">
                Talk to our experts today to see how GeniusPayHR can be configured for your specific needs.
              </p>
              
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-[var(--color-core-hr)] shrink-0">
                    <Phone className="w-6 h-6 text-blue-400" />
                  </div>
                  <div>
                    <div className="text-sm text-slate-400">Call Us (24/7)</div>
                    <div className="text-lg text-white font-medium">+91 1800-123-4567</div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-[var(--color-payroll)] shrink-0">
                    <Mail className="w-6 h-6 text-green-400" />
                  </div>
                  <div>
                    <div className="text-sm text-slate-400">Email Sales</div>
                    <div className="text-lg text-white font-medium">hello@geniuspayhr.com</div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-[var(--color-compliance)] shrink-0">
                    <MessageCircle className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <div className="text-sm text-slate-400">Live Chat</div>
                    <div className="text-lg text-white font-medium">Available right now</div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-3xl p-6 sm:p-8 md:p-10 shadow-2xl">
              <h3 className="font-display text-2xl font-bold text-slate-800 mb-6">Send Us a Message</h3>
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Full Name <span className="text-red-500">*</span></label>
                  <Input name="name" required placeholder="John Doe" className="h-12 bg-slate-50" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Work Email <span className="text-red-500">*</span></label>
                  <Input type="email" name="email" required placeholder="john@company.com" className="h-12 bg-slate-50" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Company Name</label>
                  <Input name="company" placeholder="Acme Corp" className="h-12 bg-slate-50" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Message <span className="text-red-500">*</span></label>
                  <Textarea name="message" required placeholder="How can we help you?" className="min-h-[120px] bg-slate-50 resize-none" />
                </div>
                <Button type="submit" disabled={createLead.isPending} className="w-full h-14 rounded-full text-lg mt-4 bg-primary hover:bg-primary/90 text-white border-0">
                  {createLead.isPending ? 'Sending...' : 'Send Message'} <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </AppLayout>
  );
}