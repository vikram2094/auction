'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type PortalTheme = 'dark' | 'light';
const THEME_STORAGE_KEY = 'turf_portal_theme_v1';

interface ThemeContextValue {
  theme: PortalTheme;
  toggleTheme: () => void;
  setTheme: (t: PortalTheme) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<PortalTheme>('dark');

  useEffect(() => {
    const apply = (t: PortalTheme) => {
      const root = document.documentElement;
      root.classList.remove('dark', 'light');
      root.classList.add(t);
    };

    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY) as PortalTheme | null;
        const initial: PortalTheme = saved === 'light' ? 'light' : 'dark';
        setThemeState(initial);
        apply(initial);
      } catch {
        apply('dark');
      }
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const setTheme = useCallback((next: PortalTheme) => {
    setThemeState(next);
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [setTheme, theme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

