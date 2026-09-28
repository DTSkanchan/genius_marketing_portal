import { useTheme } from './ThemeProvider';
import { Button } from './ui/button';
import { Palette, X } from 'lucide-react';
import { useState } from 'react';
import { useLocation } from 'wouter';
import { cn } from '@/lib/utils';
import { analyticsTheme, trackAnalyticsEvent } from '@/lib/tracking';

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [_, setLocation] = useLocation();

  if (!theme) return null;

  const switchTheme = (nextTheme: 'prism' | 'kaleido' | 'human') => {
    trackAnalyticsEvent('theme_switched', {
      variant: nextTheme,
      previous_variant: analyticsTheme(theme),
      location: 'theme_switcher',
    });
    setTheme(nextTheme);
    setLocation('/');
    setIsOpen(false);
  };

  return (
    <div className="fixed bottom-6 left-6 z-50 flex items-end gap-3">
      {isOpen && (
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200 dark:border-slate-800 p-2 rounded-2xl shadow-2xl flex flex-col gap-2 animate-in slide-in-from-bottom-2">
          <div className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 dark:border-slate-800">
            Select Theme
          </div>
          <button
            onClick={() => switchTheme('prism')}
            className={cn("px-4 py-2.5 rounded-xl text-sm font-medium text-left transition-colors", theme === 'prism' ? "bg-slate-100 dark:bg-slate-800 text-foreground" : "hover:bg-slate-50 dark:hover:bg-slate-800/50 text-muted-foreground")}
          >
            Prism Core
          </button>
          <button
            onClick={() => switchTheme('kaleido')}
            className={cn("px-4 py-2.5 rounded-xl text-sm font-medium text-left transition-colors flex items-center justify-between gap-4", theme === 'kaleido' ? "bg-pink-50 dark:bg-pink-950/30 text-pink-700 dark:text-pink-400" : "hover:bg-slate-50 dark:hover:bg-slate-800/50 text-muted-foreground")}
          >
            <span>Kaleido Bloom</span>
            <span className="flex gap-1"><span className="w-2 h-2 rounded-full bg-pink-500"/><span className="w-2 h-2 rounded-full bg-purple-500"/></span>
          </button>
          <button
            onClick={() => switchTheme('human')}
            className={cn("px-4 py-2.5 rounded-xl text-sm font-medium text-left transition-colors flex items-center justify-between gap-4", theme === 'human' ? "bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400" : "hover:bg-slate-50 dark:hover:bg-slate-800/50 text-muted-foreground")}
          >
            <span>Human Stories</span>
            <span className="flex gap-1"><span className="w-2 h-2 rounded-full bg-blue-500"/><span className="w-2 h-2 rounded-full bg-cyan-500"/></span>
          </button>
          <div className="pt-2 mt-1 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => { setTheme(null); setLocation('/chooser'); }}
              className="w-full px-4 py-2 rounded-xl text-sm font-medium text-center hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Return to Chooser
            </button>
          </div>
        </div>
      )}

      <Button
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'Close theme switcher' : 'Open theme switcher'}
        aria-expanded={isOpen}
        size="icon"
        className={cn(
          "w-12 h-12 rounded-full shadow-2xl transition-all duration-500 hover:scale-110",
          isOpen ? "bg-slate-800 text-white hover:bg-slate-700" : "bg-white text-slate-800 hover:bg-slate-50 border border-slate-200"
        )}
      >
        {isOpen ? <X className="w-5 h-5" /> : <Palette className="w-5 h-5" />}
      </Button>
    </div>
  );
}
