import React, { useState, useEffect } from 'react';
import { Tier } from '../types';
import { Card, Button } from '../components/ui';
import { AcademyLayout } from '../components/academy/AcademyLayout';
import { KnowledgeCheck } from '../components/academy/KnowledgeCheck';
import { VideoTutorial } from '../components/academy/VideoTutorial';
import { recordAttempt } from '../lib/progress';
import { motion } from 'motion/react';

// Massive pool of statements categorized for consistency tracking
const STATEMENT_POOL = [
  // Stress Tolerance / Emotional Stability
  { text: "I stay calm when multiple alarms trigger simultaneously.", category: "stress", positive: true },
  { text: "High-pressure situations make me lose focus.", category: "stress", positive: false },
  { text: "I rapidly recover from mistakes without dwelling.", category: "stress", positive: true },
  { text: "I feel overwhelmed when tasks accumulate quickly.", category: "stress", positive: false },
  { text: "I maintain steady breathing when in a crisis.", category: "stress", positive: true },
  { text: "I tend to panic if a situation becomes unpredictable.", category: "stress", positive: false },
  { text: "My hands stay steady even during emergency transitions.", category: "stress", positive: true },
  { text: "Stress often causes me to skip important steps.", category: "stress", positive: false },
  { text: "I am confident in my split-second decisions.", category: "stress", positive: true },
  { text: "I double-guess my choices when the stakes are high.", category: "stress", positive: false },
  { text: "Unexpected changes in workflow do not bother me.", category: "stress", positive: true },
  { text: "I get frustrated when others work slower than me.", category: "stress", positive: false },
  { text: "I can work efficiently while others are shouting.", category: "stress", positive: true },
  { text: "I feel a literal headache when things get chaotic.", category: "stress", positive: false },
  { text: "My concentration remains high even if I am tired.", category: "stress", positive: true },

  // Rule Adherence / Conscientiousness
  { text: "I believe safety protocols should never be bypassed.", category: "rules", positive: true },
  { text: "I look for shortcuts to finish tasks faster.", category: "rules", positive: false },
  { text: "I strictly follow every written protocol.", category: "rules", positive: true },
  { text: "I am willing to bend rules if it helps the overall flow.", category: "rules", positive: false },
  { text: "I prefer to organize my workspace before starting.", category: "rules", positive: true },
  { text: "I find strict routines to be stifling and restrictive.", category: "rules", positive: false },
  { text: "I double-check my manual inputs automatically.", category: "rules", positive: true },
  { text: "I often rely on my intuition rather than the manual.", category: "rules", positive: false },
  { text: "I value order and system-wide consistency.", category: "rules", positive: true },
  { text: "I feel that some rules are outdated and unnecessary.", category: "rules", positive: false },
  { text: "Precision is more important than speed to me.", category: "rules", positive: true },
  { text: "I start tasks before reading the full manual.", category: "rules", positive: false },
  { text: "I enjoy following a clear step-by-step process.", category: "rules", positive: true },
  { text: "I find checklists to be a waste of time once experienced.", category: "rules", positive: false },
  { text: "I notice even a 1% deviation from the plan.", category: "rules", positive: true },

  // Team Dynamics / Agreeableness
  { text: "I am comfortable telling a teammate when they have made a mistake.", category: "team", positive: true },
  { text: "I avoid conflict even if I see someone making an error.", category: "team", positive: false },
  { text: "I value the input of my team members during a crisis.", category: "team", positive: true },
  { text: "I prefer making critical decisions alone.", category: "team", positive: false },
  { text: "I communicate clearly and concisely at all times.", category: "team", positive: true },
  { text: "I sometimes forget to update others on my status.", category: "team", positive: false },
  { text: "I prioritize the team's success over my own recognition.", category: "team", positive: true },
  { text: "I find it difficult to trust the work of others.", category: "team", positive: false },
  { text: "I am a helpful and cooperative colleague.", category: "team", positive: true },
  { text: "I prefer to work in isolation whenever possible.", category: "team", positive: false },
  { text: "I handle constructive criticism without getting defensive.", category: "team", positive: true },
  { text: "I feel competitive even during cooperative tasks.", category: "team", positive: false },
  { text: "I am good at de-escalating tense group situations.", category: "team", positive: true },
  { text: "I get annoyed when people ask for help frequently.", category: "team", positive: false },
  { text: "I am perceived as a reliable team player.", category: "team", positive: true },

  // Detail Orientation
  { text: "I notice small errors in data quickly.", category: "detail", positive: true },
  { text: "I focus on the big picture rather than small details.", category: "detail", positive: false },
  { text: "I am meticulous when verifying complex figures.", category: "detail", positive: true },
  { text: "I tend to overlook minor inconsistencies in reports.", category: "detail", positive: false },
  { text: "I enjoy tasks that require high precision.", category: "detail", positive: true },
  { text: "I find detailed data analysis to be exhausting.", category: "detail", positive: false },
  { text: "I track multiple variables effortlessly.", category: "detail", positive: true },
  { text: "I get distracted by irrelevant background information.", category: "detail", positive: false },
  { text: "I maintain focus on the objective at hand.", category: "detail", positive: true },
  { text: "I often find myself daydreaming during routine tasks.", category: "detail", positive: false },
  { text: "I prefer structured data over descriptive text.", category: "detail", positive: true },
  { text: "Numerical data can be overwhelming for me.", category: "detail", positive: false },
  { text: "I am the person who catches typos in documents.", category: "detail", positive: true },
  { text: "I often miss small changes in my environment.", category: "detail", positive: false },
  { text: "My mental focus is sharp for several hours.", category: "detail", positive: true },

  // Decisiveness / Speed
  { text: "I act immediately when a problem is identified.", category: "speed", positive: true },
  { text: "I prefer to wait for more data before taking action.", category: "speed", positive: false },
  { text: "I am known for my rapid response times.", category: "speed", positive: true },
  { text: "I am slow to change my course of action once started.", category: "speed", positive: false },
  { text: "I can switch between different tasks seamlessly.", category: "speed", positive: true },
  { text: "I struggle to refocus after an interruption.", category: "speed", positive: false },
  { text: "I make choices quickly and stick to them.", category: "speed", positive: true },
  { text: "I often ponder multiple options until it's too late.", category: "speed", positive: false },
  { text: "I am proactive in identifying potential conflicts.", category: "speed", positive: true },
  { text: "I wait for others to tell me what to do.", category: "speed", positive: false },
  { text: "I trust my initial reaction to a problem.", category: "speed", positive: true },
  { text: "I am worried about making the wrong choice.", category: "speed", positive: false },
  { text: "I am efficient under tight time constraints.", category: "speed", positive: true },
  { text: "I feel rushed when asked to decide in seconds.", category: "speed", positive: false },
  { text: "I am good at prioritizing tasks by urgency.", category: "speed", positive: true },

  // Cognitive Flexibility
  { text: "I am rarely surprised by system changes.", category: "cognitive", positive: true },
  { text: "I find new technologies difficult to learn.", category: "cognitive", positive: false },
  { text: "I easily understand complex spatial relationships.", category: "cognitive", positive: true },
  { text: "I have trouble visualizing data in 3D.", category: "cognitive", positive: false },
  { text: "I adapt my strategy based on real-time feedback.", category: "cognitive", positive: true },
  { text: "I keep doing things the same way even if it fails.", category: "cognitive", positive: false },
  { text: "I have a high capacity for learning technical terms.", category: "cognitive", positive: true },
  { text: "I struggle to remember numeric sequences.", category: "cognitive", positive: false },
  { text: "I am comfortable with technical jargon.", category: "cognitive", positive: true },
  { text: "I prefer simple explanations over technical ones.", category: "cognitive", positive: false },
  { text: "I can memorize a 5-step process after one read.", category: "cognitive", positive: true },
  { text: "I need to be shown things multiple times.", category: "cognitive", positive: false },
  { text: "I enjoy solving abstract puzzles.", category: "cognitive", positive: true },
  { text: "I find complex logic problems frustrating.", category: "cognitive", positive: false },
  { text: "I can visualize the path of many objects at once.", category: "cognitive", positive: true },
  { text: "I am often looking for better ways to do things.", category: "cognitive", positive: true },
  { text: "I prefer to stick to what has always worked.", category: "cognitive", positive: false },
  { text: "I am very good at estimating time and distance.", category: "cognitive", positive: true },
  { text: "I often underestimate how long a task will take.", category: "cognitive", positive: false },
  { text: "I can ignore my personal feelings in a professional setting.", category: "cognitive", positive: true },
  { text: "I am easily influenced by the mood of those around me.", category: "cognitive", positive: false },
  { text: "I am energized by complex challenges.", category: "cognitive", positive: true },
  { text: "I feel drained by tasks that require constant vigilance.", category: "cognitive", positive: false },
  { text: "I am very patient with technical failures.", category: "cognitive", positive: true },
  { text: "I lose my temper if the equipment doesn't work.", category: "cognitive", positive: false },
  { text: "I have a high level of self-control.", category: "cognitive", positive: true },
  { text: "I often act on impulse.", category: "cognitive", positive: false },
  { text: "I am a very disciplined saver of time and resources.", category: "cognitive", positive: true },
  { text: "I am often wasteful in my approach to work.", category: "cognitive", positive: false },
  { text: "I am constantly monitoring my own performance.", category: "cognitive", positive: true },
  { text: "I rarely think about how I can improve my work.", category: "cognitive", positive: false },
  { text: "I am very good at interpreting body language.", category: "team", positive: true },
  { text: "I often misinterpret what others are saying.", category: "team", positive: false },
  { text: "I am a warm and empathetic person.", category: "team", positive: true },
  { text: "I am seen as cold or distant by my colleagues.", category: "team", positive: false },
  { text: "I enjoy mentoring or helping newer staff.", category: "team", positive: true },
  { text: "I find it annoying to have to explain things to others.", category: "team", positive: false },
  { text: "I am very good at managing my own stress.", category: "stress", positive: true },
  { text: "I need a long time to calm down after a stressful event.", category: "stress", positive: false },
  { text: "I am always aware of my surroundings.", category: "detail", positive: true },
  { text: "I sometimes forget where I put things.", category: "detail", positive: false },
  { text: "I am very precise with my verbal communication.", category: "team", positive: true },
  { text: "I use a lot of 'um' and 'ah' when I speak.", category: "team", positive: false },
  { text: "I am comfortable with silence during communication.", category: "team", positive: true },
  { text: "I feel the need to fill every silence with talk.", category: "team", positive: false },
  { text: "I am very respectful of authority figures.", category: "rules", positive: true },
  { text: "I often question the orders of my superiors.", category: "rules", positive: false }
];

