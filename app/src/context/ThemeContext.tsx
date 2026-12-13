import React, { createContext, useContext, useState, useEffect } from 'react';

export type ThemeMode = 'dark' | 'light';

export interface ThemeOption {
  id: ThemeMode;
  name: string;
  badgeBg: string;
  dotColor: string;
  icon: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  { id: 'dark', name: 'Темная', badgeBg: 'bg-slate-700', dotColor: '#334155', icon: '' },
  { id: 'light', name: 'Светлая', badgeBg: 'bg-slate-200', dotColor: '#f8fafc', icon: '' },
];

interface ThemeContextType {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'dark',
  setTheme: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('app_physics_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch { /* Storage may be disabled by the browser. */ }
    return 'dark';
  });

  const setTheme = (newTheme: ThemeMode) => {
    setThemeState(newTheme);
    try { localStorage.setItem('app_physics_theme', newTheme); } catch { /* Keep the in-memory theme. */ }
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
