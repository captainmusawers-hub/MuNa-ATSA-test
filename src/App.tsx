import React, { useState, useEffect } from 'react';
import { ShieldAlert, BrainCircuit, Activity, BookOpen, UserCheck, Plane, Hash, Globe, ChevronLeft, LucideIcon } from 'lucide-react';
import { Button } from './components/ui';
import { Tier } from './types';
import ModuleA1 from './modules/ModuleA1';
import ModuleA2 from './modules/ModuleA2';
import ModuleA3 from './modules/ModuleA3';
import ModuleA4 from './modules/ModuleA4';
import ModuleB5 from './modules/ModuleB5';
import ModuleB6 from './modules/ModuleB6';
import ModuleB7 from './modules/ModuleB7';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import FullSimManager from './modules/FullSimManager';
import { AiCoach } from './components/AiCoach';

import { getProgress, ProgressData } from './lib/progress';
import { useLanguage } from './lib/i18n';
import { ThemeSelector } from './components/ThemeSelector';

type ViewState = 'dashboard' | 'a1' | 'a2' | 'a3' | 'a4' | 'b5' | 'b6' | 'b7' | 'full_sim' | 'analytics';

function DecodingText({ text, isHovered }: { text: string; isHovered: boolean }) {
  const [displayText, setDisplayText] = useState(text);
  const chars = '!<>-_\\/[]{}—=+*^?#________';

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isHovered) {
      let iteration = 0;
      interval = setInterval(() => {
        setDisplayText(
          text
            .split('')
            .map((char, index) => {
              if (index < iteration) return text[index];
              return chars[Math.floor(Math.random() * chars.length)];
            })
            .join('')
        );
        iteration += 1 / 3;
        if (iteration >= text.length) clearInterval(interval);
      }, 30);
    } else {
      setDisplayText(text);
    }
    return () => clearInterval(interval);
  }, [isHovered, text]);

  return <span>{displayText}</span>;
}

interface ModuleDefinition {
  id: string;
  name: string;
  icon: LucideIcon;
  color: string;
  idx: string;
}

