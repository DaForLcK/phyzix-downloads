import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export const ThemeSelector: React.FC = () => {
  const { theme, setTheme } = useTheme();

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const isDark = theme === 'dark';

  return (
    <button
      onClick={toggleTheme}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all shadow-sm focus:outline-none ${
        isDark
          ? 'bg-slate-900 border-slate-700/80 hover:border-slate-500 text-slate-200 hover:text-white'
          : 'bg-white border-slate-300 hover:border-slate-400 text-slate-700 hover:text-slate-900'
      }`}
      title={isDark ? 'Переключить на светлую тему' : 'Переключить на темную тему'}
      aria-label="Переключить тему оформления"
    >
      {isDark ? (
        <>
          <Moon className="w-4 h-4 text-sky-400" />
          <span className="hidden sm:inline">Темная</span>
        </>
      ) : (
        <>
          <Sun className="w-4 h-4 text-amber-500" />
          <span className="hidden sm:inline">Светлая</span>
        </>
      )}
    </button>
  );
};
