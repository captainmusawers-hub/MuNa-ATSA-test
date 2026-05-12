import React, { useEffect, useState } from 'react';
import { Palette } from 'lucide-react';

type Theme = 'cyber' | 'modern-light' | 'modern-dark' | 'atc-classic';

export function ThemeSelector() {
  const [theme, setTheme] = useState<Theme>('cyber');

  useEffect(() => {
    const savedTheme = localStorage.getItem('atsa-theme') as Theme;
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
  }, []);

  const themes: { id: Theme; label: string; icon: React.ReactNode }[] = [
    { id: 'cyber', label: 'CYBER', icon: <div className="w-2 h-2 rounded-full bg-[#00f2ff]" /> },
    { id: 'modern-dark', label: 'DARK', icon: <div className="w-2 h-2 rounded-full bg-[#38bdf8]" /> },
    { id: 'modern-light', label: 'LIGHT', icon: <div className="w-2 h-2 rounded-full bg-[#1e293b]" /> },
    { id: 'atc-classic', label: 'ATC', icon: <div className="w-2 h-2 rounded-full bg-[#059669]" /> },
  ];

  const changeTheme = (newTheme: Theme) => {
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('atsa-theme', newTheme);
  };

  return (
    <div className="flex items-center gap-1 md:gap-1.5 p-1 bg-white/5 rounded-lg md:rounded-2xl border border-white/10 backdrop-blur-2xl relative overflow-hidden group">
      <div className="glossy-shine" />
      {themes.map((t) => (
        <button
          key={t.id}
          onClick={() => changeTheme(t.id)}
          className={`px-1.5 md:px-4 py-1.5 md:py-2 rounded-md md:rounded-xl text-[9px] font-black tracking-widest transition-all flex items-center gap-2 group/btn relative overflow-hidden ${
            theme === t.id 
              ? 'bg-atsa-green text-black shadow-[0_4px_15px_rgba(0,242,255,0.4)] md:scale-105 z-10' 
              : 'text-white/40 hover:text-white hover:bg-white/10'
          }`}
          title={t.label}
        >
          <div className="glossy-shine" />
          <div className={`w-1.5 md:w-2 h-1.5 md:h-2 rounded-full shadow-[0_0_8px_rgba(0,0,0,0.2)] ${
            theme === t.id ? 'bg-black' : 'bg-current opacity-60'
          }`} />
          <span className="hidden lg:inline relative z-10">{t.label}</span>
        </button>
      ))}
    </div>
  );
}
