import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeVariant = 'prism' | 'kaleido' | 'human' | null;

interface ThemeContextType {
  theme: ThemeVariant;
  setTheme: (theme: ThemeVariant) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeVariant>(() => {
    const stored = localStorage.getItem('genius-theme');
    return stored === 'prism' || stored === 'kaleido' || stored === 'human' ? stored : 'kaleido';
  });

  const setTheme = React.useCallback((newTheme: ThemeVariant) => {
    setThemeState(newTheme);
    if (newTheme) {
      localStorage.setItem('genius-theme', newTheme);
    } else {
      localStorage.removeItem('genius-theme');
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('theme-prism', 'theme-kaleido', 'theme-human');
    if (theme) {
      root.classList.add(`theme-${theme}`);
    } else {
      root.classList.add('theme-prism'); // fallback for chooser
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
