import { useTheme } from '@/components/ThemeProvider';
import { Sparkles, Users, LayoutTemplate, ArrowRight } from 'lucide-react';
import { useLocation } from 'wouter';
import { trackAnalyticsEvent } from '@/lib/tracking';

export default function ThemeChooser() {
  const { setTheme } = useTheme();
  const [_, setLocation] = useLocation();

  const handleSelect = (theme: 'prism' | 'kaleido' | 'human', path: string) => {
    trackAnalyticsEvent('theme_selected', {
      variant: theme,
      location: 'theme_chooser',
    });
    setTheme(theme);
    setLocation(path);
  };

  const cardKeyHandler = (event: React.KeyboardEvent, theme: 'prism' | 'kaleido' | 'human', path: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleSelect(theme, path);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-slate-950 flex flex-col font-sans relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-blue-500/20 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/3 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-purple-500/20 rounded-full blur-[100px] translate-y-1/3 -translate-x-1/4 pointer-events-none" />

      <div className="flex-1 container mx-auto px-4 py-20 flex flex-col justify-center relative z-10">
        <div className="text-center mb-16 max-w-2xl mx-auto">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-white/10 text-white font-display font-bold text-2xl mb-8 backdrop-blur-md border border-white/20">
            G
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-white mb-6 tracking-tight">
            Choose Your Experience
          </h1>
          <p className="text-slate-400 text-lg md:text-xl">
            Select a design direction for the GeniusPayHR website to explore different aesthetic treatments of the same core product.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto w-full">
          {/* Prism Core */}
          <div role="button" tabIndex={0} aria-label="Explore Prism Core theme" className="group relative bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-8 rounded-3xl hover:bg-slate-800/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 transition-all duration-500 flex flex-col items-start cursor-pointer hover:-translate-y-2 hover:shadow-2xl hover:shadow-blue-900/20" onClick={() => handleSelect('prism', '/prism')} onKeyDown={(event) => cardKeyHandler(event, 'prism', '/prism')}>
            <div className="w-14 h-14 rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center mb-8 border border-blue-500/30">
              <LayoutTemplate className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-display font-bold text-white mb-3 group-hover:text-blue-400 transition-colors">Prism Core</h2>
            <p className="text-slate-400 mb-8 flex-1 leading-relaxed">
              The original design. Clean, structured SaaS aesthetic with blue and slate tones, subtle dot patterns, and enterprise-grade reliability.
            </p>
            <span className="text-white group-hover:text-blue-400 flex items-center gap-2 group-hover:gap-3 transition-all font-medium">
              Explore Theme <ArrowRight className="w-4 h-4" />
            </span>
          </div>

          {/* Kaleido Bloom */}
          <div role="button" tabIndex={0} aria-label="Explore Kaleido Bloom theme" className="group relative bg-slate-900/50 backdrop-blur-xl border-2 border-pink-500/70 p-8 rounded-3xl hover:bg-slate-800/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 transition-all duration-500 flex flex-col items-start cursor-pointer hover:-translate-y-2 hover:shadow-2xl hover:shadow-pink-900/20" onClick={() => handleSelect('kaleido', '/kaleido')} onKeyDown={(event) => cardKeyHandler(event, 'kaleido', '/kaleido')}>
            <div className="absolute inset-0 bg-gradient-to-br from-pink-500/5 to-purple-500/5 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="w-14 h-14 rounded-2xl bg-pink-500/20 text-pink-400 flex items-center justify-center mb-8 border border-pink-500/30 relative z-10">
              <Sparkles className="w-7 h-7" />
            </div>
            <span className="relative z-10 rounded-full bg-pink-500 px-3 py-1 text-xs font-bold text-white mb-3">Primary experience</span>
            <h2 className="text-2xl font-display font-bold text-white mb-3 group-hover:text-pink-400 transition-colors relative z-10">Kaleido Bloom</h2>
            <p className="text-slate-400 mb-8 flex-1 leading-relaxed relative z-10">
              Vibrant, colorful, and engaging. Bold gradients, expressive typography, and high-energy motion that feels modern and alive.
            </p>
            <span className="text-white group-hover:text-pink-400 flex items-center gap-2 group-hover:gap-3 transition-all relative z-10 font-medium">
              Explore Theme <ArrowRight className="w-4 h-4" />
            </span>
          </div>

          {/* Human Stories */}
          <div role="button" tabIndex={0} aria-label="Explore Human Stories theme" className="group relative bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-8 rounded-3xl hover:bg-slate-800/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 transition-all duration-500 flex flex-col items-start cursor-pointer hover:-translate-y-2 hover:shadow-2xl hover:shadow-emerald-900/20" onClick={() => handleSelect('human', '/human-stories')} onKeyDown={(event) => cardKeyHandler(event, 'human', '/human-stories')}>
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-teal-500/5 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-8 border border-emerald-500/30 relative z-10">
              <Users className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-display font-bold text-white mb-3 group-hover:text-emerald-400 transition-colors relative z-10">Human Stories</h2>
            <p className="text-slate-400 mb-8 flex-1 leading-relaxed relative z-10">
              Richer with people and workplace imagery. Soft glowing environments, floating UI chips, and a focus on the human side of HR.
            </p>
            <span className="text-white group-hover:text-emerald-400 flex items-center gap-2 group-hover:gap-3 transition-all relative z-10 font-medium">
              Explore Theme <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
