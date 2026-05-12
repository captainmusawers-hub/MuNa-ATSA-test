import React, { useState, useEffect, useCallback } from 'react';
import { Tier } from '../types';
import { Card, Button } from '../components/ui';
import { AcademyLayout } from '../components/academy/AcademyLayout';
import { KnowledgeCheck } from '../components/academy/KnowledgeCheck';
import { VirtualNumpad } from '../components/VirtualNumpad';
import { VideoTutorial } from '../components/academy/VideoTutorial';
import { recordAttempt } from '../lib/progress';
import { useLanguage } from '../lib/i18n';

interface Equation {
  text: string;
  answer: number;
}

export default function ModuleA2({ tier, onComplete, isSim, showNumpad = true }: { tier: Tier; onComplete: () => void; isSim?: boolean; showNumpad?: boolean }) {
  const { t, language } = useLanguage();
  const [phase, setPhase] = useState<'academy' | 'check' | 'simulator'>(isSim ? 'simulator' : 'academy');
  const [academyStep, setAcademyStep] = useState(0);
  const [gameState, setGameState] = useState<'intro' | 'memorize' | 'solve' | 'results'>('intro');
  const [variables, setVariables] = useState<Record<string, number>>({});
  const [displayVariables, setDisplayVariables] = useState<Record<string, string>>({});
  const [equations, setEquations] = useState<Equation[]>([]);
  const [currentEquationIdx, setCurrentEquationIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [errors, setErrors] = useState(0);
  const [guidedError, setGuidedError] = useState<{ eq: Equation, submitted: string } | null>(null);

  const getConfig = () => {
    switch (tier) {
      case 'tier0': return { varCount: 3, memTime: 30000, eqCount: 5, complex: false, solveTime: 0, testType: 'math', guidedMode: true };
      case 'tier1': return { varCount: 3, memTime: 8000, eqCount: 5, complex: false, solveTime: 5000, testType: 'math', guidedMode: false };
      case 'tier2': return { varCount: 4, memTime: 6000, eqCount: 8, complex: true, solveTime: 4000, testType: 'math', guidedMode: false };
      case 'tier3': return { varCount: 5, memTime: 4500, eqCount: 12, complex: true, solveTime: 3000, testType: 'math', guidedMode: false };
      default: return { varCount: 3, memTime: 8000, eqCount: 5, complex: false, solveTime: 5000, testType: 'math', guidedMode: false };
    }
  };

  const config = getConfig();

  const generateRound = () => {
    const rawVars: Record<string, number> = {};
    const displayVars: Record<string, string> = {}; // new tracking object
    const labels = ['A', 'B', 'C', 'X', 'Y', 'Z'];
    const selectedLabels = labels.sort(() => 0.5 - Math.random()).slice(0, config.varCount);
    
    // Assign base variable
    const baseVar = selectedLabels[0];
    const baseVal = Math.floor(Math.random() * 5) + 2;
    rawVars[baseVar] = baseVal;
    displayVars[baseVar] = `${baseVal}`;

    for (let i = 1; i < config.varCount; i++) {
       const v = selectedLabels[i];
       const prevV = selectedLabels[Math.floor(Math.random() * i)];
       // Chance to make it relative (70%)
       if (Math.random() > 0.3) {
           const op = Math.random();
           if (op < 0.33) {
               const amt = Math.floor(Math.random() * 3) + 1;
               rawVars[v] = rawVars[prevV] + amt;
               displayVars[v] = `${prevV} + ${amt}`;
           } else if (op < 0.66) {
               const mult = 2;
               rawVars[v] = rawVars[prevV] * mult;
               displayVars[v] = `${prevV} * ${mult}`;
           } else {
               const amt = Math.floor(Math.random() * 2) + 1;
               rawVars[v] = rawVars[prevV] - amt;
               displayVars[v] = `${prevV} - ${amt}`;
           }
       } else {
           const val = Math.floor(Math.random() * 8) + 1;
           rawVars[v] = val;
           displayVars[v] = `${val}`;
       }
    }

    setVariables(rawVars);
    // (You will need to pass displayVars to state if needed later, but we can just use the variables table directly if we store it. For now, we will add a displayVars state or just hack it into variables?)
    // Actually, ATSA sometimes says "A = B * 2" during memory phase. Let's just create a new state definition if we can.
    // Let's store them in `setDisplayVariables: (d: Record<string, string>) => void`
    setDisplayVariables(displayVars);

    const eqs: Equation[] = [];
    for (let i = 0; i < config.eqCount; i++) {
      let v1 = selectedLabels[Math.floor(Math.random() * selectedLabels.length)];
      
      if (config.testType === 'recall_only') {
        eqs.push({ text: `${v1}`, answer: rawVars[v1] });
      } else {
        let v2;
        do {
          v2 = selectedLabels[Math.floor(Math.random() * selectedLabels.length)];
        } while (v1 === v2 && config.varCount > 1);

        const opType = Math.random();
        let op = '+';
        let answer = rawVars[v1] + rawVars[v2];

        if (opType < 0.25) { op = '+'; }
        else if (opType < 0.5) { 
           // force positive subtraction by swapping if needed
           if (rawVars[v1] < rawVars[v2]) {
              const temp = v1; v1 = v2; v2 = temp;
           }
           op = '-'; answer = rawVars[v1] - rawVars[v2]; 
        }
        else if (opType < 0.75) { op = '*'; answer = rawVars[v1] * rawVars[v2]; }
        else { 
            if (rawVars[v2] !== 0 && rawVars[v1] % rawVars[v2] === 0) {
               op = '/'; answer = rawVars[v1] / rawVars[v2];
            } else if (rawVars[v1] !== 0 && rawVars[v2] % rawVars[v1] === 0) {
               op = '/'; answer = rawVars[v2] / rawVars[v1];
               const temp = v1; v1 = v2; v2 = temp;
            } else {
               op = '+'; answer = rawVars[v1] + rawVars[v2];
            }
        }

        let eqText = `${v1} ${op} ${v2}`;

        if (config.complex && Math.random() > 0.6) {
           const v3 = selectedLabels[Math.floor(Math.random() * selectedLabels.length)];
           let op2 = Math.random() > 0.5 ? '+' : '-';
           
           if (op2 === '-' && answer < rawVars[v3]) {
               op2 = '+'; // fallback to + to prevent negatives
           }

           if (op === '*' || op === '/') {
               eqText = `${v1} ${op} ${v2} ${op2} ${v3}`;
               answer = op2 === '+' ? answer + rawVars[v3] : answer - rawVars[v3];
           } else {
               eqText = `(${v1} ${op} ${v2}) ${op2} ${v3}`;
               answer = op2 === '+' ? answer + rawVars[v3] : answer - rawVars[v3];
           }
        }

        eqs.push({ text: `${eqText} = ?`, answer });
      }
    }
    setEquations(eqs);
    setCurrentEquationIdx(0);
    setGameState('memorize');
  };

  useEffect(() => {
    if (gameState === 'memorize') {
      const t = setTimeout(() => setGameState('solve'), config.memTime);
      return () => clearTimeout(t);
    }
  }, [gameState, config.memTime]);

  const [inputBuffer, setInputBuffer] = useState('');

  /** Shared submit logic used by both keyboard handler and virtual numpad */
  const processKey = useCallback((key: string) => {
    if (gameState !== 'solve' || guidedError !== null) return;

    const currentAnswerStr = equations[currentEquationIdx].answer.toString();
    let newBuffer = inputBuffer;
    let submitNow = false;

    if (key === 'Enter') {
      if (inputBuffer === '') return;
      submitNow = true;
    } else if (/[0-9\-]/.test(key)) {
      newBuffer = inputBuffer + key;
      setInputBuffer(newBuffer);
      if (newBuffer.length === currentAnswerStr.length) {
        submitNow = true;
      }
    } else if (key === 'Backspace' || key === 'Delete') {
      newBuffer = inputBuffer.slice(0, -1);
      setInputBuffer(newBuffer);
    }

    if (submitNow) {
      const parsed = parseInt(newBuffer, 10);
      if (parsed === equations[currentEquationIdx].answer) {
        setScore(s => s + 1);
        setInputBuffer('');
        if (currentEquationIdx + 1 >= equations.length) {
          setGameState('results');
        } else {
          setCurrentEquationIdx(i => i + 1);
        }
      } else {
        setErrors(err => err + 1);
        if (config.guidedMode) {
          setGuidedError({ eq: equations[currentEquationIdx], submitted: newBuffer });
        } else {
          setInputBuffer('');
          if (currentEquationIdx + 1 >= equations.length) {
            setGameState('results');
          } else {
            setCurrentEquationIdx(i => i + 1);
          }
        }
      }
    }
  }, [gameState, currentEquationIdx, equations, inputBuffer, guidedError, config.guidedMode]);

  const handleInput = useCallback((e: KeyboardEvent) => {
    processKey(e.key);
  }, [processKey]);

  useEffect(() => {
    window.addEventListener('keydown', handleInput);
    return () => window.removeEventListener('keydown', handleInput);
  }, [handleInput]);

  useEffect(() => {
    if (gameState === 'results') {
      const accuracy = ((score / Math.max(1, config.eqCount)) * 100).toFixed(1);
      const passed = score >= config.eqCount * 0.7;
      recordAttempt('a2', score, passed, { errors, accuracy: parseFloat(accuracy) });
    }
  }, [gameState, score, config.eqCount, errors]);

  if (phase === 'academy') {
    return (
      <AcademyLayout 
        title="Variable Assignments" 
        subtitle="Memory Grouping and Substitution without Scratch Paper"
        onExit={onComplete}
      >
        <div className="max-w-xl w-full flex flex-col gap-6 items-center">
          {academyStep === 0 && (
            <div className="text-center space-y-6">
              <h3 className="text-2xl font-bold text-[#3B4252]">The Strategy</h3>
              <p className="text-lg text-[#4C566A]">
                You will be required to memorize variable assignments (e.g., A = 3, B = 7) shown briefly, then solve multiple math equations based ONLY on your mental recall.
              </p>
              <button 
                className="px-6 py-3 bg-[#5E81AC] text-white font-bold rounded shadow hover:bg-[#81A1C1]"
                onClick={() => setAcademyStep(1)}
              >
                SHOW ME MEMORY TRICKS
              </button>
            </div>
          )}
          {academyStep === 1 && (
            <div className="w-full bg-white p-8 rounded shadow text-center space-y-6 border border-[#D8DEE9]">
              <VideoTutorial title="Variable Assignments Memory Grouping" duration="03:40" />
              <h4 className="text-xl font-bold text-[#3B4252]">Visual Grouping</h4>
              <div className="flex justify-center gap-8 text-3xl font-mono text-[#4C566A]">
                <div>A = 3</div>
                <div>B = 7</div>
              </div>
              <p className="text-[#4C566A]">
                Instead of repeating "A is 3, B is 7," try <strong>chunking</strong> them into a single concept like <strong>37</strong>, or visualizing the letters physically arranged in space.
              </p>
              <div className="pt-4 border-t border-[#E5E9F0]">
                <h4 className="text-xl font-bold text-[#3B4252] mb-4">Substitution Step-By-Step</h4>
                <div className="font-mono text-lg space-y-2">
                  <div className="text-[#4C566A]">Solve: <span className="text-[#BF616A]">A</span> + <span className="text-[#5E81AC]">B</span> = ?</div>
                  <div className="text-[#4C566A]">Step 1: <span className="text-[#BF616A]">3</span> + <span className="text-[#5E81AC]">B</span> = ?</div>
                  <div className="text-[#4C566A]">Step 2: <span className="text-[#BF616A]">3</span> + <span className="text-[#5E81AC]">7</span> = ?</div>
                  <div className="font-bold text-[#A3BE8C]">Answer: 10</div>
                </div>
              </div>
              <button className="px-6 py-3 bg-[#5E81AC] text-white font-bold rounded shadow hover:bg-[#81A1C1]" onClick={() => setAcademyStep(2)}>
                READY FOR KNOWLEDGE CHECK
              </button>
            </div>
          )}
          {academyStep === 2 && (
            <div className="text-center space-y-6">
              <h3 className="text-2xl font-bold text-[#3B4252]">Knowledge Check Pending</h3>
              <p className="text-lg text-[#4C566A]">
                Demonstrate basic understanding to unlock the Simulator.
              </p>
              <button className="px-6 py-3 bg-[#A3BE8C] text-white font-bold rounded shadow hover:bg-[#8FBCBB]" onClick={() => setPhase('check')}>
                BEGIN CHECK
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
        moduleName="Variable Assignments"
        onPass={() => setPhase('simulator')}
        questions={[
          {
            question: "To improve memory retention of variables like X=4 and Y=1, what technique is most effective?",
            options: [
              "Writing them down on your hand quickly",
              "Repeating 'X is 4, Y is 1' out loud until the timer ends",
              "Chunking them together into a single number like '41' or visualizing them spatially",
              "Closing your eyes and ignoring the screen"
            ],
            correctIndex: 2,
            explanation: "Chunking reduces cognitive load. Memorizing '41' is easier than memorizing two separate variable pairs."
          },
          {
            question: "Are you permitted to use scratch paper during this section of the actual exam?",
            options: ["Yes, always", "Only for the first 5 minutes", "No, everything must be done in your head"],
            correctIndex: 2,
            explanation: "No scratch paper is allowed. Mental working memory is exactly what the FAA is testing here."
          }
        ]}
      />
    );
  }

  if (gameState === 'intro') {
    return (
      <div className="flex flex-col items-center justify-center min-h-full py-12 px-4 animate-in fade-in duration-500">
        <div className="max-w-2xl w-full text-center space-y-8 md:space-y-12">
          <div className="flex flex-col items-center gap-2">
              <span className="text-[10px] text-atsa-green/40 tracking-[0.5em] font-bold uppercase">MISSION_PROTOCOL::A2</span>
              <h2 className="text-3xl md:text-5xl text-atsa-white font-black tracking-[0.1em] md:tracking-[0.2em] hud-glow-text italic">VAR_ASSIGNMENTS</h2>
          </div>
          
          <div className="hud-glass-panel p-6 md:p-12 space-y-6 md:space-y-8 relative overflow-hidden bg-black/40 backdrop-blur-3xl rounded-[2rem] border-white/5 text-left">
              <div className="absolute top-0 right-0 p-6">
                 <div className="text-white/5 text-8xl font-black -rotate-12">#</div>
              </div>
              <div className="text-left space-y-6 font-sans relative z-10">
                  <div className="flex items-center gap-3 text-atsa-amber font-black uppercase tracking-[0.3em] hud-glow-text-amber text-xs">
                      <div className="w-2 h-2 rounded-full bg-atsa-amber animate-pulse" />
                      DIRECTIVE_ALPHA
                  </div>
                  <div className="text-white/60 leading-relaxed pl-8 border-l-2 border-atsa-amber/20 text-sm md:text-base italic">
                      <p>MEMORIZE ASSIGNED VARIABLE STATES (X, Y, Z, A, B).</p>
                      <p className="mt-4 font-bold text-white">RECALL WINDOW: <span className="text-atsa-amber">{(config.memTime/1000).toFixed(1)} SECONDS</span>.</p>
                      <p className="mt-4 text-atsa-red/80 font-black tracking-widest uppercase not-italic">NO_EXTERNAL_RECORDS_AUTHORISED.</p>
                  </div>
              </div>
          </div>

          <Button onClick={generateRound} className="rounded-2xl px-12 md:px-20 py-6 md:py-8 font-black tracking-[0.3em] md:tracking-[0.5em] text-lg md:text-xl shadow-[0_15px_40px_rgba(251,191,36,0.2)] border-2 border-atsa-amber/40 bg-atsa-amber/10 hover:bg-atsa-amber hover:text-black transition-all">
              INITIATE_SYNC
          </Button>
        </div>
      </div>
    );
  }

  if (gameState === 'memorize') {
    return (
      <div className="text-center space-y-8 animate-in fade-in zoom-in duration-300">
        <h3 className="text-atsa-red animate-pulse uppercase tracking-widest">MEMORIZE NOW</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-8">
          {Object.entries(displayVariables).map(([k, v]) => (
            <div key={k} className="text-4xl font-bold bg-atsa-surface border border-atsa-amber/50 p-6 rounded">
              <span className="text-atsa-white">{k}</span> = <span className="text-atsa-amber">{v}</span>
            </div>
          ))}
        </div>
        <div className="w-full bg-atsa-surface h-2 overflow-hidden mt-8">
          <div className="bg-atsa-red h-full animate-[shrink_linear_forwards]" style={{ animationDuration: `${config.memTime}ms`, width: '100%' }}>
            <style>{`@keyframes shrink { from { width: 100%; } to { width: 0%; } }`}</style>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'solve') {
    const eq = equations[currentEquationIdx];
    return (
      <div className="w-full h-full flex flex-col justify-between items-center relative overflow-hidden">
        {guidedError && (
          <div className="absolute inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-8 backdrop-blur-sm animate-in fade-in zoom-in duration-300">
            <Card className="max-w-2xl w-full border-atsa-amber/50 flex flex-col items-center shadow-[0_0_50px_rgba(251,191,36,0.1)]">
              <h2 className="text-2xl font-bold text-atsa-amber mb-4 uppercase text-center">{t('guided_correction')}</h2>
              <div className="text-lg text-atsa-white mb-2 uppercase tracking-widest text-center my-4">
                {guidedError.eq.text.replace('= ?', '')}
              </div>
              <div className="flex gap-12 my-8 justify-center min-h-[140px] items-end">
                {/* Find variables in the equation text to render buckets */}
                {Object.entries(variables).map(([k, v]) => {
                  if (guidedError.eq.text.includes(k)) {
                    return (
                      <div key={k} className="flex flex-col items-center relative">
                        <div className="text-3xl font-bold text-atsa-green animate-[bounce_1s_infinite_alternate] absolute -top-8">{v}</div>
                        <div className="border-x-4 border-b-4 border-atsa-white/40 rounded-b-xl w-24 h-20 flex items-center justify-center mb-2">
                          {/* Bucket */}
                        </div>
                        <span className="text-xl font-bold text-atsa-white">{k}</span>
                      </div>
                    );
                  }
                  return null;
                })}
              </div>
              <p className="text-center text-atsa-white/80 mb-8 max-w-md">
                Memory Tip: Re-visualize the Buckets. Each variable drops a fixed number.
              </p>
              <button 
                className="bg-atsa-amber text-black px-8 py-3 font-bold hover:bg-atsa-white transition-colors uppercase w-full"
                onClick={() => {
                  setInputBuffer('');
                  setGuidedError(null);
                  if (currentEquationIdx + 1 >= equations.length) {
                    setGameState('results');
                  } else {
                    setCurrentEquationIdx(i => i + 1);
                  }
                }}
              >
                ACKNOWLEDGE & RESUME
              </button>
            </Card>
          </div>
        )}
        {/* Stage */}
        <div className="flex-1 w-full flex flex-col justify-center items-center gap-8">
            <div className="text-atsa-green/50 mb-4 bg-black/50 px-4 py-2 rounded-full border border-atsa-green/20">EQUATION {currentEquationIdx + 1} OF {config.eqCount}</div>
            <div className="text-5xl sm:text-6xl font-normal text-atsa-white tracking-widest bg-[#0a0a0a] py-8 sm:py-12 px-8 sm:px-24 border border-atsa-green/20 rounded-2xl shadow-[0_0_50px_rgba(255,255,255,0.05)] w-full max-w-lg text-center">
              {eq.text}
            </div>
            <div className="mt-8">
              <div className="text-atsa-green/50 text-sm mb-2 text-center uppercase tracking-widest">Input (Press Enter)</div>
              <div className="text-5xl text-atsa-amber border-b-4 border-atsa-amber/50 flex justify-center items-end min-w-[200px] h-16">
                <span>{inputBuffer}</span>
                <span className="animate-pulse ml-1 mb-1 bg-atsa-amber w-6 h-1 z-10 block"></span>
              </div>
            </div>
        </div>
        
        {/* Bottom Numpad */}
        <div className={`w-full max-w-md mx-auto z-10 shrink-0 mt-4 ${showNumpad ? 'block' : 'md:hidden'}`}>
          <VirtualNumpad 
            showSpecialKeys={true} 
            onKeyPress={processKey}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="text-center space-y-6 max-w-2xl mx-auto">
      <h2 className={`text-3xl font-bold uppercase ${score >= config.eqCount * 0.7 ? 'text-atsa-green' : 'text-atsa-red'}`}>
        {score >= config.eqCount * 0.7 ? 'SEQUENCE TERMINATED - QUALIFIED' : 'SEQUENCE TERMINATED - FAILED'}
      </h2>
      <Card variant={score >= config.eqCount * 0.7 ? 'default' : 'danger'}>
        <div className="grid grid-cols-2 gap-8 text-2xl">
          <div>
            <div className="text-atsa-green/50 text-sm">CORRECT</div>
            <div className="text-atsa-green">{score}</div>
          </div>
          <div>
            <div className="text-atsa-red/50 text-sm">ERRORS</div>
            <div className="text-atsa-red">{errors}</div>
          </div>
          <div className="col-span-2 pt-4 border-t border-atsa-green/20">
              <div className="text-atsa-white/50 text-sm">ACCURACY</div>
              <div className="text-atsa-amber">{((score / Math.max(1, config.eqCount)) * 100).toFixed(1)}%</div>
            </div>
            <div className="col-span-2 border-t border-atsa-green/20 pt-4 text-left">
              <span className="text-[10px] uppercase text-atsa-amber/60 block mb-2">Check Airman Debrief</span>
              {score >= config.eqCount * 0.7 ? (
                <p className="text-sm text-atsa-green/80">Strong mental capacity. Your variable chunking strategy is effective.</p>
              ) : (
                <p className="text-sm text-atsa-red/80">Analysis: You failed to retain the variables after the screen switched. You must rely on physical grouping visualizations. Route back to Academy to review Memory Tricks.</p>
              )}
              {tier === 'tier0' && (
                  <div className="bg-atsa-amber/10 text-atsa-amber p-4 rounded mt-4 border border-atsa-amber/30 text-sm">
                       <span className="font-bold uppercase tracking-widest block mb-2">Math Tip / نکته ریاضی</span>
                       <p dir={language === 'fa' ? 'rtl' : 'ltr'}>
                           {language === 'fa' ? "برای تقسیم سریع بر ۲، عدد را نصف کنید." : "To divide by 2 quickly, simply halve the number."}
                       </p>
                  </div>
              )}
            </div>
        </div>
      </Card>
      <div className="flex gap-4 justify-center">
        {score < config.eqCount * 0.7 && (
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
