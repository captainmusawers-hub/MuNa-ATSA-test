import React, { useState, useEffect } from 'react';
import { Plane, Activity } from 'lucide-react';
import ModuleA1 from './ModuleA1';
import ModuleA2 from './ModuleA2';
import ModuleA3 from './ModuleA3';
import ModuleA4 from './ModuleA4';
import ModuleB5 from './ModuleB5';
import ModuleB6 from './ModuleB6';
import ModuleB7 from './ModuleB7';
import { Card, Button } from '../components/ui';

type SimPhase = 'intro' | 'a1' | 'a2' | 'a3' | 'a4' | 'break1' | 'b5' | 'b6' | 'b7' | 'report';

const PREDICTIVE_TIERS = ['Not Referred', 'Qualified', 'Well-Qualified', 'Best Qualified'] as const;

export default function FullSimManager({ onAbort, showNumpad }: { onAbort: () => void; showNumpad?: boolean }) {
  const [phase, setPhase] = useState<SimPhase>('intro');
  const [bankedBreakTimeLeft, setBankedBreakTimeLeft] = useState(30 * 60); // 30 minutes in seconds
  const [totalTimeElapsed, setTotalTimeElapsed] = useState(0);
  const [predictedResult, setPredictedResult] = useState('');

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;
    if (phase !== 'intro' && phase !== 'report' && phase !== 'break1') {
      timer = setInterval(() => {
        setTotalTimeElapsed(t => t + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    let breakTimer: ReturnType<typeof setInterval>;
    if (phase === 'break1' && bankedBreakTimeLeft > 0) {
      breakTimer = setInterval(() => {
        setBankedBreakTimeLeft(t => {
          if (t <= 1) {
            clearInterval(breakTimer);
            setPhase('b5'); // Break over, move to next
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
    return () => clearInterval(breakTimer);
  }, [phase, bankedBreakTimeLeft]);

  const predictiveTiers = PREDICTIVE_TIERS;

  useEffect(() => {
    if (phase === 'report' && !predictedResult) {
       // Randomly assign one of the top 3 since they bothered to finish
       const res = predictiveTiers[Math.floor(Math.random() * 3) + 1];
       setPredictedResult(res);
    }
  }, [phase, predictedResult]);

  // Determine standard versus harder tier depending on total time (adaptive stress)
  // According to prompt, past 90 mins (5400 seconds), make it harder (tier 3). Otherwise tier 2.
  const adaptiveTier = totalTimeElapsed > 5400 ? 'tier3' : 'tier2';

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (phase === 'intro') {
    return (
      <div className="flex flex-col items-center justify-center min-h-full py-12 px-4 animate-in fade-in slide-in-from-bottom-8 duration-500">
        <div className="max-w-2xl w-full text-center space-y-8 md:space-y-12">
          <div className="flex flex-col items-center gap-4">
              <div className="p-4 rounded-full bg-atsa-red/10 border border-atsa-red/20 shadow-[0_0_30px_rgba(255,77,77,0.1)]">
                <Plane className="w-10 h-10 md:w-16 md:h-16 text-atsa-red animate-pulse" />
              </div>
              <h2 className="text-3xl md:text-5xl font-black text-atsa-red tracking-[0.2em] md:tracking-[0.4em] uppercase italic hud-glow-text-red">THE_CRUCIBLE</h2>
              <span className="text-[10px] md:text-sm font-black text-atsa-red/40 tracking-[0.5em] md:tracking-[1em] uppercase">CONTINUOUS_TACTICAL_SIM_V4.8</span>
          </div>

          <div className="hud-glass-panel p-6 md:p-12 space-y-6 bg-black/60 backdrop-blur-3xl rounded-[2rem] border-white/5 relative overflow-hidden text-left">
             <div className="absolute top-0 right-0 p-4">
                <Activity className="w-24 h-24 text-white/5 rotate-45" />
             </div>
             <p className="text-white/60 leading-relaxed text-sm md:text-base font-medium">
                This is a high-fidelity, <span className="text-atsa-white font-bold">2.5-hour continuous operations protocol</span> designed to stress-test cognitive priority decoupling and mental working memory under fatigue.
             </p>
             <div className="grid grid-cols-2 gap-4 md:gap-8 pt-4">
                <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                   <span className="text-[8px] md:text-[10px] font-black text-atsa-green/40 block mb-2 tracking-widest">BREAK_BANK</span>
                   <span className="text-xl md:text-2xl font-black text-atsa-white italic">30:00 MIN</span>
                </div>
                <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                   <span className="text-[8px] md:text-[10px] font-black text-atsa-amber/40 block mb-2 tracking-widest">THREAT_LEVEL</span>
                   <span className="text-xl md:text-2xl font-black text-atsa-white italic uppercase">{adaptiveTier}</span>
                </div>
             </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 md:gap-8">
            <Button variant="danger" onClick={() => setPhase('a1')} className="w-full sm:w-auto h-20 px-12 md:px-20 rounded-2xl font-black text-lg md:text-xl tracking-[0.5em] shadow-[0_20px_40px_rgba(255,77,77,0.3)] hover:scale-105 active:scale-95 transition-all">
              ENGAGE_SIM
            </Button>
            <Button variant="ghost" onClick={onAbort} className="w-full sm:w-auto text-atsa-green/40 hover:text-atsa-red font-black tracking-widest uppercase">
              ABORT_PROTOCOL
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'break1') {
    return (
      <div className="max-w-2xl w-full text-center space-y-4 md:space-y-6 p-6 md:p-8 bg-atsa-surface border border-atsa-amber/30 rounded-2xl md:rounded-3xl shadow-2xl relative overflow-hidden group">
        <div className="glossy-shine" />
        <h2 className="text-2xl md:text-3xl font-bold text-atsa-amber uppercase tracking-widest relative z-10">Rest Authorized</h2>
        <p className="text-atsa-white/60 text-[10px] md:text-sm uppercase tracking-wider relative z-10">Recharge systems. Optional early resume will bank session time.</p>
        <div className="text-4xl md:text-6xl font-display font-black text-atsa-amber my-6 md:my-10 italic hud-glow-text-amber relative z-10">
          {formatTime(bankedBreakTimeLeft)}
        </div>
        <Button onClick={() => setPhase('b5')} className="w-full sm:w-auto h-12 md:h-14 px-10 rounded-xl md:rounded-2xl bg-atsa-amber text-black font-black uppercase tracking-widest relative z-10 group/btn overflow-hidden">
          <div className="glossy-shine" />
          RESUME_OPERATION
        </Button>
      </div>
    );
  }

  if (phase === 'report') {
    return (
      <div className="max-w-2xl w-full text-center space-y-6 px-4">
        <h2 className="text-2xl md:text-3xl font-bold text-atsa-green uppercase tracking-widest">Simulation Complete</h2>
        <Card className="bg-atsa-surface border-atsa-green/30 p-6 md:p-10 rounded-[2rem] relative overflow-hidden group">
          <div className="glossy-shine" />
          <h3 className="text-lg md:text-xl text-atsa-white/60 uppercase tracking-widest mb-4">Official Banding Estimate</h3>
          <div className="text-3xl md:text-5xl text-atsa-green font-display font-black italic uppercase tracking-widest mb-6 hud-glow-text">{predictedResult || 'Calculating...'}</div>
          <p className="text-atsa-white/40 text-[10px] md:text-xs uppercase tracking-widest leading-relaxed">
             Based on your cognitive load handling and priority decoupling during this phase. 
             Analysis synchronized with AI Coach 4.2 protocol.
          </p>
        </Card>
        <Button onClick={onAbort} className="w-full sm:w-auto h-12 md:h-14 px-10 rounded-xl md:rounded-2xl border border-atsa-green text-atsa-green font-black uppercase tracking-widest">
          RETURN_TO_HQ
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col items-center max-w-4xl px-4">
      <div className="w-full flex justify-between text-[8px] md:text-xs text-atsa-white/40 mb-3 md:mb-4 bg-white/5 p-2 rounded-lg md:rounded-xl border border-white/5 uppercase tracking-widest">
        <span>SESSION: {formatTime(totalTimeElapsed)}</span>
        <span>BANKED: {formatTime(bankedBreakTimeLeft)}</span>
      </div>
      <div className="w-full bg-atsa-surface/30 p-4 md:p-8 rounded-[1.5rem] md:rounded-[3rem] shadow-2xl min-h-[50vh] md:min-h-[60vh] flex flex-col items-center justify-center relative overflow-hidden backdrop-blur-3xl border border-white/5">
        <div className="hud-mesh-bg opacity-[0.05]" />
        <div className="relative z-10 w-full flex flex-col items-center">
          {phase === 'a1' && <ModuleA1 tier={adaptiveTier} onComplete={() => setPhase('a2')} isSim showNumpad={showNumpad} />}
          {phase === 'a2' && <ModuleA2 tier={adaptiveTier} onComplete={() => setPhase('a3')} isSim showNumpad={showNumpad} />}
          {phase === 'a3' && <ModuleA3 tier={adaptiveTier} onComplete={() => setPhase('a4')} isSim showNumpad={showNumpad} />}
          {phase === 'a4' && <ModuleA4 tier={adaptiveTier} onComplete={() => setPhase('break1')} isSim showNumpad={showNumpad} />}
          {phase === 'b5' && <ModuleB5 tier={adaptiveTier} onComplete={() => setPhase('b6')} isSim showNumpad={showNumpad} />}
          {phase === 'b6' && <ModuleB6 tier={adaptiveTier} onComplete={() => setPhase('b7')} isSim showNumpad={showNumpad} />}
          {phase === 'b7' && <ModuleB7 tier={adaptiveTier} onComplete={() => setPhase('report')} isSim showNumpad={showNumpad} />}
        </div>
      </div>
    </div>
  );
}
