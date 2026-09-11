import { AppLayout } from '@/components/layout/AppLayout';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { Link } from 'wouter';
import { useState } from 'react';
import { ArrowRight, PlayCircle, ShieldCheck, Clock, Users, Building, Globe, Zap, BarChart3, FileText, Star, Phone, Mail, MessageCircle, Check, ArrowUpRight, Briefcase, MessageSquare, FileSpreadsheet, Video, Layout, Cloud, Box } from 'lucide-react';
import { useGetPackages, useCreateLead } from '@workspace/api-client-react';
import { toast } from 'sonner';
import { HOME_CONTENT, EXPLORE_MODULES, LOGOS } from '@/data/homeContent';

export default function HomeHuman() {
  const { data: packages } = useGetPackages();
  const createLead = useCreateLead();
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
      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-24 pb-32">
        <div className="container relative mx-auto px-4 md:px-6 z-10 flex flex-col lg:flex-row items-center gap-12 lg:gap-8">
          <div className="flex-1 text-left">
            <h1 className="font-display text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-foreground mb-8 leading-tight animate-in fade-in slide-in-from-bottom-8 duration-1000">
              {HOME_CONTENT.hero.titlePrefix} <br className="hidden lg:block"/>
              <span className="italic font-light text-primary">{HOME_CONTENT.hero.titleHighlight}</span> <br className="hidden lg:block"/> {HOME_CONTENT.hero.titleSuffix}
            </h1>

            <p className="text-xl md:text-2xl text-muted-foreground mb-12 leading-relaxed max-w-2xl font-sans font-light animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200">
              {HOME_CONTENT.hero.subtitle}
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-6 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300">
              <Button asChild size="lg" className="h-16 px-10 text-lg rounded-2xl bg-primary hover:bg-primary/90 hover:scale-105 text-primary-foreground border-0 transition-all duration-300 w-full sm:w-auto shadow-xl shadow-primary/20">
                <Link href="/trial">
                  Start Free Trial
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-16 px-10 text-lg rounded-2xl border-primary text-primary hover:bg-primary/5 w-full sm:w-auto transition-colors duration-300">
                <Link href="/demo">
                  <PlayCircle className="mr-3 w-5 h-5" /> See it in action
                </Link>
              </Button>
            </div>
            <div className="mt-8 text-sm text-muted-foreground font-sans tracking-wide uppercase animate-in fade-in duration-1000 delay-500">No credit card required • Cancel anytime</div>
          </div>

          <div className="flex-1 w-full max-w-2xl lg:max-w-none relative animate-in fade-in slide-in-from-right-12 duration-1000 delay-500">
             <div className="aspect-[4/3] rounded-3xl overflow-hidden relative shadow-2xl group border-8 border-white/50">
                 <img
                   src="/assets/human-india-hero.webp"
                   alt="Indian HR leader collaborating with colleagues around a laptop"
                   width="1024"
                   height="1024"
                   fetchPriority="high"
                   decoding="async"
                   className="object-cover object-center w-full h-full transform transition-transform duration-1000 group-hover:scale-105"
                 />
                <div className="absolute inset-0 bg-gradient-to-tr from-primary/30 to-transparent mix-blend-multiply transition-opacity duration-700 group-hover:opacity-75"></div>
                <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[var(--color-navy)]/80 to-transparent"></div>

                <div className="absolute bottom-6 left-6 right-6 flex flex-col sm:flex-row justify-between items-end gap-4">
                  <div className="bg-white/95 backdrop-blur-md p-5 rounded-2xl shadow-xl max-w-[280px] transform translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 delay-100">
                    <p className="text-xs font-bold text-primary uppercase tracking-widest mb-1">Impact</p>
                    <p className="font-display text-lg text-foreground leading-snug">"80% less time on manual data entry."</p>
                  </div>
                  <div className="bg-white/95 backdrop-blur-md px-5 py-4 rounded-2xl shadow-xl flex gap-4 transform translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 delay-200">
                    <div>
                      <div className="text-muted-foreground text-xs font-sans uppercase tracking-wider">Payroll Accuracy</div>
                      <div className="font-display text-3xl font-bold text-[var(--color-payroll)]">99.9%</div>
                    </div>
                  </div>
                </div>
             </div>

             {/* Decorative blob behind image */}
             <div className="absolute -inset-4 bg-gradient-to-br from-primary/20 to-[var(--color-highlight)]/20 blur-3xl -z-10 rounded-[3rem]"></div>
          </div>
        </div>
      </section>

      {/* CLIENT LOGO BAR */}
      <section className="py-12 border-y border-border bg-white/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm font-sans font-medium text-muted-foreground mb-8 tracking-widest uppercase">{HOME_CONTENT.logos.kicker}</p>
          <div className="flex flex-wrap justify-center items-center gap-12 md:gap-24 opacity-70 grayscale transition-all duration-500 hover:grayscale-0">
            {LOGOS.map((logo, i) => (
              <span key={i} className="font-display font-semibold text-2xl text-[var(--color-navy)]">{logo}</span>
            ))}
          </div>
        </div>
      </section>

      {/* QUICK STATS ROW */}
      <section className="py-20">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center divide-x divide-border">
            {HOME_CONTENT.stats.map((stat, i) => (
              <div key={i} className="px-4 transform transition-transform hover:-translate-y-2 duration-300">
                <div className="font-display text-4xl lg:text-5xl font-bold text-[var(--color-core-hr)] mb-3">{stat.value}</div>
                <div className="text-muted-foreground font-medium uppercase tracking-wider text-sm">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* EVERYTHING YOU NEED */}
      <section className="py-32 bg-white rounded-[3rem] shadow-sm mx-4 md:mx-8 my-12 border border-border">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid lg:grid-cols-12 gap-16 items-start">
            <div className="lg:col-span-5 sticky top-32">
              <div className="text-sm font-bold tracking-wider text-primary uppercase mb-4">{HOME_CONTENT.everythingYouNeed.kicker}</div>
              <h2 className="font-display text-4xl md:text-5xl font-bold mb-6 text-foreground leading-tight">{HOME_CONTENT.everythingYouNeed.title}</h2>
              <p className="text-lg text-muted-foreground mb-10 font-sans font-light leading-relaxed">{HOME_CONTENT.everythingYouNeed.subtitle}</p>

              <div className="aspect-[4/3] rounded-3xl overflow-hidden mb-8 shadow-lg border-4 border-white">
                  <img
                    src="/assets/human-india-meeting.webp"
                    alt="Indian colleagues reviewing an HR dashboard during a team meeting"
                    width="1024"
                    height="1024"
                    loading="lazy"
                    decoding="async"
                    className="object-cover object-center w-full h-full transform hover:scale-105 transition-transform duration-700"
                  />
              </div>

              <Button asChild className="rounded-xl bg-[var(--color-navy)] text-white hover:bg-[var(--color-navy)]/90 h-14 px-8 font-sans text-base shadow-lg transition-transform hover:-translate-y-1">
                <Link href="/modules">
                  Explore Features <ArrowRight className="w-5 h-5 ml-2" />
                </Link>
              </Button>
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-6">
              {HOME_CONTENT.everythingYouNeed.modules.map((mod, i) => (
                <div key={i} className="group bg-card rounded-3xl p-8 border border-border hover:shadow-xl hover:border-transparent transition-all duration-500 hover:-translate-y-1 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 opacity-0 group-hover:opacity-5 transition-opacity duration-500 rounded-bl-full transform translate-x-1/2 -translate-y-1/2" style={{ backgroundColor: mod.color }} />
                  <div className="mb-6 inline-flex p-4 rounded-2xl transition-colors duration-300" style={{ backgroundColor: `${mod.color}15`, color: mod.color }}>
                    <mod.icon className="w-8 h-8" strokeWidth={1.5} />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-foreground mb-3 group-hover:text-[var(--color-navy)] transition-colors">{mod.title}</h3>
                  <p className="text-muted-foreground font-sans font-light leading-relaxed group-hover:text-foreground/80 transition-colors">Automate and streamline your daily operations with intelligent tools.</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* MID-PAGE PHOTO/STORY BANNER */}
      <section className="py-16">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid md:grid-cols-2 gap-0 rounded-[2.5rem] overflow-hidden shadow-2xl border border-border group">
            <div className="bg-[var(--color-navy)] p-12 md:p-20 flex flex-col justify-center relative overflow-hidden">
              <div className="absolute inset-0 opacity-20 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSJub25lIi8+CjxjaXJjbGUgY3g9IjEiIGN5PSIxIiByPSIxIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4=')]"></div>
              <h2 className="font-display text-4xl md:text-5xl font-bold text-white mb-6 leading-tight relative z-10">{HOME_CONTENT.banner.title}</h2>
              <p className="text-lg text-white/80 font-sans font-light leading-relaxed mb-10 relative z-10">{HOME_CONTENT.everythingYouNeed.subtitle}</p>
              <Button variant="outline" className="rounded-xl border-white/30 text-white hover:bg-white hover:text-[var(--color-navy)] h-14 px-8 self-start font-sans text-base transition-all duration-300 relative z-10">
                Read our story
              </Button>
            </div>
            <div className="relative aspect-square md:aspect-auto overflow-hidden">
                <img
                  src="/assets/human-india-culture.webp"
                  alt="Indian coworkers sharing a relaxed moment in a bright office"
                  width="1024"
                  height="1024"
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover object-center transform transition-transform duration-1000 group-hover:scale-105"
                />
               <div className="absolute inset-0 bg-gradient-to-r from-[var(--color-navy)]/40 to-transparent"></div>
            </div>
          </div>
        </div>
      </section>

      {/* GRADIENT KPI BAND - Adjusted for Human Theme */}
      <section className="py-24 bg-gradient-to-r from-[var(--color-highlight)] via-primary to-[var(--color-core-hr)] text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSJub25lIi8+CjxjaXJjbGUgY3g9IjEiIGN5PSIxIiByPSIxIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4=')] opacity-20 mix-blend-overlay"></div>
        <div className="container relative mx-auto px-4 md:px-6 z-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 text-center">
            {HOME_CONTENT.kpi.map((kpi, i) => (
              <div key={i} className="bg-white/10 backdrop-blur-md rounded-3xl p-10 border border-white/20 transform transition-transform hover:-translate-y-2 duration-500 shadow-2xl">
                <div className="text-5xl md:text-6xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-br from-white to-white/70 mb-4">{kpi.value}</div>
                <div className="text-lg font-medium text-white/90 uppercase tracking-widest">{kpi.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MODULES DEEP DIVE */}
      <section className="py-32">
        <div className="container mx-auto px-4 md:px-6 max-w-5xl">
          <div className="text-center mb-20">
            <div className="text-sm font-bold tracking-wider text-primary uppercase mb-4">{HOME_CONTENT.explore.kicker}</div>
            <h2 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-6">{HOME_CONTENT.explore.title}</h2>
          </div>

          <div className="flex flex-col gap-8">
            {EXPLORE_MODULES.map((mod, index) => (
              <div key={mod.id} className="bg-white rounded-3xl p-8 md:p-10 border border-border shadow-sm hover:shadow-xl transition-all duration-500 group relative overflow-hidden">
                <div className="absolute right-0 top-0 w-1/3 h-full opacity-5 bg-gradient-to-l from-current to-transparent pointer-events-none" style={{ color: mod.color }}></div>

                <div className="grid md:grid-cols-3 gap-8 items-center relative z-10">
                  <div className="flex flex-col items-start gap-4">
                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-2 shadow-inner" style={{ backgroundColor: `${mod.color}15`, color: mod.color }}>
                       <span className="font-display text-2xl font-bold">0{index + 1}</span>
                    </div>
                    <h3 className="font-display text-3xl font-bold text-foreground group-hover:text-[var(--color-navy)] transition-colors duration-300">
                      {mod.label}
                    </h3>
                  </div>

                  <div className="md:col-span-2">
                    <ul className="grid sm:grid-cols-2 gap-4 mb-8">
                      {mod.features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-3 text-muted-foreground font-sans text-lg">
                          <Check className="w-5 h-5 mt-0.5 shrink-0" style={{ color: mod.color }} />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex gap-10 pt-6 border-t border-border/60">
                      {mod.stats.map((stat, i) => (
                         <div key={i}>
                           <div className="text-2xl font-display font-bold text-foreground mb-1">{stat.value}</div>
                           <div className="text-xs font-sans text-muted-foreground tracking-widest uppercase">{stat.label}</div>
                         </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING PREVIEW */}
      <section className="py-32 bg-white border-y border-border">
        <div className="container mx-auto px-4 md:px-6 max-w-5xl text-center">
          <div className="text-sm font-bold tracking-wider text-primary uppercase mb-4">{HOME_CONTENT.pricing.kicker}</div>
          <h2 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-16">{HOME_CONTENT.pricing.title}</h2>

          <div className="grid md:grid-cols-3 gap-8 text-left">
            {packages?.filter(p => p.isPubliclyListed).slice(0, 3).map((pkg, i) => (
              <div key={pkg.id} className={`bg-card rounded-3xl p-10 border transition-all duration-500 ${i === 1 ? 'border-primary shadow-2xl scale-105 relative z-10' : 'border-border shadow-md hover:shadow-xl hover:-translate-y-1'}`}>
                {i === 1 && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-bold uppercase tracking-widest py-1.5 px-4 rounded-full">
                    Most Popular
                  </div>
                )}
                <h3 className="font-display text-2xl font-bold text-foreground mb-2">{pkg.name}</h3>
                <p className="text-muted-foreground font-sans font-light mb-8 h-12">{pkg.publicDescription}</p>
                <div className="mb-8 pb-8 border-b border-border">
                  <span className="text-5xl font-display font-bold text-foreground">
                    ₹{pkg.prices.monthly}
                  </span>
                  <span className="text-muted-foreground font-sans">/mo</span>
                </div>
                <ul className="space-y-4 mb-10">
                  {pkg.comparisonHighlights.slice(0, 4).map((h, j) => (
                    <li key={j} className="flex items-start gap-3 text-muted-foreground font-sans">
                      <Check className={`w-5 h-5 shrink-0 ${i === 1 ? 'text-primary' : 'text-[var(--color-payroll)]'}`} strokeWidth={2} /> {h}
                    </li>
                  ))}
                </ul>
                <Button asChild className={`w-full rounded-xl h-14 font-sans text-base font-bold transition-all ${i === 1 ? 'bg-primary hover:bg-primary/90 text-white shadow-lg' : 'bg-muted hover:bg-border text-foreground'}`}>
                  <Link href="/trial">
                    Start Free Trial
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="py-32">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <div className="text-sm font-bold tracking-wider text-[var(--color-recruitment)] uppercase mb-4">{HOME_CONTENT.whyChooseUs.kicker}</div>
            <h2 className="font-display text-4xl md:text-5xl font-bold text-foreground">{HOME_CONTENT.whyChooseUs.title}</h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {HOME_CONTENT.whyChooseUs.items.map((item, i) => (
              <div key={i} className="bg-white rounded-[2rem] p-10 shadow-sm border border-border relative overflow-hidden group hover:shadow-xl transition-all duration-500 hover:-translate-y-2">
                <div className="absolute top-0 right-0 w-48 h-48 opacity-5 rounded-bl-full transform translate-x-1/2 -translate-y-1/2 transition-transform duration-700 group-hover:scale-[2]" style={{ backgroundColor: item.color }} />
                <div className="w-16 h-16 rounded-2xl mb-8 flex items-center justify-center transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3" style={{ backgroundColor: `${item.color}15`, color: item.color }}>
                  <item.icon className="w-8 h-8" />
                </div>
                <h3 className="font-display text-2xl font-bold text-foreground mb-4">{item.title}</h3>
                <p className="text-muted-foreground leading-relaxed text-lg">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* THE GENIUSPAYHR DIFFERENCE + STAT STRIP */}
      <section className="bg-[var(--color-navy)] py-32 text-white overflow-hidden rounded-[3rem] mx-4 md:mx-8 mb-12 shadow-2xl relative">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSJub25lIi8+CjxjaXJjbGUgY3g9IjEiIGN5PSIxIiByPSIxIiBmaWxsPSIjZmZmIiBmaWxsLW9wYWNpdHk9IjAuMDUiLz4KPC9zdmc+')] mix-blend-overlay"></div>
        <div className="container relative mx-auto px-4 md:px-6 z-10">
          <div className="grid lg:grid-cols-2 gap-16 items-center mb-20">
            <div>
              <div className="text-sm font-bold tracking-widest text-[var(--color-highlight)] uppercase mb-4">Partner in Success</div>
              <h2 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">The GeniusPayHR Difference</h2>
              <p className="text-white/70 text-xl mb-10 max-w-lg font-light leading-relaxed">Unlike legacy systems that take months to deploy and charge for basic support, we partner in your success from day one.</p>

              <ul className="space-y-6 mb-12">
                {['Zero implementation fees', 'Dedicated account manager', 'Free data migration', 'Unlimited training sessions'].map((item, i) => (
                  <li key={i} className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded-full bg-[var(--color-payroll)]/20 flex items-center justify-center text-[var(--color-payroll)] shrink-0">
                      <Check className="w-5 h-5" />
                    </div>
                    <span className="text-lg font-medium text-white/90">{item}</span>
                  </li>
                ))}
              </ul>

              <Button asChild size="lg" className="rounded-xl bg-white text-[var(--color-navy)] hover:bg-white/90 h-16 px-10 text-lg font-bold shadow-xl shadow-white/10 hover:scale-105 transition-transform">
                <Link href="/demo">
                  See It In Action <ArrowRight className="w-5 h-5 ml-2" />
                </Link>
              </Button>
            </div>

            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-primary/30 to-[var(--color-highlight)]/30 blur-[100px] rounded-full" />
              <div className="bg-white/5 border border-white/10 backdrop-blur-xl rounded-[2.5rem] p-8 sm:p-10 relative z-10 shadow-2xl">
                <div className="flex justify-between items-center pb-6 border-b border-white/10 mb-8 text-sm font-bold text-white/50 uppercase tracking-widest">
                  <span>Feature</span>
                  <div className="flex gap-4 sm:gap-12">
                    <span className="text-white">GeniusPayHR</span>
                    <span className="hidden sm:inline">Legacy ERP</span>
                  </div>
                </div>
                {[
                  { label: 'Setup Time', us: '< 24 hours', them: '3-6 months' },
                  { label: 'User Interface', us: 'Modern & Fast', them: 'Clunky & Dated' },
                  { label: 'Hidden Fees', us: 'None', them: 'High' },
                  { label: 'Updates', us: 'Continuous, Free', them: 'Annual, Paid' }
                ].map((row, i) => (
                  <div key={i} className="flex justify-between items-center py-5 text-base md:text-lg border-b border-white/5 last:border-0">
                    <span className="text-white/70 w-1/3 font-medium">{row.label}</span>
                    <div className="flex gap-4 sm:gap-12 text-right w-2/3 justify-end items-center">
                      <span className="font-bold text-[var(--color-highlight)] w-1/2">{row.us}</span>
                      <span className="text-white/30 w-1/2 hidden sm:inline text-sm">{row.them}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pt-16 border-t border-white/10 text-center">
            <div>
              <div className="font-display text-5xl font-bold text-[var(--color-highlight)] mb-3">24/7</div>
              <div className="text-white/50 text-sm font-bold uppercase tracking-widest">Expert Support</div>
            </div>
            <div>
              <div className="font-display text-5xl font-bold text-primary mb-3">45+</div>
              <div className="text-white/50 text-sm font-bold uppercase tracking-widest">Countries</div>
            </div>
            <div>
              <div className="font-display text-5xl font-bold text-[var(--color-core-hr)] mb-3">4.9/5</div>
              <div className="text-white/50 text-sm font-bold uppercase tracking-widest">Customer Rating</div>
            </div>
            <div>
              <div className="font-display text-5xl font-bold text-[var(--color-payroll)] mb-3">&lt;24h</div>
              <div className="text-white/50 text-sm font-bold uppercase tracking-widest">Setup Time</div>
            </div>
          </div>
        </div>
      </section>

      {/* SEAMLESS INTEGRATIONS */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-4 md:px-6 text-center">
          <div className="text-sm font-bold tracking-wider text-[var(--color-payroll)] uppercase mb-4">Seamless Integrations</div>
          <h2 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-16">Connects With Your Favorite Tools</h2>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-5xl mx-auto">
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
              <div key={i} className="flex flex-col items-center gap-4 p-8 rounded-3xl hover:bg-card transition-all duration-300 border border-transparent hover:border-border hover:shadow-lg group">
                <div className="w-16 h-16 rounded-2xl bg-white shadow-sm border border-border flex items-center justify-center transform group-hover:scale-110 transition-transform duration-300">
                  <tool.icon size={32} style={{ color: tool.color }} />
                </div>
                <span className="font-medium text-muted-foreground group-hover:text-foreground">{tool.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TRUSTED BY INDUSTRY LEADERS */}
      <section className="py-32 bg-card relative overflow-hidden">
        <div className="absolute right-0 top-0 w-1/2 h-full bg-gradient-to-l from-primary/5 to-transparent pointer-events-none"></div>
        <div className="container mx-auto px-4 md:px-6 relative z-10">
          <div className="text-center mb-16">
            <div className="text-sm font-bold tracking-wider text-[var(--color-core-hr)] uppercase mb-4">Customer Success</div>
            <h2 className="font-display text-4xl md:text-5xl font-bold text-foreground">Trusted by Industry Leaders</h2>
          </div>

          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-[3rem] p-10 sm:p-16 shadow-2xl border border-border relative">
              <div className="absolute top-10 right-10 text-8xl text-primary/10 font-display leading-none font-black">"</div>

              <div className="flex gap-1 text-[var(--color-highlight)] mb-10">
                {[1,2,3,4,5].map(i => <Star key={i} className="fill-current w-6 h-6" />)}
              </div>

              <p className="text-2xl md:text-4xl text-foreground font-medium leading-relaxed mb-12 relative z-10 font-display">
                "GeniusPayHR completely transformed how we handle employee management. We're now processing payroll <span className="inline-block px-3 py-1 bg-green-100 text-[var(--color-payroll)] rounded-lg mx-1 -rotate-2 transform font-bold">75% faster</span> and our team loves the self-service portal. We've seen a <span className="inline-block px-3 py-1 bg-orange-100 text-primary rounded-lg mx-1 rotate-2 transform font-bold">3.4x ROI</span> in just six months."
              </p>

              <div className="flex items-center gap-6 pt-8 border-t border-border/50">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl shrink-0">
                  AS
                </div>
                <div>
                  <div className="font-bold text-xl text-foreground">Anjali Sharma</div>
                  <div className="text-muted-foreground">VP of HR, TechFlow India</div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center items-center gap-12 mt-16 opacity-50 grayscale transition-all duration-500 hover:grayscale-0 hover:opacity-100">
              {LOGOS.slice(0, 4).map((logo, i) => (
                <span key={i} className="font-display font-bold text-2xl text-[var(--color-navy)]">{logo}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* STAY AHEAD WITH HR INSIGHTS */}
      <section className="py-32 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row justify-between items-end gap-6 mb-16">
            <div>
              <div className="text-sm font-bold tracking-wider text-[var(--color-performance)] uppercase mb-4">Resources & Insights</div>
              <h2 className="font-display text-4xl md:text-5xl font-bold text-foreground">Stay Ahead in HR</h2>
            </div>
            <Link href="/resources" className="inline-flex items-center text-primary font-bold hover:text-primary/80 transition-colors">
              View All Resources <ArrowRight className="w-5 h-5 ml-2" />
            </Link>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { tag: 'Guide', category: 'Payroll', title: 'The 2026 Guide to Indian Payroll Compliance', color: 'from-[var(--color-core-hr)] to-[var(--color-compliance)]', icon: FileText },
              { tag: 'Case Study', category: 'Culture', title: 'How Nexus scaled from 50 to 500 employees', color: 'from-[var(--color-payroll)] to-[var(--color-performance)]', icon: Users },
              { tag: 'Webinar', category: 'Compliance', title: 'Mastering the New Labour Codes', color: 'from-[var(--color-recruitment)] to-primary', icon: Video },
              { tag: 'Report', category: 'AI & Data', title: 'State of Employee Engagement in IT', color: 'from-[var(--color-highlight)] to-amber-600', icon: BarChart3 },
            ].map((article, i) => (
              <div key={i} className="group cursor-pointer">
                <div className={`h-64 rounded-3xl mb-6 bg-gradient-to-br ${article.color} p-8 flex flex-col justify-between transform transition-all duration-500 group-hover:-translate-y-2 group-hover:shadow-2xl relative overflow-hidden`}>
                  <div className="absolute inset-0 opacity-20 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSJub25lIi8+CjxjaXJjbGUgY3g9IjEiIGN5PSIxIiByPSIxIiBmaWxsPSJ3aGl0ZSIvPgo8L3N2Zz4=')]"></div>
                  <div className="relative z-10 flex justify-between items-start">
                    <span className="inline-block bg-white/20 text-white backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest border border-white/30">
                      {article.category}
                    </span>
                    <ArrowUpRight className="w-6 h-6 text-white opacity-0 transform translate-x-4 -translate-y-4 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500" />
                  </div>
                  <div className="relative z-10 self-end opacity-50 mt-auto transform group-hover:scale-110 transition-transform duration-500">
                     <article.icon className="w-20 h-20 text-white" strokeWidth={1} />
                  </div>
                </div>
                <div className="text-sm font-bold text-primary uppercase tracking-widest mb-3">{article.tag}</div>
                <h3 className="font-display text-xl font-bold text-foreground group-hover:text-primary transition-colors leading-snug">{article.title}</h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA & CONTACT FORM */}
      <section className="py-32 bg-card border-t border-border relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSJub25lIi8+CjxjaXJjbGUgY3g9IjEiIGN5PSIxIiByPSIxIiBmaWxsPSIjY2NjIiBmaWxsLW9wYWNpdHk9IjAuMSIvPgo8L3N2Zz4=')] opacity-50 mix-blend-multiply pointer-events-none"></div>
        <div className="container relative mx-auto px-4 md:px-6 z-10">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="bg-[var(--color-navy)] p-12 sm:p-16 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-primary/20 blur-[100px] rounded-full transform translate-x-1/2 -translate-y-1/2"></div>

              <h2 className="font-display text-4xl md:text-5xl font-bold text-white mb-6 leading-tight relative z-10">
                Ready to upgrade your HR experience?
              </h2>
              <p className="text-white/80 text-xl mb-12 max-w-lg font-light relative z-10">
                Talk to our experts today to see how GeniusPayHR can be configured for your specific needs.
              </p>

              <div className="space-y-8 relative z-10">
                <div className="flex items-center gap-6 group">
                  <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-[var(--color-highlight)] shrink-0 group-hover:bg-white/20 transition-colors">
                    <Phone className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white/50 uppercase tracking-widest mb-1">Call Us (24/7)</div>
                    <div className="text-xl text-white font-medium">+91 1800-123-4567</div>
                  </div>
                </div>
                <div className="flex items-center gap-6 group">
                  <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-[var(--color-payroll)] shrink-0 group-hover:bg-white/20 transition-colors">
                    <Mail className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white/50 uppercase tracking-widest mb-1">Email Sales</div>
                    <div className="text-xl text-white font-medium">hello@geniuspayhr.com</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-[3rem] p-10 sm:p-12 md:p-16 shadow-xl border border-border">
              <h3 className="font-display text-3xl font-bold text-foreground mb-8">Send Us a Message</h3>
              <form onSubmit={handleContactSubmit} className="space-y-6">
                <div className="space-y-3">
                  <label className="text-sm font-bold text-slate-700 uppercase tracking-wide">Full Name <span className="text-red-500">*</span></label>
                  <Input name="name" required placeholder="John Doe" className="h-14 bg-muted/50 border-transparent focus:border-primary rounded-xl text-lg" />
                </div>
                <div className="space-y-3">
                  <label className="text-sm font-bold text-slate-700 uppercase tracking-wide">Work Email <span className="text-red-500">*</span></label>
                  <Input type="email" name="email" required placeholder="john@company.com" className="h-14 bg-muted/50 border-transparent focus:border-primary rounded-xl text-lg" />
                </div>
                <div className="space-y-3">
                  <label className="text-sm font-bold text-slate-700 uppercase tracking-wide">Company Name</label>
                  <Input name="company" placeholder="Acme Corp" className="h-14 bg-muted/50 border-transparent focus:border-primary rounded-xl text-lg" />
                </div>
                <div className="space-y-3">
                  <label className="text-sm font-bold text-slate-700 uppercase tracking-wide">Message <span className="text-red-500">*</span></label>
                  <Textarea name="message" required placeholder="How can we help you?" className="min-h-[150px] bg-muted/50 border-transparent focus:border-primary rounded-xl text-lg resize-none p-4" />
                </div>
                <Button type="submit" disabled={createLead.isPending} className="w-full h-16 rounded-xl text-lg font-bold mt-4 bg-[var(--color-navy)] hover:bg-[var(--color-navy)]/90 text-white shadow-lg transition-transform hover:-translate-y-1">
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