export default function ModuleB6({ tier, onComplete, isSim, showNumpad = true }: { tier: Tier; onComplete: () => void; isSim?: boolean; showNumpad?: boolean }) {
    const [phase, setPhase] = useState<'academy' | 'check' | 'simulator'>(isSim ? 'simulator' : 'academy');
    const [academyStep, setAcademyStep] = useState(0);
    const [gameState, setGameState] = useState<'intro'|'playing'|'results'>('intro');
    const [currentTriad, setCurrentTriad] = useState(0);
    const [selections, setSelections] = useState<{most: number|null, least: number|null}>({most: null, least: null});
    const [triads, setTriads] = useState<string[][]>([]);
    
    const generateTriads = () => {
        const shuffled = [...STATEMENT_POOL].sort(() => Math.random() - 0.5);
        const selected = shuffled.slice(0, 60); // Use 60 statements = 20 triads
        const newTriads = [];
        for (let i = 0; i < 20; i++) {
            newTriads.push([selected[i * 3].text, selected[i * 3 + 1].text, selected[i * 3 + 2].text]);
        }
        return newTriads;
    };

    const startGame = () => {
        setTriads(generateTriads());
        setGameState('playing');
    };

    const handleSelect = (idx: number, type: 'most'|'least') => {
        setSelections(prev => {
            const next = {...prev};
            if(type === 'most') {
                next.most = idx;
                if(next.least === idx) next.least = null;
            } else {
                next.least = idx;
                if(next.most === idx) next.most = null;
            }
            return next;
        });
    };

    const nextTriad = () => {
        if(selections.most === null || selections.least === null) return;
        
        if(currentTriad + 1 >= triads.length) {
            setGameState('results');
        } else {
            setCurrentTriad(t => t+1);
            setSelections({most: null, least: null});
        }
    };

    useEffect(() => {
        if (gameState === 'results') {
            recordAttempt('b6', 100, true);
        }
    }, [gameState]);

    if (phase === 'academy') {
        return (
          <AcademyLayout 
            title="Personality Inventory" 
            subtitle="The FAA Psychological Profile"
            onExit={onComplete}
          >
            <div className="max-w-xl w-full flex flex-col gap-6 items-center">
              {academyStep === 0 && (
                <div className="text-center space-y-6">
                  <h3 className="text-2xl font-bold text-[#3B4252]">The Strategy: Profile Alignment</h3>
                  <p className="text-lg text-[#4C566A]">
                    You will rank triplets (triads) of statements as "Most Like Me" and "Least Like Me". The FAA is looking for a specific psychological profile: decisive, rule-following, and calm under pressure.
                  </p>
                  <Button 
                    variant="primary"
                    onClick={() => setAcademyStep(1)}
                  >
                    SHOW ME BIAS TRIGGERS
                  </Button>
                </div>
              )}
              {academyStep === 1 && (
                <div className="w-full bg-white p-8 rounded-2xl shadow-xl text-center space-y-6 border border-[#D8DEE9]">
                  <VideoTutorial title="Personality Tradeoffs" duration="01:45" />
                  <h4 className="text-xl font-bold text-[#3B4252]">Navigating Tradeoffs</h4>
                  <div className="text-left space-y-4 font-sans">
                    <div className="p-4 border-l-4 border-atsa-green bg-atsa-green/5 rounded-r-lg">
                      <p className="font-bold text-atsa-green text-xs uppercase mb-1">High Value</p>
                      <p className="text-sm font-medium">"I strictly follow every written protocol."</p>
                      <p className="text-[10px] text-gray-500 mt-1">Consistency and rule-adherence are critical for safety.</p>
                    </div>
                    <div className="p-4 border-l-4 border-atsa-red bg-atsa-red/5 rounded-r-lg">
                      <p className="font-bold text-atsa-red text-xs uppercase mb-1">Red Flag</p>
                      <p className="text-sm font-medium">"I look for shortcuts to finish tasks faster."</p>
                      <p className="text-[10px] text-gray-500 mt-1">Shortcuts are seen as safety hazards in ATC operations.</p>
                    </div>
                  </div>
                  <p className="text-[#4C566A] text-sm italic">The engine cross-references your answers to detect inconsistency. If you say you love safety in Triad 1, but hate rules in Triad 15, your profile will be flagged.</p>
                  <Button variant="primary" className="w-full h-14" onClick={() => setAcademyStep(2)}>
                    READY FOR ANALYSIS
                  </Button>
                </div>
              )}
              {academyStep === 2 && (
                <div className="text-center space-y-6">
                  <h3 className="text-2xl font-bold text-[#3B4252]">Digital Echo Ready</h3>
                  <p className="text-lg text-[#4C566A]">
                    Prepare for the behavioral consistency check.
                  </p>
                  <Button variant="primary" size="lg" onClick={() => setPhase('check')}>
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
            moduleName="Personality Inventory"
            onPass={() => setPhase('simulator')}
            questions={[
              {
                question: "Which of these traits is prioritized highest during the ATSA Inventory?",
                options: [
                  "Creative and flexible thinking",
                  "Absolute rule adherence and safety-first mindset",
                  "Fastest possible completion of tasks at any cost",
                  "Social leadership and charisma"
                ],
                correctIndex: 1,
                explanation: "The FAA seeks individuals who are compliant, safety-conscious, and predictable in their decision-making."
              },
              {
                question: "How does the inventory check for 'Lying' or 'Lack of Self-Awareness'?",
                options: [
                  "By timing your responses",
                  "By asking similar questions in different ways to check for consistency",
                  "By monitoring your mouse movements"
                ],
                correctIndex: 1,
                explanation: "Consistency checks (Reverse Scoring) ensure that your reported behavior stays consistent across the entire test."
              }
            ]}
          />
        );
      }

    if(gameState === 'intro') {
        return (
            <div className="max-w-3xl text-center space-y-8 animate-in fade-in duration-700">
                <h2 className="text-4xl text-atsa-white font-black tracking-[0.4em] italic drop-shadow-[0_0_20px_rgba(255,255,255,0.2)]">B6: PERSONALITY INVENTORY</h2>
                <Card className="bg-black/60 backdrop-blur-3xl border-white/10 p-10">
                    <div className="text-left space-y-6">
                        <p className="text-atsa-amber font-black uppercase tracking-[0.2em] text-[10px] flex items-center gap-2">
                           <span className="w-2 h-2 bg-atsa-amber rounded-full animate-pulse" />
                           » BEHAVIORAL SYNC PARAMETERS
                        </p>
                        <p className="text-atsa-white/70 leading-relaxed font-sans text-lg">
                           The psychometric logic engine will evaluate your responses for behavioral consistency, stress tolerance, and procedural compliance.
                        </p>
                        <p className="text-atsa-green font-bold text-sm bg-atsa-green/5 p-4 rounded-xl border border-atsa-green/20">
                           Rank Statement Triads according to their proximity to your professional behavior.
                        </p>
                    </div>
                </Card>
                <Button variant="outline" size="lg" className="px-16 py-8 rounded-full border-white/20 hover:bg-white hover:text-black transition-all font-black tracking-widest" onClick={startGame}>BEGIN_INVENTORY</Button>
            </div>
        );
    }

    if(gameState === 'results') {
        return (
            <div className="text-center space-y-8 animate-in zoom-in fade-in duration-1000">
                <div className="relative w-32 h-32 mx-auto">
                    <motion.div 
                        className="absolute inset-0 border-2 border-atsa-green rounded-full"
                        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center text-4xl text-atsa-green font-black">SYNC</div>
                </div>
                <h2 className="text-4xl text-atsa-white font-black italic tracking-tighter uppercase">INVENTORY_TRANSFERRED</h2>
                <Card className="bg-black/60 backdrop-blur-xl border-white/5 py-8 px-12">
                    <p className="text-atsa-amber font-mono text-xs tracking-[0.3em] uppercase animate-pulse">Behavioral profile transmitting to central database...</p>
                    <div className="mt-4 flex gap-1 justify-center">
                       {[...Array(6)].map((_, i) => (
                         <motion.div 
                           key={i} 
                           className="w-1.5 h-6 bg-atsa-green/40 rounded-full"
                           animate={{ height: [10, 30, 10] }}
                           transition={{ repeat: Infinity, duration: 1, delay: i * 0.1 }}
                         />
                       ))}
                    </div>
                </Card>
                <Button variant="primary" size="lg" className="px-12 py-6 rounded-2xl font-black tracking-[0.2em] hud-glow-green" onClick={onComplete}>TERMINATE_SESSION</Button>
            </div>
        );
    }

    return (
        <div className="max-w-4xl w-full flex flex-col h-full gap-6 animate-in slide-in-from-right-12 duration-500">
            <div className="flex justify-between items-center px-2">
                <div className="text-atsa-white/30 text-[10px] font-black tracking-[0.3em] uppercase font-mono">SEQ_ID://TRIAD_{currentTriad + 1}_{triads.length}</div>
                <div className="h-1 w-48 bg-white/5 rounded-full overflow-hidden border border-white/10">
                   <motion.div 
                     className="h-full bg-atsa-green shadow-[0_0_10px_var(--color-atsa-green)]"
                     initial={{ width: '0%' }}
                     animate={{ width: `${((currentTriad + 1) / triads.length) * 100}%` }}
                   />
                </div>
            </div>

            <div className="space-y-4 flex-1 overflow-y-auto pb-8 pr-2 custom-scrollbar">
                {triads[currentTriad].map((stmt, i) => {
                    const isMost = selections.most === i;
                    const isLeast = selections.least === i;
                    
                    return (
                        <Card key={i} className={`relative flex flex-col gap-6 py-8 px-8 border-2 transition-all duration-300 rounded-[2rem] overflow-hidden ${isMost ? 'border-atsa-green bg-atsa-green/[0.03] shadow-[0_0_30px_rgba(57,255,20,0.05)]' : isLeast ? 'border-atsa-red bg-atsa-red/[0.03] shadow-[0_0_30px_rgba(255,57,57,0.05)]' : 'border-white/5 bg-black/40'}`}>
                            {isMost && <div className="absolute top-0 right-0 p-4 font-black text-atsa-green text-[10px] tracking-widest opacity-20">MOST_ALIGNED</div>}
                            {isLeast && <div className="absolute top-0 right-0 p-4 font-black text-atsa-red text-[10px] tracking-widest opacity-20">LEAST_ALIGNED</div>}
                            
                            <p className="text-atsa-white font-medium text-xl leading-relaxed tracking-tight font-sans">{stmt}</p>
                            
                            <div className="flex gap-4 w-full">
                                <button 
                                    className={`flex-1 py-5 rounded-2xl font-black text-xs tracking-[0.2em] transition-all border-2 ${isMost ? 'bg-atsa-green text-black border-atsa-green shadow-lg scale-105' : 'bg-white/5 text-atsa-white/40 border-white/10 hover:bg-white/10 hover:text-white'}`}
                                    onClick={() => handleSelect(i, 'most')}
                                >
                                    MOST
                                </button>
                                <button 
                                    className={`flex-1 py-5 rounded-2xl font-black text-xs tracking-[0.2em] transition-all border-2 border-white/10 bg-white/5 text-atsa-white/40 hover:bg-white/10 hover:text-white`}
                                    onClick={() => {
                                        setSelections(prev => {
                                            const next = { ...prev };
                                            if (next.most === i) next.most = null;
                                            if (next.least === i) next.least = null;
                                            return next;
                                        });
                                    }}
                                >
                                    NEUTRAL
                                </button>
                                <button 
                                    className={`flex-1 py-5 rounded-2xl font-black text-xs tracking-[0.2em] transition-all border-2 ${isLeast ? 'bg-atsa-red text-white border-atsa-red shadow-lg scale-105' : 'bg-white/5 text-atsa-white/40 border-white/10 hover:bg-white/10 hover:text-white'}`}
                                    onClick={() => handleSelect(i, 'least')}
                                >
                                    LEAST
                                </button>
                            </div>
                        </Card>
                    );
                })}
            </div>
            
            <div className="pt-6 border-t border-white/10 flex justify-end shrink-0 bg-atsa-surface/50 backdrop-blur-xl p-4 rounded-t-3xl shadow-2xl">
                <Button 
                    variant="primary"
                    className="w-full py-8 text-sm font-black tracking-[0.4em] rounded-2xl shadow-[0_0_30px_rgba(57,255,20,0.15)] disabled:opacity-20 disabled:grayscale hover:scale-[1.02] active:scale-95 transition-all"
                    disabled={selections.least === null || selections.most === null}
                    onClick={nextTriad}
                >
                    {currentTriad + 1 === triads.length ? 'COMPLETE_FINAL_SYNC' : 'NEXT_TRIAD_PROMPT'} 
                </Button>
            </div>
        </div>
    );
}
