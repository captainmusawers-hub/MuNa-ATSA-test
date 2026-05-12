import React, { useState, useEffect, useCallback } from 'react';
import { Tier } from '../types';
import { Card, Button } from '../components/ui';
import { AcademyLayout } from '../components/academy/AcademyLayout';
import { KnowledgeCheck } from '../components/academy/KnowledgeCheck';
import { VideoTutorial } from '../components/academy/VideoTutorial';
import { recordAttempt } from '../lib/progress';
import { useLanguage } from '../lib/i18n';

// In A3, user determines where the small plane is relative to the large plane.
// Perspective: Cockpit (from Pilot's seat) vs Tower (Absolute screen coords).

const LargePlaneSVG = () => (
  <svg viewBox="0 0 100 100" className="w-full h-full text-atsa-green drop-shadow-[0_0_15px_rgba(0,242,255,0.4)]">
    {/* Velocity Vector / Heading Line */}
    <line x1="50" y1="50" x2="50" y2="-20" stroke="currentColor" strokeWidth="1" strokeDasharray="4 2" className="animate-pulse" />
    
    {/* Technical Data Block (Simulated) */}
    <g transform="translate(65, 20)" className="font-mono text-[6px] fill-current opacity-60">
      <text y="0">FL320</text>
      <text y="8">SPD450</text>
      <text y="16">SQ4512</text>
    </g>

    {/* Aircraft Silhouette - Technical Radar Symbol */}
    <path 
      d="M50 15 L55 35 L85 45 L55 50 L52 80 L65 85 L50 82 L35 85 L48 80 L45 50 L15 45 L45 35 Z" 
      fill="white" 
      stroke="currentColor" 
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Center Dot for precision */}
    <circle cx="50" cy="50" r="1.5" fill="currentColor" />
  </svg>
);

const SmallPlaneSVG = () => (
  <svg viewBox="0 0 100 100" className="w-full h-full text-atsa-amber drop-shadow-[0_0_10px_#fbbf24]">
    {/* Velocity Vector */}
    <line x1="50" y1="50" x2="50" y2="0" stroke="currentColor" strokeWidth="2" />
    
    {/* Radar Target Symbol (Square with Crosshair) */}
    <rect x="35" y="35" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2" />
    <path d="M50 30 V70 M30 50 H70" stroke="currentColor" strokeWidth="1" strokeOpacity="0.5" />
    
    {/* Inner Blip */}
    <circle cx="50" cy="50" r="6" fill="white" className="animate-pulse" />
  </svg>
);

type Direction = 'LEFT' | 'RIGHT' | 'FRONT' | 'BEHIND';
type Perspective = 'Cockpit' | 'Tower';

