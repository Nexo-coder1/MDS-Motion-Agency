import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Theme = 'light' | 'dark' | 'reading' | 'system';
export const THEME_KEY = 'mds.theme';
export const THEMES: Theme[] = ['light', 'dark', 'reading', 'system'];

function read(): Theme {
  try {
    const v = localStorage.getItem(THEME_KEY) as Theme | null;
    return v && THEMES.includes(v) ? v : 'light';
  } catch {
    return 'light';
  }
}

function apply(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);
}

interface ThemeCtx {
  theme: Theme;
  resolved: 'light' | 'dark' | 'reading';
  setTheme: (t: Theme) => void;
}

const Ctx = createContext<ThemeCtx | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(read);

  useEffect(() => {
    apply(theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* ignore */ }
  }, [theme]);

  const value = useMemo<ThemeCtx>(() => {
    const resolved =
      theme === 'system'
        ? window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
        : theme;
    return { theme, resolved, setTheme: setThemeState };
  }, [theme]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
