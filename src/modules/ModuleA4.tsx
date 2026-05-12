import React, { useState, useEffect, useRef } from 'react';
import { Tier } from '../types';
import { Card, Button } from '../components/ui';
import { AcademyLayout } from '../components/academy/AcademyLayout';
import { KnowledgeCheck } from '../components/academy/KnowledgeCheck';
import { VirtualNumpad } from '../components/VirtualNumpad';
import { VideoTutorial } from '../components/academy/VideoTutorial';
import { recordAttempt } from '../lib/progress';
import { useLanguage } from '../lib/i18n';
import { Crosshair, Calculator } from 'lucide-react';

// A4: The hardest mechanic. Radar with multiple moving planes, requires removal to stop collisions.
// Simultaneously, math problems appear.

interface Boid {
    id: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    targetId: number | null; // If they are intersecting path with another plane
}

export default function ModuleA4({ tier, onComplete, isSim, showNumpad = true }: { tier: Tier; onComplete: () => void; isSim?: boolean; showNumpad?: boolean }) {
    const { t, language } = useLanguage();
    const [phase, setPhase] = useState<'academy' | 'check' | 'simulator'>(isSim ? 'simulator' : 'academy');
    const [academyStep, setAcademyStep] = useState(0);
    const [gameState, setGameState] = useState<'intro'|'playing'|'results'>('intro');
    const [score, setScore] = useState(0);
    const [crashes, setCrashes] = useState(0);
    const [planes, setPlanes] = useState<Boid[]>([]);
    
    // Math Box State
    const [mathProblem, setMathProblem] = useState<{text: string, answer: number} | null>(null);
    const [mathAnswer, setMathAnswer] = useState('');
    const [guidedMath, setGuidedMath] = useState<{a: number, b: number} | null>(null);
    const [mathStreak, setMathStreak] = useState(0);
    const [currentMathInterval, setCurrentMathInterval] = useState(0);

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const requestRef = useRef<number>(0);
    const conflictsCountRef = useRef<number>(0);
    const collidingIdsRef = useRef<Set<number>>(new Set());
    const [mathLocked, setMathLocked] = useState<boolean>(false);
    const [flashRadarID, setFlashRadarID] = useState<number | null>(null);
    const [isMathFocused, setIsMathFocused] = useState(false);
    const [feedbackRadar, setFeedbackRadar] = useState(false);
    const [feedbackMath, setFeedbackMath] = useState(false);

    const getConfig = () => {
        switch(tier) {
            case 'tier0': return { planeSpeed: 0.2, density: 1, baseMathInterval: 10000, gameLength: 45000, guidedMode: true };
            case 'tier1': return { planeSpeed: 0.5, density: 2, baseMathInterval: 8000, gameLength: 45000, guidedMode: true, holdMath: true };
            case 'tier2': return { planeSpeed: 1.0, density: 6, baseMathInterval: 5000, gameLength: 60000, guidedMode: false, holdMath: false };
            case 'tier3': return { planeSpeed: 1.5, density: 9, baseMathInterval: 3000, gameLength: 90000, falseConflicts: true, guidedMode: false, holdMath: false };
            default: return { planeSpeed: 1.0, density: 6, baseMathInterval: 5000, gameLength: 60000, guidedMode: false, holdMath: false };
        }
    };
    const config = getConfig();

    const spawnPlane = (): Boid => {
        // Spawn edge logic to move across screen
        const side = Math.floor(Math.random()*4);
        let x = 0, y = 0, vx = 0, vy = 0;
        const speed = config.planeSpeed + Math.random() * 0.5;
        if(side===0) { x=Math.random()*600; y=0; vy=speed; vx=(Math.random()-0.5)*speed; }
        if(side===1) { x=600; y=Math.random()*600; vx=-speed; vy=(Math.random()-0.5)*speed; }
        if(side===2) { x=Math.random()*600; y=600; vy=-speed; vx=(Math.random()-0.5)*speed; }
        if(side===3) { x=0; y=Math.random()*600; vx=speed; vy=(Math.random()-0.5)*speed; }
        
        return {
            id: Math.floor(Math.random()*9) + 1, // 1-9
            x, y, vx, vy, targetId: null
        };
    };

    const startGame = () => {
        setScore(0);
        setCrashes(0);
        setMathStreak(0);
        setCurrentMathInterval(config.baseMathInterval);
        
        const initialPlanes = Array.from({ length: config.density }, () => spawnPlane());
        setPlanes(initialPlanes);
        generateMath();
        setGameState('playing');

        setTimeout(() => {
            setGameState('results');
        }, config.gameLength);
    };

    const generateMath = () => {
        const a = Math.floor(Math.random()*90) + 10; // 10-99
        const b = Math.floor(Math.random()*90) + 10; // 10-99
        setMathProblem({ text: `${a} + ${b}`, answer: a+b });
    };

    const triggerRadarFeedback = () => {
        setFeedbackRadar(true);
        setTimeout(() => setFeedbackRadar(false), 300);
    };

    const triggerMathFeedback = () => {
        setFeedbackMath(true);
        setTimeout(() => setFeedbackMath(false), 300);
    };

    const confirmNoCollision = () => {
        if (conflictsCountRef.current === 0) {
            setScore(s => s + 1);
        } else {
            setScore(s => s - 1);
        }
        setFlashRadarID(0);
        setTimeout(() => setFlashRadarID(null), 200);
        if (config.guidedMode) {
            setMathLocked(true);
            setTimeout(() => setMathLocked(false), 500);
        }
    };

    const clearPlane = (targetId: number) => {
        setPlanes(current => {
            const toDelete = current.find(p => p.id === targetId);
            if (toDelete) {
                setScore(s => s + 1);
                const newPlanes = current.filter(p => p.id !== targetId);
                newPlanes.push(spawnPlane());
                return newPlanes;
            }
            return current;
        });
        setFlashRadarID(targetId);
        setTimeout(() => setFlashRadarID(null), 200);
        if (config.guidedMode) {
            setMathLocked(true);
            setTimeout(() => setMathLocked(false), 500);
        }
    };

    const submitMath = () => {
        if (!mathProblem) return;
        if (parseInt(mathAnswer) === mathProblem.answer) {
            setScore(s => s + 5);
            setMathProblem(null);
            setMathAnswer('');
            setMathStreak(prev => {
                const next = prev + 1;
                if (next % 3 === 0) {
                    setCurrentMathInterval(curr => Math.max(1000, curr * 0.9));
                }
                return next;
            });
            if (config.holdMath) setTimeout(generateMath, 2000);
        } else {
            setMathStreak(0);
            if (config.guidedMode) {
                const [a, b] = mathProblem.text.split('+').map(s => parseInt(s.trim()));
                setGuidedMath({ a, b });
            }
            setMathAnswer('');
        }
        setIsMathFocused(false);
    };

    const handleInputRouting = (key: string, isFromTouch: boolean = false) => {
        if (gameState !== 'playing' || guidedMath !== null) return;

        if (key === 'Enter') {
            submitMath();
            return;
        }

        if (key === 'Delete' || key === 'Backspace') {
            setMathAnswer('');
            return;
        }

        if (/[0-9]/.test(key)) {
            const num = parseInt(key);

            // PC Logic (Focus Priority)
            if (!isFromTouch && isMathFocused) {
                setMathAnswer(prev => prev + key);
                triggerMathFeedback();
                return;
            }

            // Radar Priority Logic (Touch and Unfocused PC)
            if (num > 0) {
                if (collidingIdsRef.current.has(num)) {
                    clearPlane(num);
                    triggerRadarFeedback();
                } else {
                    setMathAnswer(prev => prev + key);
                    triggerMathFeedback();
                }
            } else if (num === 0) {
                if (conflictsCountRef.current === 0) {
                    confirmNoCollision();
                    triggerRadarFeedback();
                } else {
                    setMathAnswer(prev => prev + key);
                    triggerMathFeedback();
                }
            }
        }
    };

    useEffect(() => {
        if(gameState !== 'playing' || config.holdMath || currentMathInterval === 0) return;

        let interval = setInterval(() => {
            if(!mathProblem) generateMath();
        }, currentMathInterval);

        return () => clearInterval(interval);
    }, [gameState, mathProblem, currentMathInterval, config.holdMath]);

    // Handle Input
    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            handleInputRouting(e.key, false);
        };

        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [gameState, mathProblem, mathAnswer, isMathFocused]);

    // Engine loop
    const updatePhysics = () => {
        if(gameState !== 'playing') return;

        setPlanes(current => {
            let next = [...current];
            let crashOccurred = false;

            // Update Positions
            next.forEach(p => {
                p.x += p.vx;
                p.y += p.vy;
            });

            // Predict conflicts for Tier 0 and input routing
            const conflicts: {x: number, y: number}[] = [];
            const upcomingCollisions = new Set<number>();
            
            const testPlanes = next.map(p => ({...p}));
            for(let t=0; t<150; t+=5) {
                testPlanes.forEach(p => { p.x += p.vx*5; p.y += p.vy*5; });
                for(let i=0; i<testPlanes.length; i++) {
                    for(let j=i+1; j<testPlanes.length; j++) {
                        const dx = testPlanes[i].x - testPlanes[j].x;
                        const dy = testPlanes[i].y - testPlanes[j].y;
                        if(Math.sqrt(dx*dx + dy*dy) < 15) {
                            if (testPlanes[i].x > 0 && testPlanes[i].x < 600 && testPlanes[i].y > 0 && testPlanes[i].y < 600) {
                                conflicts.push({x: testPlanes[i].x, y: testPlanes[i].y});
                                upcomingCollisions.add(testPlanes[i].id);
                                upcomingCollisions.add(testPlanes[j].id);
                            }
                        }
                    }
                }
            }
            conflictsCountRef.current = conflicts.length;
            collidingIdsRef.current = upcomingCollisions;

            // Check Collisions
            for(let i=0; i<next.length; i++) {
                for(let j=i+1; j<next.length; j++) {
                    const dx = next[i].x - next[j].x;
                    const dy = next[i].y - next[j].y;
                    const dist = Math.sqrt(dx*dx + dy*dy);
                    if(dist < 15) { // Collision Radius
                        crashOccurred = true;
                        // Remove both
                        next = next.filter(p => p.id !== next[i].id && p.id !== next[j].id);
                        next.push(spawnPlane());
                        next.push(spawnPlane());
                        break;
                    }
                }
                if(crashOccurred) break;
            }

            if(crashOccurred) setCrashes(c => c+1);

            // respawn offscreen
            next.forEach(p => {
                if(p.x < -50 || p.x > 650 || p.y < -50 || p.y > 650) {
                    Object.assign(p, spawnPlane());
                }
            });

            // Draw phase
            const canvas = canvasRef.current;
            if(canvas) {
                const ctx = canvas.getContext('2d');
                if(ctx) {
                    ctx.clearRect(0,0,600,600);
                    
                    // Draw Radar rings
                    ctx.strokeStyle = 'rgba(57, 255, 20, 0.15)';
                    ctx.lineWidth = 1;
                    ctx.beginPath(); ctx.arc(300, 300, 100, 0, Math.PI*2); ctx.stroke();
                    ctx.beginPath(); ctx.arc(300, 300, 200, 0, Math.PI*2); ctx.stroke();
                    ctx.beginPath(); ctx.arc(300, 300, 300, 0, Math.PI*2); ctx.stroke();

                    // Radial lines
                    ctx.strokeStyle = 'rgba(57, 255, 20, 0.05)';
                    for(let i=0; i<360; i+=30) {
                        const rad = i * Math.PI / 180;
                        ctx.beginPath();
                        ctx.moveTo(300, 300);
                        ctx.lineTo(300 + Math.cos(rad) * 300, 300 + Math.sin(rad) * 300);
                        ctx.stroke();
                    }
                    
                    // Draw conflict points
                    if (config.guidedMode) {
                        conflicts.forEach(c => {
                            ctx.strokeStyle = 'rgba(255, 49, 49, 0.6)';
                            ctx.lineWidth = 2;
                            ctx.beginPath();
                            ctx.arc(c.x, c.y, 25, 0, Math.PI*2);
                            ctx.stroke();
                            
                            // Reticle lines
                            ctx.beginPath();
                            ctx.moveTo(c.x - 35, c.y); ctx.lineTo(c.x - 15, c.y);
                            ctx.moveTo(c.x + 35, c.y); ctx.lineTo(c.x + 15, c.y);
                            ctx.moveTo(c.x, c.y - 35); ctx.lineTo(c.x, c.y - 15);
                            ctx.moveTo(c.x, c.y + 35); ctx.lineTo(c.x, c.y + 15);
                            ctx.stroke();

                            ctx.fillStyle = 'rgba(255, 49, 49, 0.1)';
                            ctx.fill();
                        });
                    }
                
                // Draw planes
                next.forEach(p => {
                    const isColliding = collidingIdsRef.current.has(p.id);
                    
                    ctx.fillStyle = isColliding ? '#ff3131' : '#39ff14';
                    ctx.shadowBlur = isColliding ? 15 : 0;
                    ctx.shadowColor = isColliding ? '#ff3131' : 'transparent';

                    // Aircraft body
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 6, 0, Math.PI*2);
                    ctx.fill();
                    ctx.shadowBlur = 0;

                    // Header line
                    ctx.strokeStyle = isColliding ? 'rgba(255, 49, 49, 0.8)' : 'rgba(57,255,20,0.6)';
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(p.x + p.vx*15, p.y + p.vy*15);
                    ctx.stroke();

                    // Tag
                    ctx.fillStyle = isColliding ? '#ff3131' : '#39ff14';
                    ctx.font = 'bold 10px Roboto Mono, monospace';
                    ctx.textAlign = 'left';
                    ctx.fillText(`ID:${p.id}`, p.x + 10, p.y - 10);
                    ctx.font = '8px Roboto Mono, monospace';
                    ctx.fillText(`${Math.abs(Math.round(p.vx*100))}KT`, p.x + 10, p.y);
                });
            }
        }
        
        return next;
    });

    requestRef.current = requestAnimationFrame(updatePhysics);
};

    useEffect(() => {
        if (phase !== 'simulator') return;
        requestRef.current = requestAnimationFrame(updatePhysics);
        return () => cancelAnimationFrame(requestRef.current);
    }, [phase, gameState, planes]);


    useEffect(() => {
        if (gameState === 'results') {
            const passed = crashes <= 1; // Tolerance of 1 crash
            recordAttempt('a4', score, passed, { crashes });
        }
    }, [gameState, score, crashes]);

    if (phase === 'academy') {
        return (
          <AcademyLayout 
            title="ATC Collision Simulation" 
            subtitle="Prioritization Under Maximum Stress"
            onExit={onComplete}
          >
            <div className="max-w-xl w-full flex flex-col gap-6 items-center">
              {academyStep === 0 && (
                <div className="text-center space-y-6">
                  <h3 className="text-2xl font-bold text-[#3B4252]">The Strategy</h3>
                  <p className="text-lg text-[#4C566A]">
                    You will manage a radar with moving dots. Simultaneously, math problems require solving. You must delete planes on collision courses using their Numpad ID while answering math.
                  </p>
                  <Button 
                    variant="primary"
                    onClick={() => setAcademyStep(1)}
                  >
                    SHOW ME THE GOLDEN RULES
                  </Button>
                </div>
              )}
              {academyStep === 1 && (
                <div className="w-full bg-white p-8 rounded shadow text-center space-y-6 border border-[#D8DEE9]">
                  <VideoTutorial title="ATC Collision Prioritization" duration="05:25" />
                  <h4 className="text-xl font-bold text-[#3B4252]">Trajectory Prediction</h4>
                  {/* Simplistic radar drawing for academy */}
                  <div className="relative w-48 h-48 border border-[#4C566A] rounded-full mx-auto overflow-hidden bg-[#2E3440]">
                    <div className="absolute top-8 left-8 w-4 h-4 rounded-full bg-[#A3BE8C] flex items-center justify-center text-[10px] text-white">4</div>
                    <div className="absolute top-8 right-8 w-4 h-4 rounded-full bg-[#BF616A] flex items-center justify-center text-[10px] text-white">7</div>
                    {/* Trajectory lines converging */}
                    <svg className="absolute inset-0 w-full h-full">
                      <line x1="40" y1="40" x2="100" y2="150" stroke="#A3BE8C" strokeDasharray="4" strokeWidth="2" />
                      <line x1="150" y1="40" x2="100" y2="150" stroke="#BF616A" strokeDasharray="4" strokeWidth="2" />
                      <circle cx="100" cy="150" r="10" fill="none" stroke="red" className="animate-ping" />
                    </svg>
                  </div>
                  <div className="pt-4 border-t border-[#E5E9F0]">
                    <h4 className="text-xl font-bold text-[#BF616A] mb-4">Rule 1: Always Prevent Collisions First.</h4>
                    <p className="text-[#4C566A] mb-2">Rule 2: Answer math second.</p>
                    <p className="text-[#4C566A] text-sm">Follow the "velocity lines". If two lines cross, and the dots are equidistant from the cross point, they will crash. Hit [4] or [7] to delete one.</p>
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
                    Demonstrate basic priority understanding to unlock the Simulator.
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
            moduleName="ATC Collision Simulation"
            onPass={() => setPhase('simulator')}
            questions={[
              {
                question: "You see two planes on a crash course, but you have 2 seconds left to answer a complex math problem. What do you do?",
                options: [
                  "Finish the math problem quickly, then delete the plane",
                  "Ignore the math problem, look at your numpad, and delete the plane",
                  "Delete both planes just to be safe",
                  "Wait to see if they actually crash"
                ],
                correctIndex: 1,
                explanation: "Collisions are catastrophic failures. A missed math problem is a minor score penalty. ALWAYS prioritize airspace safety."
              },
              {
                question: "If two planes have intersecting paths, will they definitely crash?",
                options: [
                  "Yes, paths always mean crash",
                  "Only if they will reach the intersection point at the exact same time",
                  "No, planes never crash in this test"
                ],
                correctIndex: 1,
                explanation: "This is a 'False Conflict'. If they are at different speeds or distances from the intersection, one will pass behind the other. Deleting non-crashing planes penalizes you."
              }
            ]}
          />
        );
      }

    const toFarsiDigits = (str: string) => {
        if (language !== 'fa') return str;
        const farsiDigits = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
        return str.replace(/\d/g, x => farsiDigits[parseInt(x)]);
    };

    if(gameState === 'intro') {
        return (
            <div className="max-w-2xl text-center space-y-8">
                <div className="flex flex-col items-center gap-2">
                    <span className="text-[10px] text-atsa-green/40 tracking-[0.5em] font-bold uppercase">Mission_Descriptor</span>
                    <h2 className="text-4xl text-atsa-white font-bold tracking-[0.2em] hud-glow-text">A4::COLLISION_SIM</h2>
                </div>
                
                <div className="hud-glass p-12 border-white/10 space-y-8 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-atsa-red/30 to-transparent" />
                    
                    <div className="text-left space-y-6 text-sm font-mono">
                        <div className="flex items-center gap-3 text-atsa-red font-bold uppercase tracking-[0.3em]">
                            <div className="w-2 h-2 rounded-full bg-atsa-red animate-ping" />
                            HIGH_STRESS_ENVIRONMENT
                        </div>
                        <div className="text-atsa-green/80 leading-relaxed pl-8 border-l border-white/10">
                            <p>01. AIRCRAFT_TRAVERSAL_ACTIVE</p>
                            <p>02. CONFLICT_PREDICTION_MANDATORY: Ident ID clears target.</p>
                            <p>03. PARALLEL_COMPUTATION: Resolve math vectors to maintain parity.</p>
                        </div>
                        <p className="text-atsa-amber/60 italic text-xs pt-4 border-t border-white/5">
                            {" >> "} CRITICAL: Prioritize airspace integrity over secondary computation.
                        </p>
                    </div>
                </div>

                <Button variant="danger" size="lg" onClick={startGame} className="rounded-3xl px-16 py-8 font-bold tracking-[0.5em] text-xl shadow-[0_0_30px_rgba(255,49,49,0.2)]">
                    INITIALIZE_CORE
                </Button>
            </div>
        );
    }

    if(gameState === 'results') {
        return (
            <div className="text-center space-y-6">
                <h2 className="text-4xl text-atsa-red font-bold uppercase">Simulation Concluded</h2>
                <Card>
                    <div className="grid grid-cols-2 gap-8 text-2xl">
                        <div>
                            <div className="text-atsa-green/50 text-sm">OPERATIONS SCORE</div>
                            <div className="text-atsa-green">{score}</div>
                        </div>
                        <div>
                            <div className="text-atsa-red/50 text-sm">CRITICAL FAILURES (CRASHES)</div>
                            <div className="text-atsa-red text-shadow-red">{crashes}</div>
                        </div>
                        <div className="col-span-2 border-t border-atsa-white/20 pt-4 text-left">
                            <span className="text-[10px] uppercase text-atsa-amber/60 block mb-2">Check Airman Debrief</span>
                            {crashes === 0 ? (
                                <p className="text-sm text-atsa-green/80">Excellent target prioritization. You successfully decoupled math distraction from airspace safety.</p>
                            ) : (
                                <p className="text-sm text-atsa-red/80">Analysis: Task saturation detected. You allowed airspace conflicts while distracted by computations. Refer back to Rule 1.</p>
                            )}
                            {tier === 'tier0' && (
                              <div className="bg-atsa-amber/10 text-atsa-amber p-4 rounded mt-4 border border-atsa-amber/30 text-sm">
                                   <span className="font-bold uppercase tracking-widest block mb-2">Math Tip / نکته ریاضی</span>
                                   <p dir={language === 'fa' ? 'rtl' : 'ltr'}>
                                       {language === 'fa' ? "برای تقریب زدن سریع، اعداد را نزدیک‌ترین ده‌گان رند کنید." : "For rapid estimation, round numbers to the nearest tenth."}
                                   </p>
                              </div>
                            )}
                        </div>
                    </div>
                </Card>
                <button className="border border-atsa-white text-atsa-white px-8 py-3 hover:bg-atsa-white hover:text-black" onClick={onComplete}>OVERRIDE TO MAIN</button>
            </div>
        );
    }

    return (
        <div className="flex flex-col w-full h-full relative overflow-hidden">
            {crashes > 0 && <div className="absolute top-2 right-2 text-atsa-red text-sm font-bold animate-pulse z-50 bg-black/50 px-2 py-1 rounded">COLLISION x{crashes}</div>}
            
            {guidedMath && (
                <div className="absolute inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center p-8 backdrop-blur-sm animate-in fade-in zoom-in duration-300">
                    <Card className="max-w-2xl w-full border-atsa-amber/50 flex flex-col items-center shadow-[0_0_50px_rgba(251,191,36,0.1)]">
                        <h2 className="text-2xl font-bold text-atsa-amber mb-4 uppercase text-center">{t('guided_correction')}</h2>
                        <h3 className="text-xl text-atsa-white mb-6 uppercase tracking-widest text-center">Rounding to 10s</h3>
                        <div className="flex justify-between items-center w-full my-4 px-4 sm:px-12">
                            <div className="flex flex-col items-center mb-4">
                                <span className="text-3xl font-bold text-atsa-white bg-red-900/40 px-4 py-2 rounded">{toFarsiDigits(guidedMath.a.toString())}</span>
                                <span className="text-sm mt-2 text-atsa-white/50">Raw</span>
                            </div>
                            <div className="text-2xl font-bold text-atsa-amber mx-2">+</div>
                            <div className="flex flex-col items-center mb-4">
                                <span className="text-3xl font-bold text-atsa-white bg-red-900/40 px-4 py-2 rounded">{toFarsiDigits(guidedMath.b.toString())}</span>
                                <span className="text-sm mt-2 text-atsa-white/50">Raw</span>
                            </div>
                        </div>

                        <div className="text-center w-full my-4 font-bold text-atsa-green animate-[pulse_2s_infinite]">
                            ↓ THINK ↓
                        </div>

                        <div className="flex justify-between items-center w-full my-4 px-4 sm:px-12">
                            <div className="flex flex-col items-center mb-4">
                                <span className="text-4xl font-bold text-atsa-green bg-green-900/40 px-6 py-3 rounded-xl border border-atsa-green/50">
                                    {toFarsiDigits((Math.round(guidedMath.a / 10) * 10).toString())}
                                </span>
                                <span className="text-sm mt-2 text-atsa-green/80">Rounded</span>
                            </div>
                            <div className="text-2xl font-bold text-atsa-amber mx-2">+</div>
                            <div className="flex flex-col items-center mb-4">
                                <span className="text-4xl font-bold text-atsa-green bg-green-900/40 px-6 py-3 rounded-xl border border-atsa-green/50">
                                    {toFarsiDigits((Math.round(guidedMath.b / 10) * 10).toString())}
                                </span>
                                <span className="text-sm mt-2 text-atsa-green/80">Rounded</span>
                            </div>
                        </div>

                        <div className="text-4xl font-bold text-atsa-white mt-4 border-b-2 border-atsa-white pb-2" dir="ltr">
                            ≈ {toFarsiDigits(((Math.round(guidedMath.a / 10) * 10) + (Math.round(guidedMath.b / 10) * 10)).toString())}
                        </div>

                        <p className="text-center text-atsa-white/80 mt-8 mb-4 max-w-md">
                            {t('rounding_lesson')}
                        </p>
                        <p className="text-center text-atsa-amber font-bold mb-8 max-w-md bg-black/50 p-4 border border-atsa-amber/30 rounded">
                            {t('rounding_example')
                                .replace('$A', toFarsiDigits(guidedMath.a.toString()))
                                .replace('$B', toFarsiDigits(guidedMath.b.toString()))
                                .replace('$C', toFarsiDigits((Math.round(guidedMath.a / 10) * 10).toString()))
                                .replace('$D', toFarsiDigits((Math.round(guidedMath.b / 10) * 10).toString()))
                                .replace('$E', toFarsiDigits(((Math.round(guidedMath.a / 10) * 10) + (Math.round(guidedMath.b / 10) * 10)).toString()))
                            }
                        </p>
                        <button 
                            className="bg-atsa-amber text-black px-8 py-3 font-bold hover:bg-atsa-white transition-colors uppercase w-full"
                            onClick={() => {
                                setGuidedMath(null);
                                if (config.holdMath) {
                                    setTimeout(generateMath, 1000);
                                }
                            }}
                        >
                            ACKNOWLEDGE & RESUME
                        </button>
                    </Card>
                </div>
            )}

            {/* Instruction Panel for learning the split (Tier 0 Academy) */}
            {tier === 'tier0' && (
               <div className="px-4 mt-2 mb-[-1rem] z-20 w-full max-w-md mx-auto text-center shrink-0">
                    <div className="bg-black/50 border border-atsa-amber/30 text-atsa-amber p-2 rounded text-xs sm:text-sm font-bold shadow-lg">
                        {language === 'fa' 
                            ? 'اعداد ابتدا هواپیماها را پاک میکنند؛\nفقط اعداد استفاده نشده در بخش ریاضی وارد میشوند.'
                            : 'Numbers clear planes first;\nonly unused numbers fill math.'}
                    </div>
               </div>
            )}

            {/* Top Stage (Radar) */}
            <div className="flex-1 flex items-center justify-center relative w-full overflow-hidden p-4">
                {/* Tactical Map Decorations */}
                <div className="absolute top-10 left-10 text-[8px] text-atsa-green/40 uppercase tracking-widest font-bold">Grid: LN-88-A</div>
                <div className="absolute top-10 right-10 text-[8px] text-atsa-red/40 uppercase tracking-widest font-bold">Conflict Detection: Enabled</div>

                <div className="relative w-full max-w-[500px] aspect-square border-2 border-atsa-green/20 rounded-full overflow-hidden shadow-[0_0_50px_rgba(57,255,20,0.1)] mx-auto hud-glass">
                    {/* Scanned Map Background Effect */}
                    <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at center, transparent 30%, rgba(57, 255, 20, 0.1) 100%), repeating-linear-gradient(0deg, transparent, transparent 19px, rgba(57, 255, 20, 0.05) 20px), repeating-linear-gradient(90deg, transparent, transparent 19px, rgba(57, 255, 20, 0.05) 20px)' }}></div>
                    
                    {/* Flash overlay for radar */}
                    {flashRadarID !== null && (
                        <div className="absolute inset-0 bg-atsa-green/20 pointer-events-none z-30 mix-blend-screen" 
                             style={{animation: 'fadeOut 0.2s ease-out forwards'}}>
                            <style>{`
                                @keyframes fadeOut {
                                    from { opacity: 1; }
                                    to { opacity: 0; }
                                }
                            `}</style>
                        </div>
                    )}
                    {/* The canvas uses logical width 600x600, scaled down via CSS 100% width/height */}
                    <canvas ref={canvasRef} width={600} height={600} className="w-full h-full block relative z-10" />
                    {/* Radar Sweep Animation */}
                    <div className="absolute top-1/2 left-1/2 w-[50%] h-[50%] origin-top-left bg-gradient-to-br from-atsa-green/20 to-transparent animate-[spin_4s_linear_infinite] z-20" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }}></div>
                </div>
            </div>

            {/* Middle Overlay: Math Box (Targeting Reticle) */}
            <div className="w-full px-4 mb-4 flex justify-center z-20">
                <div 
                    onClick={() => setIsMathFocused(true)}
                    className={`relative w-full max-w-md border-2 p-3 flex justify-between items-center shadow-lg h-20 transition-all duration-300 rounded-3xl cursor-pointer hud-glass 
                        ${mathLocked ? 'border-gray-600 grayscale opacity-50' : isMathFocused ? 'border-atsa-green shadow-[0_0_20px_rgba(57,255,20,0.4)]' : 'border-atsa-green/50 hud-glow-green'}
                    `}
                >
                    
                    {/* Targeting Reticle Corners */}
                    <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-atsa-green/60" />
                    <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-atsa-green/60" />
                    <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-atsa-green/60" />
                    <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-atsa-green/60" />

                    <div className={`text-[8px] font-bold uppercase tracking-widest w-20 leading-tight ${mathLocked ? 'text-gray-500' : 'text-atsa-green/60'}`}>
                      {isMathFocused ? 'FOCUS://' : 'TARGETING://'}<br/>CALC_TASK
                    </div>
                    
                    {mathProblem ? (
                        <div className="flex items-center gap-6 flex-1 justify-center">
                            <div className={`text-2xl sm:text-3xl font-mono hud-glow-text ${mathLocked ? 'text-gray-400' : 'text-atsa-white'}`} dir="ltr">{toFarsiDigits(mathProblem.text)} =</div>
                            <div className={`text-3xl sm:text-4xl font-mono min-w-[3ch] border-b-2 text-center transition-colors ${mathLocked ? 'text-gray-500 border-gray-600' : 'text-atsa-amber border-atsa-amber/50 hud-glow-text-amber'}`}>
                                {toFarsiDigits(mathAnswer)}<span className={mathLocked ? '' : 'animate-pulse'}>{isMathFocused ? '█' : '_'}</span>
                            </div>
                        </div>
                    ) : (
                        <div className={`text-xs sm:text-sm tracking-[0.3em] font-bold animate-pulse flex-1 text-center ${mathLocked ? 'text-gray-500' : 'text-atsa-green/50'}`}>ACQUIRING DATA...</div>
                    )}

                    <div className="absolute top-1 right-2 text-[6px] text-atsa-green/30 tracking-tighter">TASK_ID::882-A4</div>
                </div>
            </div>

            {/* Bottom Numpad */}
            <div className={`w-full max-w-md mx-auto z-10 shrink-0 ${showNumpad ? 'block' : 'md:hidden'}`}>
                <div className="flex justify-center gap-4 mb-2">
                    <div className={`flex items-center gap-2 px-3 py-1 rounded-full border transition-all duration-300 ${feedbackRadar ? 'bg-atsa-green text-black border-atsa-green' : 'bg-black/40 text-atsa-green/40 border-atsa-green/20'}`}>
                        <Crosshair size={14} />
                        <span className="text-[10px] font-bold font-mono">RADAR</span>
                    </div>
                    <div className={`flex items-center gap-2 px-3 py-1 rounded-full border transition-all duration-300 ${feedbackMath ? 'bg-atsa-amber text-black border-atsa-amber' : 'bg-black/40 text-atsa-amber/40 border-atsa-amber/20'}`}>
                        <Calculator size={14} />
                        <span className="text-[10px] font-bold font-mono">MATH</span>
                    </div>
                </div>
                <VirtualNumpad 
                    showSpecialKeys={true} 
                    onKeyPress={(key) => {
                       handleInputRouting(key, true);
                    }}
                />
            </div>
        </div>
    );
}