function ModuleItem({ 
  m, 
  isCompleted, 
  onSelect 
}: { 
  m: ModuleDefinition; 
  isCompleted: boolean; 
  onSelect: (id: string) => void 
}) {
  const [isHovered, setIsHovered] = useState(false);
  const Icon = m.icon;

  return (
    <div 
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onSelect(m.id)}
      className="hud-glass-panel w-full border-white/5 hover:border-atsa-green/40 group transition-all duration-300 cursor-pointer flex flex-col sm:flex-row items-stretch sm:items-center relative overflow-hidden rounded-[1.5rem] md:rounded-[2rem] p-4 md:p-8 gap-4 md:gap-10 bg-atsa-surface/30 backdrop-blur-3xl"
    >
      <div className="glossy-shine" />
      
      {/* Visual Anchor */}
      <div className="flex items-center gap-4 md:gap-8 min-w-0 sm:min-w-[280px] relative z-10">
        <div className={`w-12 h-12 md:w-20 md:h-20 rounded-xl md:rounded-[1.5rem] bg-white/5 border ${m.color.split(' ')[0]} group-hover:bg-atsa-green group-hover:text-black transition-all duration-500 flex items-center justify-center relative overflow-hidden shrink-0`}>
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent opacity-0 group-hover:opacity-100" />
          <Icon className="w-5 md:w-10 h-5 md:h-10 relative z-10 transition-transform group-hover:scale-110" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-[8px] md:text-[10px] font-mono tracking-[0.3em] text-atsa-green/30 uppercase mb-0.5 md:mb-1">{m.idx}</span>
          <h3 className="text-lg md:text-2xl font-display font-black text-white group-hover:text-atsa-green transition-colors leading-none italic uppercase tracking-tighter truncate">
            {m.name}
          </h3>
          <div className="flex items-center gap-2 md:gap-4 mt-1.5 md:mt-2.5 opacity-40 group-hover:opacity-80">
            <span className="text-[7px] md:text-[8px] font-black tracking-widest text-atsa-amber italic">OPS_READY</span>
            <div className="w-1 h-1 rounded-full bg-white/20" />
            <span className="text-[7px] md:text-[8px] font-black tracking-widest text-white/50">SEC::0x{m.idx.slice(1)}</span>
          </div>
        </div>
      </div>

      {/* Progress & Context */}
      <div className="flex-1 flex flex-col gap-2 md:gap-4 relative z-10">
        <div className="flex justify-between items-center">
           <div className="flex items-center gap-3">
             <span className="text-[8px] md:text-[10px] font-black tracking-widest text-white/20 uppercase"><DecodingText text="SYNC" isHovered={isHovered} /></span>
             <span className={`text-[8px] md:text-[10px] font-black italic ${isCompleted ? 'text-atsa-green hud-glow-text' : 'text-white/40'}`}>
               {isCompleted ? 'STABLE' : 'PENDING'}
             </span>
           </div>
           <span className="text-[8px] font-black text-white/10 tracking-[0.2em]">{isCompleted ? 'COMPLETE' : '0x' + m.idx.slice(1)}</span>
        </div>
        <div className="h-1 bg-white/5 rounded-full overflow-hidden border border-white/5 relative">
          <div 
            className={`absolute inset-y-0 left-0 transition-all duration-1000 ease-out ${isCompleted ? 'w-full bg-atsa-green shadow-[0_0_15px_rgba(0,242,255,0.4)]' : 'w-0 group-hover:w-[40%] bg-white/10'}`} 
          />
        </div>
      </div>

      {/* Action Indicator */}
      <div className="hidden sm:flex items-center justify-end min-w-[120px] relative z-10">
         <div className={`px-6 py-2 rounded-full border transition-all duration-300 relative overflow-hidden group/btn ${isCompleted ? 'border-atsa-green/20 text-atsa-green/60 bg-atsa-green/5' : 'border-white/5 text-white/20 group-hover:border-atsa-green group-hover:text-atsa-green group-hover:bg-atsa-green/10'}`}>
            <div className="glossy-shine" />
            <span className="text-[10px] font-black tracking-widest uppercase relative z-10">
              {isCompleted ? 'REPLAY' : 'INIT_SIM'}
            </span>
         </div>
      </div>
    </div>
  );
}