export default function ModuleA3({ tier, onComplete, isSim, showNumpad = true }: { tier: Tier; onComplete: () => void; isSim?: boolean; showNumpad?: boolean }) {
  const { t, language } = useLanguage();
  const [phase, setPhase] = useState<'academy' | 'check' | 'simulator'>(isSim ? 'simulator' : 'academy');
  const [academyStep, setAcademyStep] = useState(0);
  const [gameState, setGameState] = useState<'intro' | 'playing' | 'results'>('intro');
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [errors, setErrors] = useState(0);
  
  const [perspective, setPerspective] = useState<Perspective>('Tower');
  const [mainPlaneRot, setMainPlaneRot] = useState(0);
  const [smallPlanePos, setSmallPlanePos] = useState<{x: number, y: number}>({x: 0, y: 0});
  const [statementDir, setStatementDir] = useState<Direction>('FRONT');
  const [actualDirection, setActualDirection] = useState<Direction>('FRONT');
  const [correctAnswer, setCorrectAnswer] = useState<boolean>(true);
  const [guidedError, setGuidedError] = useState<{persp: Perspective, calcAns: Direction, statement: Direction, rot: number, px: number, py: number} | null>(null);

    const getConfig = () => {
        switch(tier) {
            case 'tier0': return { rounds: 5, timeLimit: 0, guidedMode: true, allowEye: true, distractions: false };
            case 'tier1': return { rounds: 10, timeLimit: 4000, guidedMode: true, allowEye: false, distractions: false };
            case 'tier2': return { rounds: 20, timeLimit: 2000, guidedMode: false, allowEye: true, distractions: false };
            case 'tier3': return { rounds: 30, timeLimit: 1200, guidedMode: false, allowEye: true, distractions: true };
            default: return { rounds: 10, timeLimit: 4000, guidedMode: false, allowEye: true, distractions: false };
        }
    };
    const config = getConfig();

    const generateScenario = useCallback(() => {
        // Frequency: 50% eye icon
        const showEye = config.allowEye && Math.random() < 0.5;
        const nextPersp: Perspective = showEye ? 'Tower' : 'Cockpit';
        setPerspective(nextPersp);

        // 1. The Assets & Layout:
        // LargePlane: MUST snap to 8 angles: 0° (Up), 45°, 90°, 135°, 180°, 225°, 270°, 315°
        const angles = [0, 45, 90, 135, 180, 225, 270, 315];
        const rot = angles[Math.floor(Math.random() * angles.length)];
        setMainPlaneRot(rot);

        // SmallPlane: randomly placed at 0°, 90°, 180°, or 270° relative to center
        const screenAngles = [0, 90, 180, 270];
        const smallPlaneAngle = screenAngles[Math.floor(Math.random() * screenAngles.length)];
        
        // Define ScreenCoords: 0°=FRONT, 90°=RIGHT, 180°=BEHIND, 270°=LEFT
        const smallPlaneDistance = 110;
        // In screen coords: 0 is Up, so x = sin, y = -cos
        const targetPosition = {
            x: Math.sin(smallPlaneAngle * Math.PI / 180) * smallPlaneDistance,
            y: -Math.cos(smallPlaneAngle * Math.PI / 180) * smallPlaneDistance
        };
        setSmallPlanePos(targetPosition);

        // 3. The Evaluation Function (checkAnswer):
        function getCorrectDirection(largePlaneAngle: number, smallAngle: number, isEyeVisible: boolean): Direction {
            if (isEyeVisible) {
                // Ignore LargePlane angle entirely
                if (smallAngle === 0) return 'FRONT';
                if (smallAngle === 90) return 'RIGHT';
                if (smallAngle === 180) return 'BEHIND';
                return 'LEFT';
            } else {
                // Calculate relative angle: RelativeAngle = (SmallPlaneAngle - LargePlaneAngle + 360) % 360;
                const relativeAngle = (smallAngle - largePlaneAngle + 360) % 360;
                if (relativeAngle === 0) return 'FRONT';
                if (relativeAngle === 90) return 'RIGHT';
                if (relativeAngle === 180) return 'BEHIND';
                return 'LEFT';
            }
        }

        const calcAnswer = getCorrectDirection(rot, smallPlaneAngle, showEye);

        const dirs: Direction[] = ['FRONT', 'BEHIND', 'LEFT', 'RIGHT'];
        const isTrue = Math.random() > 0.5;
        let statement: Direction = calcAnswer;
        if (!isTrue) {
            let others = dirs.filter(d => d !== calcAnswer);
            statement = others[Math.floor(Math.random() * others.length)];
        }

        setStatementDir(statement);
        setActualDirection(calcAnswer);
        setCorrectAnswer(isTrue);
    }, [config.allowEye]);


  const startGame = () => {
      setScore(0);
      setErrors(0);
      setRound(1);
      generateScenario();
      setGameState('playing');
  };

  const submitAnswer = useCallback((ans: boolean) => {
    if (gameState !== 'playing' || guidedError !== null) return;
    if (ans === correctAnswer) {
        setScore(s => s + 1);
        if (round >= config.rounds) setGameState('results');
        else {
            setRound(r => r + 1);
            generateScenario();
        }
    } else {
        setErrors(e => e + 1);
        if (config.guidedMode) {
            const pos = {x: smallPlanePos.x / 110, y: smallPlanePos.y / 110};
            setGuidedError({ persp: perspective, calcAns: actualDirection, statement: statementDir, rot: mainPlaneRot, px: pos.x, py: pos.y });
        } else {
            if (round >= config.rounds) setGameState('results');
            else {
                setRound(r => r + 1);
                generateScenario();
            }
        }
    }
  }, [gameState, correctAnswer, round, config.rounds, generateScenario, config.guidedMode, guidedError, perspective, statementDir, actualDirection, mainPlaneRot, smallPlanePos]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
        if (e.key === 'ArrowRight' || e.key === 't' || e.key === 'T') submitAnswer(true);
        if (e.key === 'ArrowLeft' || e.key === 'f' || e.key === 'F') submitAnswer(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [submitAnswer]);

  // Timer for Chaos Tier
  useEffect(() => {
      if (gameState === 'playing' && config.timeLimit > 0 && guidedError === null) {
          const t = setTimeout(() => {
              // Time ran out -> Error
              setErrors(e => e+1);
              if (round >= config.rounds) setGameState('results');
              else {
                  setRound(r => r+1);
                  generateScenario();
              }
          }, config.timeLimit);
          return () => clearTimeout(t);
      }
  }, [gameState, round, config.timeLimit, config.rounds, generateScenario, guidedError]);


  useEffect(() => {
    if (gameState === 'results') {
      const passed = score >= config.rounds * 0.7;
      recordAttempt('a3', score, passed);
    }
  }, [gameState, score, config.rounds]);

  if (phase === 'academy') {
    return (
      <AcademyLayout 
        title="Spatial Relationship" 
        subtitle="Mastering Frame of Reference"
        onExit={onComplete}
      >
        <div className="max-w-xl w-full flex flex-col gap-6 items-center">
          {academyStep === 0 && (
            <div className="text-center space-y-6">
              <h3 className="text-2xl font-bold text-[#3B4252]">The Strategy: Spatial Learning</h3>
              <div className="space-y-4 text-lg text-[#4C566A]">
                <p>
                  In this module, you must master <strong>The Two Realities</strong> of spatial orientation.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm mt-4">
                  <div className="p-4 bg-white/50 rounded-xl border border-atsa-green/20">
                    <h4 className="font-bold text-atsa-green flex items-center gap-2">
                       <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                       Reality 1: THE EYE
                    </h4>
                    <p className="mt-2 opacity-80">You are the <strong>Radar Controller</strong>. Ignore the plane's rotation. Up is Front, Down is Behind, Left is Left, Right is Right.</p>
                  </div>
                  <div className="p-4 bg-white/50 rounded-xl border border-atsa-amber/20">
                     <h4 className="font-bold text-atsa-amber flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064"/></svg>
                        Reality 2: NO EYE
                     </h4>
                     <p className="mt-2 opacity-80">You are the <strong>Pilot</strong>. You must mentally rotate to the cockpit. The directions are relative to the plane's nose.</p>
                  </div>
                </div>
              </div>
              <Button 
                variant="primary"
                onClick={() => setAcademyStep(1)}
              >
                ACCESS ACADEMY TRAINING
              </Button>
            </div>
          )}
          {academyStep === 1 && (
            <div className="w-full bg-white p-8 rounded shadow text-center space-y-6 border border-[#D8DEE9]">
              <VideoTutorial title="Spatial Relationship Perspectives" duration="04:10" />
              <h4 className="text-xl font-bold text-[#3B4252]">The Bulletproof Logic</h4>
              <div className="space-y-4 text-sm text-[#4C566A] text-left">
                <div className="p-3 bg-gray-50 rounded border-l-4 border-atsa-green">
                  <p className="font-bold">The Radar Rule (Eye Visible):</p>
                  <p>Right is Right. Left is Left. Top is Front. Bottom is Behind. Ignore the big plane's heading entirely.</p>
                </div>
                <div className="p-3 bg-gray-50 rounded border-l-4 border-atsa-amber">
                  <p className="font-bold">The Pilot's Rule (No Eye):</p>
                  <p>Rotate your body into the cockpit. Point your 'nose' where the plane points. Is the small plane out your left or right wing?</p>
                </div>
              </div>
              <Button variant="primary" className="w-full" onClick={() => setAcademyStep(2)}>
                READY FOR KNOWLEDGE CHECK
              </Button>
            </div>
          )}
          {academyStep === 2 && (
            <div className="text-center space-y-6">
              <h3 className="text-2xl font-bold text-[#3B4252]">Knowledge Check Pending</h3>
              <p className="text-lg text-[#4C566A]">
                Demonstrate basic understanding to unlock the Simulator.
              </p>
              <Button variant="primary" onClick={() => setPhase('check')}>
                BEGIN CHECK
              </Button>
            </div>
          )}
        </div>
      </AcademyLayout>
    );
  }

  if (phase === 'check') {
    return (
      <KnowledgeCheck 
        moduleName="Spatial Relationship"
        onPass={() => setPhase('simulator')}
        questions={[
          {
            question: "When the perspective is 'Cockpit', the correct answer depends on:",
            options: [
              "The physical left/right edges of your computer monitor",
              "Which way the wind is blowing",
              "The left/right sides of the large plane, relative to where its nose is pointing",
              "The speed of the small plane"
            ],
            correctIndex: 2,
            explanation: "Cockpit mode requires you to put yourself in the pilot's seat of the large plane."
          },
          {
            question: "If the large plane is pointing straight DOWN (180°), and the small plane is on the left side of your monitor screen (270°), where is it from the 'Cockpit' perspective?",
            options: ["FRONT", "RIGHT", "BEHIND", "LEFT"],
            correctIndex: 1,
            explanation: "In Pilot view: (SmallPlane 270 - LargePlane 180) = 90. 90 degrees is the Pilot's RIGHT."
          }
        ]}
      />
    );
  }

  if (gameState === 'intro') {
    return (
            <div className="max-w-2xl text-center space-y-8">
                <div className="flex flex-col items-center gap-2">
                    <span className="text-[10px] text-atsa-green/40 tracking-[0.5em] font-bold uppercase">Orientation_Probe</span>
                    <h2 className="text-4xl text-atsa-white font-bold tracking-[0.2em] hud-glow-text">A3::SPATIAL_REL</h2>
                </div>
                
                <div className="hud-glass p-12 border-white/10 space-y-8 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-atsa-green/30 to-transparent" />
                    
                    <div className="text-left space-y-6 text-sm font-mono">
                        <div className="flex items-center gap-3 text-atsa-green font-bold uppercase tracking-[0.3em] hud-glow-text">
                            <div className="w-2 h-2 rounded-full bg-atsa-green animate-pulse" />
                            SPACIAL_SYNCHRONIZATION
                        </div>
                        <div className="text-atsa-green/80 leading-relaxed pl-8 border-l border-white/10">
                            <p>IDENTIFY RELATIVE POSITION OF SECONDARY TARGET.</p>
                            <p className="mt-4"><span className="text-atsa-amber shadow-none">» TOWER_MODE:</span> ABSOLUTE_COORDS (UP/DOWN/L/R)</p>
                            <p><span className="text-atsa-amber shadow-none">» COCKPIT_MODE:</span> PILOT_PERSPECTIVE (NOSE_UP)</p>
                        </div>
                    </div>
                </div>

                <Button onClick={startGame} className="rounded-3xl px-16 py-8 font-bold tracking-[0.5em] text-xl shadow-[0_0_30px_rgba(57,255,20,0.15)] border border-atsa-green/40">
                    LINK_ESTABLISHED
                </Button>
            </div>
    );
  }

  if (gameState === 'results') {
      return (
        <div className="text-center space-y-6">
          <h2 className="text-3xl text-atsa-white font-bold">RADAR LOG COMPLETE</h2>
          <Card>
            <div className="grid grid-cols-2 gap-8 text-2xl">
              <div><div className="text-atsa-green/50 text-sm">HITS</div><div className="text-atsa-green">{score}</div></div>
              <div><div className="text-atsa-red/50 text-sm">MISSES</div><div className="text-atsa-red">{errors}</div></div>
            </div>
          </Card>
          <button className="border border-atsa-white text-atsa-white px-8 py-3 hover:bg-atsa-white" onClick={onComplete}>RETURN</button>
        </div>
      );
  }

  return (
    <div className="flex flex-col items-center justify-center space-y-4 sm:space-y-12 relative w-full h-full overflow-y-auto overflow-x-hidden py-4">

        {guidedError && (
          <div className="absolute inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-8 backdrop-blur-sm animate-in fade-in zoom-in duration-300">
            <Card className="max-w-2xl w-full border-atsa-amber/50 flex flex-col items-center shadow-[0_0_50px_rgba(251,191,36,0.1)] pt-12">
              <h2 className="text-2xl font-bold text-atsa-amber mb-4 uppercase text-center">{t('guided_correction')}</h2>
              
              <div className="flex gap-12 sm:gap-24 mb-8 w-full justify-center text-center">
                  <div className="flex flex-col items-center">
                      <div className="text-sm text-atsa-white/50 mb-2 uppercase">Statement</div>
                      <div className="text-3xl font-bold text-atsa-white">{t(`dir_${guidedError.statement.toLowerCase()}`) || guidedError.statement}</div>
                  </div>
                  <div className="flex flex-col items-center">
                      <div className="text-sm text-atsa-white/50 mb-2 uppercase">Actual Position</div>
                      <div className="text-3xl font-bold text-atsa-green">{t(`dir_${guidedError.calcAns.toLowerCase()}`) || guidedError.calcAns}</div>
                  </div>
              </div>

              <div className="flex flex-col items-center text-atsa-white/80 space-y-4 max-w-md text-center bg-black/50 p-6 rounded border border-atsa-white/10 mb-8">
                 {guidedError.persp === 'Tower' ? (
                     <p>
                         The <strong>EYE</strong> means you are the Radar Controller. Up is FRONT, Down is BEHIND, Left is LEFT, Right is RIGHT.
                     </p>
                 ) : (
                     <>
                         <p>
                             <strong>NO EYE</strong> means you are the Pilot. Mentally rotate so the nose points FRONT. The small plane is at your {guidedError.calcAns}.
                         </p>
                         {/* Mini visualization that rotates to upright */}
                         <div className="relative w-48 h-48 border border-atsa-white/20 rounded-full flex items-center justify-center bg-atsa-surface overflow-hidden mt-4 shadow-inner">
                             {/* Container rotates back to 0 degrees to align nose up */}
                             <div 
                                className="w-full h-full flex items-center justify-center absolute" 
                                style={{ animation: 'alignPlane 2.5s ease-in-out infinite alternate' }}
                             >
                                 <style>{`
                                     @keyframes alignPlane {
                                         0% { transform: rotate(0deg); }
                                         20% { transform: rotate(0deg); }
                                         80% { transform: rotate(${-guidedError.rot}deg); }
                                         100% { transform: rotate(${-guidedError.rot}deg); }
                                     }
                                 `}</style>
                                 <div 
                                     className="w-32 h-32 flex items-center justify-center absolute"
                                 >
                                    <div style={{ transform: `rotate(${guidedError.rot}deg)` }}>
                                       <LargePlaneSVG />
                                    </div>
                                 </div>
                                 <div 
                                     className="w-10 h-10 absolute z-20"
                                     style={{ transform: `translate(${guidedError.px * 110}px, ${guidedError.py * 110}px)` }}
                                 >
                                     <SmallPlaneSVG />
                                 </div>
                             </div>
                         </div>
                     </>
                 )}
              </div>

              <button 
                className="bg-atsa-amber text-black px-8 py-3 font-bold hover:bg-atsa-white transition-colors uppercase w-full"
                onClick={() => {
                  setGuidedError(null);
                  if (round >= config.rounds) setGameState('results');
                  else {
                      setRound(r => r + 1);
                      generateScenario();
                  }
                }}
              >
                ACKNOWLEDGE & RESUME
              </button>
            </Card>
          </div>
        )}

        <div className="flex justify-between w-full max-w-lg px-8 py-4 border border-atsa-green/30 hud-glass hud-corner-cut top-0 absolute mt-4 z-40">
            <div className="text-atsa-green/60 text-[10px] tracking-[0.2em] font-bold">TARGET_IDX::{round}/{config.rounds}</div>
            <div className="font-bold tracking-[0.3em] uppercase text-atsa-green hud-glow-text animate-pulse">
                SYNC_STATUS::ACTIVE
            </div>
            {tier === 'tier3' && <div className="text-atsa-red hud-glow-text font-bold">T-{(config.timeLimit/1000).toFixed(1)}s</div>}
        </div>

        <div className="flex flex-col items-center justify-center pt-16 sm:pt-24 w-full">
            {tier === 'tier0' && (
               <div className="hud-glass hud-corner-cut-sm px-6 py-4 rounded text-center text-[10px] font-bold tracking-[0.2em] text-atsa-white shadow-lg z-10 w-full max-w-sm mb-8 shrink-0 whitespace-pre-wrap border-atsa-white/20">
                    <div>{t('legend_eye', 'If you see an EYE: Absolute')}</div>
                    <div className="mt-2 text-atsa-amber">{t('legend_no_eye', 'If NO EYE: Relative to Plane')}</div>
               </div>
            )}

            <div className="relative w-64 h-64 sm:w-[400px] sm:h-[400px] border-2 border-atsa-green/20 rounded-full flex items-center justify-center hud-glass shadow-[0_0_50px_rgba(57,255,20,0.05)] overflow-hidden">
                {/* 4. Tier 0 Learning Visuals: Coordinate axes */}
                {tier === 'tier0' && (
                  <div 
                    className="absolute inset-0 flex items-center justify-center pointer-events-none transition-transform duration-500"
                    style={{ transform: perspective === 'Cockpit' ? `rotate(${mainPlaneRot}deg)` : 'rotate(0deg)' }}
                  >
                    <div className="w-full h-[2px] bg-atsa-green/10 absolute" />
                    <div className="h-full w-[2px] bg-atsa-green/10 absolute" />
                    <div className="absolute top-4 font-black text-[10px] text-atsa-green/40 tracking-widest uppercase">FRONT</div>
                    <div className="absolute bottom-4 font-black text-[10px] text-atsa-green/40 tracking-widest uppercase">BEHIND</div>
                    <div className="absolute left-4 font-black text-[10px] text-atsa-green/40 tracking-widest uppercase -rotate-90">LEFT</div>
                    <div className="absolute right-4 font-black text-[10px] text-atsa-green/40 tracking-widest uppercase rotate-90">RIGHT</div>
                  </div>
                )}

                {/* Crosshairs */}
                <div className="absolute inset-0 flex items-center justify-center opacity-30 pointer-events-none">
                    <div className="w-full h-px bg-atsa-green"></div>
                    <div className="h-full w-px bg-atsa-green absolute"></div>
                    <div className="absolute w-2 h-2 bg-atsa-green shadow-[0_0_10px_rgba(57,255,20,0.8)]" />
                </div>

                <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at center, transparent 30%, rgba(57, 255, 20, 0.1) 100%), repeating-linear-gradient(0deg, transparent, transparent 19px, rgba(57, 255, 20, 0.1) 20px), repeating-linear-gradient(90deg, transparent, transparent 19px, rgba(57, 255, 20, 0.1) 20px)' }}></div>

                {/* Radar Sweep Effect */}
                <div className="absolute inset-0 pointer-events-none z-30 opacity-30" style={{ 
                    background: 'conic-gradient(from 0deg at 50% 50%, rgba(0, 242, 255, 0.4) 0%, transparent 15%, transparent 100%)',
                    animation: 'radar-sweep 4s linear infinite'
                }}>
                    <style>{`
                        @keyframes radar-sweep {
                            from { transform: rotate(0deg); }
                            to { transform: rotate(360deg); }
                        }
                    `}</style>
                </div>

                {/* Component Architecture: Separate elements, strict Z-index */}
                {/* Asset 1: The 'Large Jet' (Centerpiece) */}
                <div 
                    className="w-24 h-24 sm:w-48 sm:h-48 absolute flex items-center justify-center z-10"
                    style={{ transform: `rotate(${mainPlaneRot}deg)` }}
                >
                    {/* Tier 0 Cockpit Visual Aid */}
                    {tier === 'tier0' && perspective === 'Cockpit' && (
                        <div className="absolute inset-0 border-2 border-atsa-amber/40 rounded-xl animate-pulse flex flex-col justify-between p-2">
                           <div className="flex justify-between w-full opacity-40">
                              <span className="text-[8px] font-black italic">PILOT_L</span>
                              <span className="text-[8px] font-black italic">PILOT_R</span>
                           </div>
                        </div>
                    )}
                    <LargePlaneSVG />
                </div>

                {/* Asset 2: The 'Small Target Jet' (Orbiting) */}
                <div 
                    className="w-8 h-8 sm:w-10 sm:h-10 absolute z-20"
                    style={{ transform: `translate(${smallPlanePos.x}px, ${smallPlanePos.y}px)` }}
                >
                    <SmallPlaneSVG />
                </div>
            </div>

            <div className="mt-4 sm:mt-8 flex flex-col items-center min-h-[80px] sm:min-h-[100px] z-10 w-full relative">
                {tier === 'tier3' && (
                  <div className="absolute inset-[-200px] pointer-events-none opacity-20 bg-cover bg-center mix-blend-screen" style={{backgroundImage: 'url("https://images.unsplash.com/photo-1509803874385-db7c23652552?auto=format&fit=crop&q=80&w=600")', animation: 'pulse 3s infinite'}}></div>
                )}
                <div className="text-3xl text-atsa-white tracking-[0.3em] font-black italic uppercase drop-shadow-[0_0_15px_rgba(255,255,255,0.3)] bg-white/5 border border-white/10 px-8 py-3 rounded-xl backdrop-blur-md">
                    {language === 'fa' ? (
                       statementDir === 'FRONT' ? 'جلو' : 
                       statementDir === 'BEHIND' ? 'عقب' :
                       statementDir === 'LEFT' ? 'چپ' : 'راست'
                    ) : statementDir}
                </div>
                <div className="mt-4 h-12 flex items-center justify-center">
                    {perspective === 'Tower' ? (
                         <div className="flex flex-col items-center text-atsa-green animate-pulse bg-black/50 p-2 rounded-full border border-atsa-green/50">
                            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>
                         </div>
                    ) : (
                         <div className="h-8"></div>
                    )}
                </div>
            </div>

            <div className={`flex gap-4 sm:gap-8 mt-4 w-full max-w-sm px-4 z-20 ${language === 'fa' ? 'flex-row-reverse' : ''}`}>
                <button 
                  className="flex-1 bg-atsa-green/10 text-atsa-green font-bold text-xl sm:text-2xl py-6 sm:py-8 hover:bg-atsa-green hover:text-black active:scale-95 transition-all outline-none hud-corner-cut-sm shadow-lg border border-atsa-green/50 hud-glow-green"
                  onClick={() => submitAnswer(true)}
                >
                  {language === 'fa' ? 'درست (T)' : 'TRUE (→)'}
                </button>
                <button 
                  className="flex-1 bg-atsa-red/10 text-atsa-red font-bold text-xl sm:text-2xl py-6 sm:py-8 hover:bg-atsa-red hover:text-white active:scale-95 transition-all outline-none hud-corner-cut-sm shadow-lg border border-atsa-red/50 hud-glow-red"
                  onClick={() => submitAnswer(false)}
                >
                  {language === 'fa' ? 'غلط (F)' : 'FALSE (←)'}
                </button>
            </div>
        </div>
    </div>
  );
}
