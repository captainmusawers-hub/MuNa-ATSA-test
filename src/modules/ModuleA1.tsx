import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Tier } from '../types';
import { Button, Card } from '../components/ui';
import { AcademyLayout } from '../components/academy/AcademyLayout';
import { KnowledgeCheck } from '../components/academy/KnowledgeCheck';
import { VirtualNumpad } from '../components/VirtualNumpad';
import { VideoTutorial } from '../components/academy/VideoTutorial';
import { recordAttempt } from '../lib/progress';
import { useLanguage } from '../lib/i18n';

export default function ModuleA1({ tier, onComplete, isSim, showNumpad = true }: { tier: Tier; onComplete: () => void; isSim?: boolean; showNumpad?: boolean }) {
  const { t, language } = useLanguage();
  const [phase, setPhase] = useState<'academy' | 'check' | 'simulator'>(isSim ? 'simulator' : 'academy');
  const [gameState, setGameState] = useState<'intro' | 'playing' | 'results'>('intro');
  const [academyStep, setAcademyStep] = useState(0);

  // ... rest of state
  const [actualCurrent, setActualCurrent] = useState<number | null>(null);
  const [actualPrevious, setActualPrevious] = useState<number | null>(null);
  const [displayVisible, setDisplayVisible] = useState(true);
  const [score, setScore] = useState(0);
  const [errors, setErrors] = useState(0);
  const [missed, setMissed] = useState(0);
  const [errorTypes, setErrorTypes] = useState({ echo: 0, addition: 0, other: 0 });
  const [digitCount, setDigitCount] = useState(0);
  const [flashHighlight, setFlashHighlight] = useState<'success' | 'error' | null>(null);
  const [guidedError, setGuidedError] = useState<{prev: number, curr: number, expected: number, input: number} | null>(null);

  const hasAnsweredRef = useRef(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const getConfig = () => {
    switch (tier) {
      case 'tier0': return { displayTime: 5000, totalDigits: 10, blankTime: 500, maxNumber: 9, guidedMode: true };
      case 'tier1': return { displayTime: 2000, totalDigits: 15, blankTime: 500, maxNumber: 9, guidedMode: false };
      case 'tier2': return { displayTime: 1200, totalDigits: 30, blankTime: 300, maxNumber: 9, guidedMode: false };
      case 'tier3': return { displayTime: 700, totalDigits: 50, blankTime: 200, maxNumber: 9, randomizeInterval: true, guidedMode: false };
      default: return { displayTime: 2000, totalDigits: 15, blankTime: 500, maxNumber: 9, guidedMode: false };
    }
  };

  const config = getConfig();

  const generateDigit = () => Math.floor(Math.random() * config.maxNumber) + 1;

  const startGame = () => {
    setScore(0);
    setErrors(0);
    setMissed(0);
    setErrorTypes({ echo: 0, addition: 0, other: 0 });
    setDigitCount(1);
    const firstDigit = generateDigit();
    setActualCurrent(firstDigit);
    setActualPrevious(null);
    setDisplayVisible(true);
    hasAnsweredRef.current = true; // No answer expected for first anchor digit
    setGameState('playing');
  };

  const advanceSequence = useCallback(() => {
      setActualCurrent(prevCurr => {
          setActualPrevious(prevCurr);
          return generateDigit();
      });
      setDigitCount(c => c + 1);
      hasAnsweredRef.current = false;
  }, []);

  useEffect(() => {
     if (gameState !== 'playing' || guidedError !== null) return;
     if (digitCount > config.totalDigits + 1) { // 1 anchor + N questions
        setGameState('results');
        return;
     }

     if (config.guidedMode) {
        setDisplayVisible(true);
        if (digitCount === 1) {
            // Anchor digit in guided mode. Show for some time then auto-advance to first question
            const timer = setTimeout(() => {
                advanceSequence();
            }, 2000); 
            return () => clearTimeout(timer);
        }
        return; // wait for input
     }

     setDisplayVisible(true);
     hasAnsweredRef.current = digitCount === 1; // no answer for anchor

     let displayT = config.displayTime;
     if (config.randomizeInterval) {
        displayT += (Math.random() * 400 - 200);
     }

     let isMounted = true;
     const timer1 = setTimeout(() => {
         if (!isMounted) return;
         setDisplayVisible(false);
         const timer2 = setTimeout(() => {
             if (!isMounted) return;
             if (!hasAnsweredRef.current && digitCount > 1) {
                 setMissed(m => m + 1);
             }
             advanceSequence();
         }, config.blankTime);
         timeoutRef.current = timer2;
     }, displayT);
     timeoutRef.current = timer1;

     return () => {
         isMounted = false;
         if (timeoutRef.current) clearTimeout(timeoutRef.current);
     };
  }, [digitCount, gameState, config.guidedMode, config.totalDigits, config.displayTime, config.blankTime, config.randomizeInterval, guidedError, advanceSequence]);

  const handleInput = useCallback((e: KeyboardEvent) => {
    if (gameState !== 'playing' || guidedError !== null || digitCount <= 1 || actualCurrent === null || actualPrevious === null) return;
    
    // Accept only 0-9
    if (!/^[0-9]$/.test(e.key)) return;
    
    // We only process one answer per digit cycle.
    if (hasAnsweredRef.current) return;
    
    hasAnsweredRef.current = true;
    const inputVal = parseInt(e.key, 10);
    const expectedDiff = Math.abs(actualCurrent - actualPrevious);
    
    if (inputVal === expectedDiff) {
        setScore(s => s + 1);
        setFlashHighlight('success');
        
        setTimeout(() => setFlashHighlight(null), 150);
        advanceSequence();
    } else {
        setErrors(err => err + 1);
        setErrorTypes(types => {
          const addition = actualCurrent + actualPrevious;
          if (inputVal === actualCurrent || inputVal === actualPrevious) return { ...types, echo: types.echo + 1 };
          if (inputVal === addition % 10 || inputVal === addition) return { ...types, addition: types.addition + 1 };
          return { ...types, other: types.other + 1 };
        });
        
        if (config.guidedMode) {
            setGuidedError({ 
                prev: actualPrevious!, 
                curr: actualCurrent!, 
                expected: Math.abs(actualCurrent! - actualPrevious!), 
                input: inputVal 
            });
        } else {
            setFlashHighlight('error');
            setTimeout(() => setFlashHighlight(null), 150);
            advanceSequence();
        }
    }
  }, [gameState, digitCount, actualCurrent, actualPrevious, guidedError, config.guidedMode, advanceSequence]);

  useEffect(() => {
    window.addEventListener('keydown', handleInput);
    return () => window.removeEventListener('keydown', handleInput);
  }, [handleInput]);

  useEffect(() => {
    if (gameState === 'results') {
      const accuracy = ((score / Math.max(1, score + errors + missed)) * 100).toFixed(1);
      const passed = score >= config.totalDigits * 0.7;
      recordAttempt('a1', score, passed, { errors, missed, accuracy: parseFloat(accuracy), errorTypes });
    }
  }, [gameState, score, config.totalDigits, errors, missed, errorTypes]);

  if (phase === 'academy') {
    return (
      <AcademyLayout 
        title="Difference Calculation" 
        subtitle="Mastering Mental Math Under Pressure"
        onExit={onComplete}
      >
        <div className="max-w-xl w-full flex flex-col gap-6 items-center">
          {academyStep === 0 && (
            <div className="text-center space-y-6">
              <h3 className="text-2xl font-bold text-[#3B4252]">The Strategy</h3>
              <p className="text-lg text-[#4C566A]">
                In this module, you will see a continuous stream of digits. Your goal is to calculate the absolute difference between the <strong>current</strong> digit and the <strong>previous</strong> digit.
              </p>
              <button 
                className="px-6 py-3 bg-[#5E81AC] text-white font-bold rounded shadow hover:bg-[#81A1C1]"
                onClick={() => setAcademyStep(1)}
              >
                SHOW ME AN EXAMPLE
              </button>
            </div>
          )}
          {academyStep === 1 && (
            <div className="flex flex-col items-center gap-8 w-full p-8 bg-white rounded shadow-sm border border-[#D8DEE9]">
              <VideoTutorial title="Difference Calculation Technique" duration="02:15" />
              <div className="flex gap-12 items-center text-5xl font-mono text-[#2E3440] relative">
                <div className="opacity-50 flex flex-col items-center">
                  <span>7</span>
                  <span className="text-sm font-sans mt-2 text-[#5E81AC] font-bold">PREVIOUS</span>
                </div>
                {/* SVG Line drawing the connection */}
                <svg className="absolute top-1/2 left-[40px] w-24 h-4 transform -translate-y-1/2 overflow-visible">
                  <path strokeDasharray="5,5" d="M 0 0 L 96 0" stroke="#88C0D0" strokeWidth="3" fill="none" />
                </svg>
                <div className="font-bold flex flex-col items-center z-10">
                  <span>4</span>
                  <span className="text-sm font-sans mt-2 text-[#BF616A] font-bold">CURRENT</span>
                </div>
              </div>
              <p className="text-lg text-[#4C566A] text-center mb-4">
                "Hold the number <strong>7</strong> in your mind, look at the <strong>4</strong>, type <strong>3</strong>."
              </p>
              <button 
                className="px-6 py-3 bg-[#5E81AC] text-white font-bold rounded shadow hover:bg-[#81A1C1]"
                onClick={() => setAcademyStep(2)}
              >
                NEXT STEP
              </button>
            </div>
          )}
          {academyStep === 2 && (
            <div className="text-center space-y-6">
              <h3 className="text-2xl font-bold text-[#3B4252]">Ready for the Knowledge Check?</h3>
              <p className="text-lg text-[#4C566A]">
                Prove you understand the rules to unlock the Simulator.
              </p>
              <button 
                className="px-6 py-3 bg-[#A3BE8C] text-white font-bold rounded shadow hover:bg-[#8FBCBB]"
                onClick={() => setPhase('check')}
              >
                PROCEED TO KNOWLEDGE CHECK
              </button>
            </div>
          )}
        </div>
      </AcademyLayout>
    );
  }

  if (phase === 'check') {
    return (
      <KnowledgeCheck 
        moduleName="Difference Calculation"
        onPass={() => setPhase('simulator')}
        questions={[
          {
            question: "When the number '4' follows a '7' on screen, you should calculate 7 - 4 = 3. What do you do immediately after typing 3?",
            options: [
              "Wait for the score to update on screen",
              "Throw away the 7, and hold the 4 in your mind as the new 'Previous' number",
              "Add 3 and 4 together to prepare for the next step",
              "Clear your mind and wait for the next two numbers to appear"
            ],
            correctIndex: 1,
            explanation: "You must always remember the LAST digit shown (the 4) because it becomes the new 'Previous' digit for the next calculation."
          },
          {
            question: "If the sequence shown is 9, then 9. What should you type?",
            options: ["9", "18", "0", "Skip it"],
            correctIndex: 2,
            explanation: "The absolute difference between 9 and 9 is 0."
          },
          {
            question: "What is the primary input method you should focus your hand on for this module?",
            options: ["The mouse", "The top number row on standard keyboard", "The physical numeric keypad (Numpad)"],
            correctIndex: 2,
            explanation: "The physical Numpad is critical for speed and efficiency in ATSA tests."
          }
        ]}
      />
    );
  }

  // --- SIMULATOR PHASE ---
  if (gameState === 'intro') {
    return (
      <div className="flex flex-col items-center justify-center min-h-full py-12 px-4">
        <div className="max-w-2xl w-full text-center space-y-6 md:space-y-10">
          <div className="flex flex-col items-center gap-2">
              <span className="text-[10px] text-atsa-green/40 tracking-[0.5em] font-bold uppercase">MISSION_PROTOCOL::A1</span>
              <h2 className="text-3xl md:text-5xl text-atsa-white font-black tracking-[0.1em] md:tracking-[0.2em] hud-glow-text italic">DIFFERENCE_CALC</h2>
          </div>
          
          <div className="hud-glass-panel p-6 md:p-12 border-white/10 space-y-6 md:space-y-8 relative overflow-hidden bg-black/40 backdrop-blur-3xl rounded-3xl">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-atsa-green/30 to-transparent" />
              
              <div className="text-left space-y-4 md:space-y-6 font-sans">
                  <div className="flex items-center gap-3 text-atsa-green font-black uppercase tracking-[0.2em] md:tracking-[0.3em] hud-glow-text text-[10px] md:text-xs">
                      <div className="w-2 h-2 rounded-full bg-atsa-green animate-pulse" />
                      DIRECTIVE_01
                  </div>
                  <div className="text-atsa-green/70 leading-relaxed pl-6 md:pl-8 border-l-2 border-atsa-green/20 text-xs md:text-sm">
                      <p>OBSERVE DATA STREAM AT VARIABLE INTERVALS.</p>
                      <p className="mt-3">CALCULATE <span className="text-atsa-amber font-bold">ABSOLUTE DIFFERENCE</span> BETWEEN SEQUENTIAL TARGETS.</p>
                      <p className="mt-3 text-atsa-red/80 font-black tracking-widest uppercase">NUMERIC_TAC_SYNC_REQUIRED.</p>
                  </div>
              </div>
          </div>

          <Button onClick={startGame} className="rounded-2xl px-10 md:px-20 py-6 md:py-8 font-black tracking-[0.3em] md:tracking-[0.5em] text-lg md:text-xl shadow-[0_15px_40px_rgba(0,242,255,0.2)] border-2 border-atsa-green/40 bg-atsa-green/10 hover:bg-atsa-green hover:text-black transition-all group overflow-hidden relative">
              <span className="relative z-10">COMMENCE_OPS</span>
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
          </Button>
        </div>
      </div>
    );
  }

  if (gameState === 'results') {
    const accuracy = ((score / Math.max(1, score + errors)) * 100).toFixed(1);
    const passed = score >= config.totalDigits * 0.7; // Example passing criteria
    return (
      <div className="text-center space-y-6 max-w-2xl mx-auto">
        <h2 className={`text-3xl font-bold uppercase ${passed ? 'text-atsa-green' : 'text-atsa-red'}`}>
          {passed ? 'SEQUENCE TERMINATED - QUALIFIED' : 'SEQUENCE TERMINATED - FAILED'}
        </h2>
        <Card variant={passed ? 'default' : 'danger'}>
          <div className="grid grid-cols-2 gap-8 text-2xl">
            <div>
              <div className="text-atsa-green/50 text-sm">CORRECT INPUTS</div>
              <div className="text-atsa-green">{score}</div>
            </div>
            <div>
              <div className="text-atsa-red/50 text-sm">ERRORS / MISSED</div>
              <div className="text-atsa-red">{errors}</div>
            </div>
            <div className="col-span-2 pt-4 border-t border-atsa-green/20">
              <div className="text-atsa-white/50 text-sm">ACCURACY</div>
              <div className="text-atsa-amber">{accuracy}%</div>
            </div>
            <div className="col-span-2 border-t border-atsa-green/20 pt-4 text-left">
              <span className="text-[10px] uppercase text-atsa-amber/60 block mb-2">Check Airman Debrief</span>
              {passed ? (
                <p className="text-sm text-atsa-green/80">Excellent pacing. Your mental working memory is absorbing rapid changes successfully.</p>
              ) : (
                <p className="text-sm text-atsa-red/80">Analysis: You continuously dropped the "previous" number after errors, cascading into multiple failures. You must separate individual calculations. Route back to Academy to practice working memory grouping.</p>
              )}
            </div>
          </div>
        </Card>
        <div className="flex gap-4 justify-center">
            {!passed && (
                <button 
                    className="border border-atsa-white text-atsa-white px-6 py-2 text-sm hover:bg-atsa-white hover:text-black cursor-pointer uppercase transition-colors" 
                    onClick={() => {
                        setGameState('intro');
                        setPhase('academy');
                    }}
                >
                    RETURN TO ACADEMY
                </button>
            )}
            <button className="bg-atsa-green text-black px-8 py-2 font-bold hover:bg-atsa-white transition-colors" onClick={onComplete}>
                ACKNOWLEDGE & RETURN
            </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-between relative overflow-hidden py-4 md:py-8">
      {/* Visual Feedback Overlay */}
      {flashHighlight && (
        <div className={`absolute inset-0 z-0 ${flashHighlight === 'success' ? 'bg-atsa-green/10' : 'bg-atsa-red/10'} transition-colors duration-150 pointer-events-none`} />
      )}
      
      {guidedError ? (
        <div className="absolute inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-4 md:p-8 backdrop-blur-xl animate-in fade-in zoom-in duration-300">
          <Card className="max-w-2xl w-full border-atsa-amber/50 flex flex-col items-center shadow-[0_0_100px_rgba(251,191,36,0.15)] bg-black/80 p-6 md:p-12 rounded-3xl">
            <h2 className="text-xl md:text-3xl font-black text-atsa-amber mb-6 md:mb-8 uppercase text-center italic tracking-wider">{t('guided_correction')}</h2>
            
            <div className="flex justify-between items-center w-full my-6 md:my-10 px-4 md:px-12">
              <div className="flex flex-col items-center">
                <span className="text-4xl md:text-6xl font-black text-atsa-white">{guidedError.prev}</span>
                <span className="text-[10px] font-black uppercase text-atsa-green/40 mt-3 tracking-[0.2em]">PREVIOUS</span>
              </div>
              <div className="flex flex-col items-center flex-1 mx-4 md:mx-10 relative h-16 md:h-20">
                <svg className="w-full h-16 md:h-20 overflow-visible absolute top-0 left-0" preserveAspectRatio="none">
                  <path d="M 0 32 Q 50 0 100 32 T 200 32" stroke="var(--color-atsa-amber)" strokeWidth="3" fill="none" strokeDasharray="6 6" className="animate-[dash_1.5s_linear_infinite]" />
                </svg>
                <div className="text-sm md:text-lg font-black text-atsa-amber absolute -top-6 w-full text-center tracking-[0.3em] hud-glow-text">
                  GAP = {Math.abs(guidedError.curr - guidedError.prev)}
                </div>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-4xl md:text-6xl font-black text-atsa-white">{guidedError.curr}</span>
                <span className="text-[10px] font-black uppercase text-atsa-green/40 mt-3 tracking-[0.2em]">CURRENT</span>
              </div>
            </div>

            <div className="my-6 md:my-10 w-full flex flex-col items-center overflow-x-auto">
                <div className="flex bg-black/60 p-4 md:p-6 rounded-2xl border border-white/10 shadow-inner">
                    {Array.from({ length: 10 }, (_, i) => {
                         const n = i; // 0 to 9
                         const min = Math.min(guidedError.prev, guidedError.curr);
                         const max = Math.max(guidedError.prev, guidedError.curr);
                         const inGap = n > min && n < max;
                         const isEndpoint = n === guidedError.prev || n === guidedError.curr;
                         
                         return (
                             <div key={n} className={`w-8 h-8 md:w-12 md:h-12 flex items-center justify-center border-b-4 mx-1 md:mx-1.5 font-black text-lg md:text-2xl transition-all
                                 ${isEndpoint ? 'border-atsa-green text-atsa-green bg-atsa-green/10' : 
                                   inGap ? 'border-atsa-amber text-atsa-amber bg-atsa-amber/10 scale-105' : 
                                   'border-white/5 text-white/20 bg-black/40'}`}>
                                 {n}
                             </div>
                         )
                    })}
                </div>
            </div>

            <p className="text-center text-white/60 mb-8 md:mb-10 max-w-md text-xs md:text-sm font-medium leading-relaxed">
              {t('differences_lesson')}
            </p>
            <button 
              className="bg-atsa-amber text-black px-10 md:px-16 py-4 md:py-5 font-black hover:bg-white transition-all uppercase w-full rounded-xl tracking-[0.4em] shadow-[0_10px_30px_rgba(251,191,36,0.3)]"
              onClick={() => {
                setGuidedError(null);
                // Allow user to try the same digit again
                hasAnsweredRef.current = false;
              }}
            >
              RESUME_MISSION
            </button>
          </Card>
        </div>
      ) : null}

      {/* Top Stage */}
      <div className="z-10 flex flex-col items-center justify-center gap-4 md:gap-10 flex-1 w-full max-w-4xl">
        <div className="flex items-center gap-4">
           <div className="h-px w-8 md:w-16 bg-gradient-to-r from-transparent to-atsa-green/20" />
           <div className="text-atsa-green/40 text-[9px] md:text-xs font-black tracking-[0.3em] md:tracking-[0.5em] bg-black/40 backdrop-blur-xl px-4 md:px-8 py-2 md:py-3 rounded-full border border-white/5 uppercase">
             SYNC_SEQUENCE ({digitCount}/{config.totalDigits})
           </div>
           <div className="h-px w-8 md:w-16 bg-gradient-to-l from-transparent to-atsa-green/20" />
        </div>
        
        <div className="relative w-full flex items-center justify-center flex-1 min-h-[200px] md:min-h-[400px]">
          {config.guidedMode && digitCount > 1 ? (
            <div className={`flex items-center justify-center gap-4 md:gap-12 ${language === 'fa' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className="flex flex-col items-center">
                <span className="text-[10px] md:text-xs uppercase text-atsa-green/30 tracking-[0.3em] mb-4 font-black">{t('previous_digit_label', 'PREV_STATE')}</span>
                <div className="w-24 h-32 md:w-48 md:h-72 border-2 border-atsa-green/20 rounded-2xl md:rounded-[40px] flex items-center justify-center bg-black/60 shadow-[0_0_50px_rgba(0,242,255,0.05)] backdrop-blur-3xl relative overflow-hidden group">
                   <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/5 to-transparent" />
                   <span className="text-6xl md:text-9xl font-black text-atsa-white opacity-20 italic">{actualPrevious}</span>
                </div>
              </div>
              
              <div className="text-4xl md:text-6xl font-black text-atsa-amber/40 animate-pulse">-</div>
              
              <div className="flex flex-col items-center">
                <span className="text-[10px] md:text-xs uppercase text-atsa-amber/30 tracking-[0.3em] mb-4 font-black">{t('current_digit_label', 'ACTIVE_TARGET')}</span>
                <div className="w-24 h-32 md:w-48 md:h-72 border-2 border-atsa-amber/40 rounded-2xl md:rounded-[40px] flex items-center justify-center bg-black/60 shadow-[0_0_80px_rgba(251,191,36,0.1)] backdrop-blur-3xl relative overflow-hidden border-atsa-amber group">
                   <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-atsa-amber/10 to-transparent" />
                   <span className="text-6xl md:text-9xl font-black text-atsa-white hud-glow-text italic">{displayVisible ? actualCurrent : ''}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center flex flex-col items-center">
                <div className="w-48 h-64 md:w-80 md:h-[500px] border-2 border-atsa-green/20 flex items-center justify-center bg-black/60 shadow-[0_0_100px_rgba(0,242,255,0.08)] rounded-3xl md:rounded-[60px] relative overflow-hidden group">
                    <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-atsa-green/5 to-transparent" />
                    <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'radial-gradient(circle at center, #00f2ff 1.5px, transparent 1.5px)', backgroundSize: '40px 40px' }}></div>
                    <span className={`text-[120px] md:text-[220px] font-black text-atsa-white hud-glow-text transition-all duration-300 italic ${(displayVisible && actualCurrent !== null) ? 'opacity-100 scale-100' : 'opacity-0 scale-90'}`}>
                        {actualCurrent}
                    </span>
                    {/* Floating corner accents */}
                    <div className="absolute top-6 left-6 w-4 h-4 border-t-2 border-l-2 border-atsa-green/40" />
                    <div className="absolute top-6 right-6 w-4 h-4 border-t-2 border-r-2 border-atsa-green/40" />
                    <div className="absolute bottom-6 left-6 w-4 h-4 border-b-2 border-l-2 border-atsa-green/40" />
                    <div className="absolute bottom-6 right-6 w-4 h-4 border-b-2 border-r-2 border-atsa-green/40" />
                </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Numpad */}
      <div className={`w-full max-w-md mx-auto z-10 shrink-0 ${showNumpad ? 'block' : 'md:hidden'}`}>
        <VirtualNumpad 
          showSpecialKeys={false} 
          onKeyPress={(key) => {
            // Re-use logic from handleInput for the numpad
            if (gameState !== 'playing' || guidedError !== null || digitCount <= 1 || actualCurrent === null || actualPrevious === null) return;
            if (!/^[0-9]$/.test(key)) return;
            if (hasAnsweredRef.current) return;
            
            hasAnsweredRef.current = true;
            const inputVal = parseInt(key, 10);
            const expectedDiff = Math.abs(actualCurrent - actualPrevious);
            
            if (inputVal === expectedDiff) {
                setScore(s => s + 1);
                setFlashHighlight('success');
                setTimeout(() => setFlashHighlight(null), 150);
                advanceSequence();
            } else {
                setErrors(err => err + 1);
                setErrorTypes(types => {
                  const addition = actualCurrent + actualPrevious;
                  if (inputVal === actualCurrent || inputVal === actualPrevious) return { ...types, echo: types.echo + 1 };
                  if (inputVal === addition || inputVal === addition - 10) return { ...types, addition: types.addition + 1 };
                  return { ...types, other: types.other + 1 };
                });
                setFlashHighlight('error');
                setTimeout(() => setFlashHighlight(null), 150);
                if (config.guidedMode) {
                    setGuidedError({
                        prev: actualPrevious,
                        curr: actualCurrent,
                        expected: expectedDiff,
                        input: inputVal
                    });
                }
            }
          }}
        />
      </div>
    </div>
  );
}