export default function App() {
  const [currentView, setCurrentView] = useState<ViewState>('dashboard');
  const [selectedTier, setSelectedTier] = useState<Tier>('tier2');
  const [progressData, setProgressData] = useState<ProgressData>({});
  const [showNumpad, setShowNumpad] = useState(true);
  const { language, t } = useLanguage();

  useEffect(() => {
    if (currentView === 'dashboard') {
      setProgressData(getProgress());
    }
  }, [currentView]);

  const modules = [
    { id: 'a1', name: t('difference_calculation'), icon: Hash, color: 'border-atsa-green text-atsa-green', idx: 'IDX::A1' },
    { id: 'a2', name: t('variable_assignments'), icon: Plane, color: 'border-atsa-amber text-atsa-amber', idx: 'IDX::A2' },
    { id: 'a3', name: t('spatial_relationship'), icon: Plane, color: 'border-atsa-green text-atsa-green', idx: 'IDX::A3' },
    { id: 'a4', name: t('atc_collision_sim'), icon: Activity, color: 'border-atsa-red text-atsa-red', idx: 'IDX::A4' },
    { id: 'b5', name: t('logical_reasoning'), icon: BrainCircuit, color: 'border-atsa-white text-atsa-white', idx: 'IDX::B5' },
    { id: 'b6', name: t('personality_inventory'), icon: UserCheck, color: 'border-atsa-white text-atsa-white', idx: 'IDX::B6' },
    { id: 'b7', name: t('reading_comprehension'), icon: BookOpen, color: 'border-atsa-white text-atsa-white', idx: 'IDX::B7' },
  ];

  if (currentView !== 'dashboard') {
    return (
      <div className="h-screen w-screen flex flex-col font-sans select-none overflow-hidden relative bg-atsa-bg uppercase italic">
        <div className="scanline" />
        <div className="hud-vignette" />
        <div className="hud-mesh-bg" />
        
        {/* MODAL HEADER */}
        <div className="h-20 w-full hud-glass-panel flex items-center justify-between px-8 relative z-30 border-t-0 border-x-0">
          <div className="flex items-center gap-6">
            <button onClick={() => setCurrentView('dashboard')} className="flex items-center gap-2 group">
              <div className="w-10 h-10 rounded-xl bg-atsa-green/10 flex items-center justify-center border border-atsa-green/20 group-hover:bg-atsa-green group-hover:text-black transition-all">
                <ChevronLeft className="w-5 h-5 transition-transform group-hover:-translate-x-1" />
              </div>
              <span className="text-xs font-black tracking-widest text-atsa-green/60 group-hover:text-atsa-green">EXIT_SESSION</span>
            </button>
          </div>
          <div className="flex flex-col items-center">
            <h1 className="text-[10px] font-black tracking-[0.4em] uppercase text-white/40">SIMULATION_ACTIVE</h1>
            <span className="text-xs font-mono text-atsa-green hud-glow-text">OP_LINK_SECURE</span>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowNumpad(!showNumpad)}
              className="hidden md:flex flex-col items-end group px-4 py-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition-all relative overflow-hidden"
            >
               <div className="glossy-shine" />
               <span className="text-[8px] font-black tracking-widest uppercase text-white/40 group-hover:text-white/60">Input_Override</span>
               <div className="flex items-center gap-2 mt-0.5">
                  <div className={`w-1.5 h-1.5 rounded-full ${showNumpad ? 'bg-atsa-green animate-pulse' : 'bg-white/20'}`} />
                  <span className={`text-[10px] font-mono ${showNumpad ? 'text-atsa-green' : 'text-white/30'}`}>{showNumpad ? 'NUMPAD_ON' : 'NUMPAD_OFF'}</span>
               </div>
            </button>
            <div className="w-4 md:w-12" />
          </div>
        </div>

        <div className="relative z-10 w-full max-w-6xl mx-auto px-4 md:px-8 py-8 flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {currentView === 'a1' && <ModuleA1 tier={selectedTier} onComplete={() => setCurrentView('dashboard')} showNumpad={showNumpad} />}
            {currentView === 'a2' && <ModuleA2 tier={selectedTier} onComplete={() => setCurrentView('dashboard')} showNumpad={showNumpad} />}
            {currentView === 'a3' && <ModuleA3 tier={selectedTier} onComplete={() => setCurrentView('dashboard')} showNumpad={showNumpad} />}
            {currentView === 'a4' && <ModuleA4 tier={selectedTier} onComplete={() => setCurrentView('dashboard')} showNumpad={showNumpad} />}
            {currentView === 'b5' && <ModuleB5 tier={selectedTier} onComplete={() => setCurrentView('dashboard')} showNumpad={showNumpad} />}
            {currentView === 'b6' && <ModuleB6 tier={selectedTier} onComplete={() => setCurrentView('dashboard')} showNumpad={showNumpad} />}
            {currentView === 'b7' && <ModuleB7 tier={selectedTier} onComplete={() => setCurrentView('dashboard')} showNumpad={showNumpad} />}
            {currentView === 'analytics' && <AnalyticsDashboard onComplete={() => setCurrentView('dashboard')} />}
            {currentView === 'full_sim' && <FullSimManager onAbort={() => setCurrentView('dashboard')} showNumpad={showNumpad} />}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col font-sans text-white select-none overflow-hidden relative bg-atsa-bg uppercase italic">
      <div className="scanline" />
      <div className="hud-vignette" />
      <div className="hud-mesh-bg" />
      
      {/* LIQUID GLOSS ELEMENTS */}
      <div className="hud-liquid-glow top-0 left-0 opacity-40" />
      <div className="hud-liquid-glow bottom-0 right-0 opacity-20" style={{ animationDelay: '-5s', background: 'radial-gradient(circle, var(--atsa-secondary) 0%, transparent 70%)' }} />

      {/* HUD FRAME */}
      <div className="hud-bracket-tl" />
      <div className="hud-bracket-tr" />
      <div className="hud-bracket-bl" />
      <div className="hud-bracket-br" />

      {/* HEADER */}
      <header className="h-20 md:h-24 w-full hud-glass-panel flex items-center justify-between px-4 md:px-12 relative z-30 border-t-0 border-x-0 bg-transparent backdrop-blur-3xl shadow-none">
        <div className="flex items-center gap-4 md:gap-12">
          <div className="flex flex-col group cursor-pointer">
            <h1 className="text-2xl md:text-4xl font-display font-black tracking-tighter uppercase hud-glow-text italic leading-none border-l-4 border-atsa-green pl-3 md:pl-4 transition-all hover:pl-6">MuNa</h1>
            <span className="text-[8px] md:text-[10px] font-mono tracking-[0.2em] md:tracking-[0.3em] text-atsa-green/40 mt-1 uppercase not-italic">Tactical Intelligence</span>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-8">
          <div className="flex items-center gap-3 bg-white/5 border border-white/5 rounded-xl md:rounded-2xl px-3 md:px-6 py-2 md:py-2.5 backdrop-blur-xl group relative overflow-hidden">
             <div className="glossy-shine" />
             <div className="hidden sm:flex flex-col text-right">
                <span className="text-[8px] font-black text-atsa-green/30 tracking-widest uppercase">Status</span>
                <span className="text-[10px] font-mono text-atsa-green hud-glow-text">SECURE</span>
             </div>
             <div className="hidden sm:block w-px h-6 bg-white/10 mx-1" />
             <ThemeSelector />
          </div>
          
          <Button variant="danger" onClick={() => setCurrentView('full_sim')} className="h-10 md:h-14 px-4 md:px-10 rounded-xl md:rounded-2xl font-black font-display tracking-[0.1em] md:tracking-[0.3em] text-[10px] md:text-sm uppercase bg-atsa-red/10 border-atsa-red/40">
            CRUCIBLE
          </Button>
        </div>
      </header>

      {/* CURRICULUM MAIN */}
      <main className="flex-1 flex flex-col lg:flex-row gap-6 md:gap-12 p-4 md:p-12 relative z-10 lg:overflow-hidden overflow-y-auto max-w-[1600px] mx-auto w-full">
        {/* TOP/LEFT BAR: CURRICULUM STATS */}
        <aside className="w-full lg:w-80 flex flex-col gap-4 md:gap-6">
          <div className="hud-glass-panel p-5 md:p-8 rounded-3xl flex flex-col gap-6 md:gap-8 bg-atsa-surface/20 group relative overflow-hidden">
            <div className="glossy-shine" />
            <div className="flex lg:flex-col justify-between lg:justify-start gap-4">
              <div className="flex-1">
                <span className="text-[9px] md:text-[10px] font-black tracking-[0.3em] text-atsa-green/40 uppercase mb-2 md:mb-4 block">Progress</span>
                <div className="flex items-end gap-2">
                   <span className="text-xl md:text-2xl font-display font-black leading-none italic">{Math.round((Object.keys(progressData).length / modules.length) * 100)}%</span>
                   <span className="text-[8px] font-black text-atsa-green/40 mb-0.5">READY</span>
                </div>
              </div>
              <div className="flex-1 lg:block">
                 <span className="text-[9px] md:text-[10px] font-black tracking-[0.3em] text-atsa-green/40 uppercase mb-2 md:mb-4 block">Simulation_Parameters</span>
                 <div className="flex lg:flex-col gap-2">
                   <div className="flex flex-wrap gap-2">
                     {['tier0', 'tier1', 'tier2', 'tier3'].map((tierId) => (
                       <button
                         key={tierId}
                         onClick={() => setSelectedTier(tierId as Tier)}
                         className={`px-3 py-1.5 rounded-lg border text-[8px] font-black uppercase tracking-widest transition-all ${
                           selectedTier === tierId 
                             ? 'bg-atsa-green/20 text-atsa-green border-atsa-green/40 shadow-[0_0_10px_rgba(0,242,255,0.1)]' 
                             : 'bg-white/5 border-white/5 text-white/20'
                         }`}
                       >
                         {tierId}
                       </button>
                     ))}
                   </div>
                 </div>
              </div>
            </div>

            {/* PC NUMPAD TOGGLE */}
            <div className="hidden md:block pt-5 border-t border-white/5">
              <span className="text-[10px] font-black tracking-[0.3em] text-atsa-green/40 uppercase mb-4 block">Desktop_Controls</span>
              <button 
                onClick={() => setShowNumpad(!showNumpad)}
                className={`w-full flex items-center justify-between px-5 py-3 rounded-xl border transition-all group relative overflow-hidden ${
                  showNumpad 
                    ? 'bg-atsa-green/10 text-atsa-green border-atsa-green/30' 
                    : 'bg-white/5 border-white/5 text-white/20'
                }`}
              >
                <div className="glossy-shine" />
                <div className="flex flex-col items-start relative z-10">
                  <span className="text-[10px] font-black uppercase tracking-widest">Numpad_UI</span>
                  <span className="text-[8px] opacity-40">Virtual Input Overlay</span>
                </div>
                <div className="relative z-10">
                   <div className={`w-8 h-4 rounded-full border border-white/20 relative transition-all ${showNumpad ? 'bg-atsa-green/20 border-atsa-green/40' : 'bg-black/40'}`}>
                      <div className={`absolute top-0.5 w-2.5 h-2.5 rounded-full transition-all ${showNumpad ? 'right-0.5 bg-atsa-green shadow-[0_0_10px_#00f2ff]' : 'left-0.5 bg-white/20'}`} />
                   </div>
                </div>
              </button>
            </div>
          </div>
        </aside>

        {/* RIGHT AREA: THE CURRICULUM LIST */}
        <section className="flex-1 flex flex-col gap-4 md:gap-6 lg:overflow-hidden">
          <div className="flex-1 lg:overflow-y-auto pr-0 md:pr-4 custom-scrollbar space-y-4">
            <div className="mb-4">
               <AiCoach data={progressData} />
            </div>
            
            <div className="flex justify-between items-end mb-4">
               <div className="flex flex-col">
                  <span className="text-[9px] font-black text-atsa-green/40 tracking-[0.3em] uppercase">Tactical_Curriculum</span>
                  <h2 className="text-xl md:text-3xl font-display font-black italic uppercase tracking-tight">Operation_MuNa</h2>
               </div>
               <div className="hidden sm:flex items-center gap-4 text-[9px] font-mono text-white/20 uppercase">
                  <span className="flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full bg-atsa-green shadow-[0_0_5px_rgba(0,242,255,0.5)]" /> DONE
                  </span>
               </div>
            </div>

            {modules.map((m) => (
              <ModuleItem 
                key={m.id} 
                m={m} 
                isCompleted={!!progressData[m.id]} 
                onSelect={(id) => setCurrentView(id as ViewState)} 
              />
            ))}
          </div>
        </section>
      </main>

      {/* FOOTER BAR */}
      <footer className="h-14 w-full border-t border-white/5 flex items-center justify-between px-12 relative z-30 bg-atsa-bg/80 backdrop-blur-md">
         <div className="flex items-center gap-8 text-[9px] font-mono text-white/20 uppercase tracking-widest not-italic">
            <span>GRID::0x882_ALPHA</span>
            <div className="w-1 h-1 rounded-full bg-white/10" />
            <span>SESSION_ID::TAC_991_44</span>
            <div className="w-1 h-1 rounded-full bg-white/10" />
            <span>ENCRYPTION::AES_V4_8</span>
         </div>
         <div className="flex items-center gap-4 text-[9px] font-mono text-atsa-green/40 uppercase tracking-widest italic">
            Developed for Next-Gen Tactical Training // ATSA-MuNa
         </div>
      </footer>
    </div>
  );
}
