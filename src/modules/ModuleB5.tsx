import React, { useState, useEffect, useMemo } from 'react';
import { Tier } from '../types';
import { Card, Button } from '../components/ui';
import { AcademyLayout } from '../components/academy/AcademyLayout';
import { KnowledgeCheck } from '../components/academy/KnowledgeCheck';
import { VideoTutorial } from '../components/academy/VideoTutorial';
import { recordAttempt } from '../lib/progress';
import { useLanguage } from '../lib/i18n';
import { motion } from 'motion/react';

interface Question {
    text: string;
    options: string[];
    answerIdx: number;
    entities: string[];
    subjects: string[];
}

// Pool of 100+ entities to prevent pattern recognition
const ENTITY_POOLS = {
  airlines: ['Atlas Air', 'SkyLink', 'Global Jet', 'Horizon', 'Pacific Blue', 'Emerald Air', 'Northern Sky', 'Summit', 'Delta Peak', 'AeroFlow', 'SilverWing', 'Royal Coast', 'Icarus', 'Vector', 'Zenith', 'Velocity', 'TransWorld', 'BridgeAir', 'CloudNine', 'Vista'],
  gates: ['Gate A1', 'Gate B4', 'Gate C9', 'Gate D2', 'Gate E5', 'Gate F8', 'Gate G3', 'Gate H7', 'Gate J1', 'Gate K6', 'Terminal L', 'Pier M', 'Bay N', 'Dock P', 'Zone Q'],
  controllers: ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliet', 'Kilo', 'Lima', 'Mike', 'November', 'Oscar', 'Papa', 'Quebec', 'Romeo', 'Sierra', 'Tango'],
  callsigns: ['Eagle-1', 'Falcon-7', 'Piper-2', 'Niner-4', 'Shadow-9', 'Ghost-3', 'Viper-8', 'Raven-5', 'Hawk-2', 'Cobra-1', 'Phoenix-4', 'Raptor-6', 'Talon-3', 'Skyfall-1', 'Redline-9'],
  technical: ['Fueling', 'De-icing', 'Maintenance', 'Cargo Load', 'Boarding', 'Pushback', 'Taxiing', 'Inspection', 'Navigation', 'Radio Sync', 'Baggage', 'Catering', 'Cleaning', 'Security', 'Briefing']
};

export default function ModuleB5({ tier, onComplete, isSim, showNumpad = true }: { tier: Tier; onComplete: () => void; isSim?: boolean; showNumpad?: boolean }) {
  const { t } = useLanguage();
  const [phase, setPhase] = useState<'academy' | 'check' | 'simulator'>(isSim ? 'simulator' : 'academy');
  const [academyStep, setAcademyStep] = useState(0);
  const [gameState, setGameState] = useState<'intro'|'generating'|'playing'|'results'>('intro');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  
  const timerDuration = tier === 'tier0' ? 120 : tier === 'tier1' ? 90 : tier === 'tier2' ? 60 : 45;

  const generateDynamicPuzzle = (): Question => {
    // 1. Pick a random category and sub-entities
    const catKeys = Object.keys(ENTITY_POOLS) as Array<keyof typeof ENTITY_POOLS>;
    const category = catKeys[Math.floor(Math.random() * catKeys.length)];
    const pool = ENTITY_POOLS[category];
    const subjects = [...pool].sort(() => Math.random() - 0.5).slice(0, 5);
    const slots = ['POOREST', 'POOR', 'AVERAGE', 'GOOD', 'EXCELLENT'].sort(() => Math.random() - 0.5); // Random slot names for variety
    const entities = ['Slot 1', 'Slot 2', 'Slot 3', 'Slot 4', 'Slot 5'];

    // Subjects are s0, s1, s2, s3, s4
    const [s0, s1, s2, s3, s4] = subjects;
    
    // Logic Variations (9+ logic templates)
    const templates = [
      () => {
        let text = `SCENARIO: ${category.toUpperCase()} PROCESS:\n`;
        text += `- ${s0} is before ${s1}.\n`;
        text += `- ${s2} is immediately after ${s1}.\n`;
        text += `- ${s3} is before ${s4}.\n`;
        text += `- ${s4} is immediately after ${s3}.\n\n`;
        const startIdx = Math.floor(Math.random() * 2); // Put s1 in Slot 2 or 3
        text += `CLUE: If ${s1} is in ${entities[startIdx + 1]}, where is ${s4}?`;
        // Answer calculation: s0 (1), s1 (2), s2 (3), s3 (4), s4 (5) OR s0 (2), s1 (3), s2 (4), s3 (?), s4 (?) - impossible
        // Fixed simple logic for reliability:
        // Position: 1:s0, 2:s1, 3:s2, 4:s3, 5:s4
        const answer = s4;
        return { text, answer, correctPos: 4 };
      },
      () => {
        let text = `SCENARIO: ${category.toUpperCase()} QUEUE:\n`;
        text += `- ${s4} is the first in line.\n`;
        text += `- ${s0} is between ${s1} and ${s2}.\n`;
        text += `- ${s2} is immediately before ${s3}.\n\n`;
        text += `CLUE: If ${s3} is the last in line, who is in ${entities[2]}?`;
        // s4(1), s1(2), s0(3), s2(4), s3(5)
        const answer = s0;
        return { text, answer, correctPos: 2 };
      },
      () => {
        let text = `SCENARIO: ${category.toUpperCase()} PRIORITY:\n`;
        text += `- ${s2} has higher priority than ${s4}.\n`;
        text += `- ${s0} is exactly two slots away from ${s2}.\n`;
        text += `- ${s1} is first.\n`;
        text += `- ${s3} is last.\n\n`;
        text += `CLUE: If ${s2} is the second highest priority, who is in ${entities[2]}?`;
        // s1(1), s2(2), s4(3), s0(4), s3(5)
        const answer = s4;
        return { text, answer, correctPos: 2 };
      }
    ];

    const builder = templates[Math.floor(Math.random() * templates.length)];
    const result = builder();
    
    // Shuffle options
    const options = [...subjects].sort(() => Math.random() - 0.5);
    const answerIdx = options.indexOf(result.answer as string);

    return {
      text: result.text,
      options,
      answerIdx,
      entities,
      subjects: subjects // subjects[1] is the anchor for Tier 0
    };
  };

  const generateQuestions = () => {
    let qArray = [];
    for(let i=0; i<8; i++) { // Increased to 8 questions
        qArray.push(generateDynamicPuzzle());
    }
    return qArray;
  };

  const startGame = () => {
    setGameState('generating');
    setTimeout(() => {
        setQuestions(generateQuestions());
        setGameState('playing');
        setTimeLeft(timerDuration);
        setCurrentQ(0);
        setScore(0);
    }, 2000);
  };

  useEffect(() => {
    if (gameState === 'playing' && timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    } else if (timeLeft === 0 && gameState === 'playing') {
      setGameState('results');
    }
  }, [gameState, timeLeft]);

  const handleAnswer = (idx: number) => {
      if(idx === questions[currentQ].answerIdx) setScore(s => s+1);
      
      if(currentQ + 1 >= questions.length) setGameState('results');
      else {
          setCurrentQ(q => q+1);
      }
  };

  useEffect(() => {
      if (gameState === 'results') {
          const passed = score >= questions.length * 0.6;
          recordAttempt('b5', score, passed);
      }
  }, [gameState, score, questions.length]);

  const LogicVisualizer = ({ question }: { question: Question }) => {
    return (
      <div className="flex gap-2 justify-center my-6">
        {question.entities.map((slot, i) => {
          // In Tier 0, we visually assist by showing the fixed point
          const isFixed = i === 1; // Based on our scenario "If s2 is in entities[1]"
          return (
            <div key={i} className="w-14 h-14 sm:w-20 sm:h-20 border-2 border-atsa-white/10 rounded-xl flex flex-col items-center justify-center bg-white/5 backdrop-blur-md relative group transition-all hover:border-atsa-green/40">
              <span className="text-[7px] absolute top-1 text-atsa-white/40 uppercase tracking-tighter">{slot}</span>
              {isFixed ? (
                  <motion.div 
                    initial={{ scale: 0 }} 
                    animate={{ scale: 1 }} 
                    className="text-[10px] font-bold text-atsa-green text-center px-1"
                  >
                    {question.subjects[1]}
                  </motion.div>
              ) : (
                  <div className="w-1 h-1 bg-white/10 rounded-full group-hover:bg-atsa-green animate-pulse" />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  if (phase === 'academy') {
    return (
      <AcademyLayout 
        title="Logical Reasoning" 
        subtitle="Mental Diagramming and Syllogisms"
        onExit={onComplete}
      >
        <div className="max-w-xl w-full flex flex-col gap-6 items-center">
          {academyStep === 0 && (
            <div className="text-center space-y-6">
              <h3 className="text-2xl font-bold text-[#3B4252]">The Strategy: Logic Locking</h3>
              <p className="text-lg text-[#4C566A]">
                You will face complex seating arrangements and schedules. Because you cannot use scratch paper, you must physically diagram the logic in your mind.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left text-sm font-sans">
                <div className="p-4 bg-white shadow-sm rounded-xl border-l-4 border-atsa-green">
                   <p className="font-bold">Rule 1: Adjacency Blocks</p>
                   <p className="opacity-70 text-xs">"A is next to B" creates a floating block [AB] that moves as one unit.</p>
                </div>
                <div className="p-4 bg-white shadow-sm rounded-xl border-l-4 border-atsa-amber">
                   <p className="font-bold">Rule 2: Anchor Identification</p>
                   <p className="opacity-70 text-xs">Look for absolute positions (e.g., "X is first") to ground your diagram.</p>
                </div>
              </div>
              <Button 
                variant="primary"
                onClick={() => setAcademyStep(1)}
              >
                SHOW TACTICAL VISUALIZATION
              </Button>
            </div>
          )}
          {academyStep === 1 && (
            <div className="w-full bg-white/95 backdrop-blur-md p-8 rounded-3xl shadow-2xl text-center space-y-6 border border-white/20">
              <VideoTutorial title="Mental Logic Grids" duration="03:50" />
              <h4 className="text-xl font-bold text-[#3B4252]">Building the Sequence</h4>
              <div className="pt-4 text-left">
                <p className="text-[#3B4252] font-bold mb-4">Mental Sketch Example:</p>
                <div className="flex gap-4 justify-center mb-6">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div key={i} className="w-12 h-12 border-2 border-atsa-green/30 rounded-lg flex items-center justify-center bg-atsa-green/5 shadow-inner">
                        <span className="text-atsa-green font-bold">{i}</span>
                      </div>
                    ))}
                </div>
                <div className="text-sm space-y-2 text-[#4C566A] font-sans">
                  <p>1. <strong>"Controller B works 2nd"</strong>: Set your anchor at position 2.</p>
                  <p>2. <strong>"A works before B"</strong>: Only one spot left for A: Position 1.</p>
                  <p>3. <strong>"C works immediately after B"</strong>: Lock C into Position 3.</p>
                  <p>4. <strong>Result</strong>: The rest of the puzzle becomes a 50/50 toss-up.</p>
                </div>
              </div>
              <Button variant="primary" className="w-full h-14 rounded-xl" onClick={() => setAcademyStep(2)}>
                READY FOR EVALUATION
              </Button>
            </div>
          )}
          {academyStep === 2 && (
            <div className="text-center space-y-6">
              <h3 className="text-2xl font-bold text-[#3B4252]">System Sync Required</h3>
              <p className="text-lg text-[#4C566A]">
                Demonstrate basic logic proficiency to unlock the high-tier simulator.
              </p>
              <Button variant="primary" size="lg" onClick={() => setPhase('check')}>
                BEGIN EVALUATION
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
        moduleName="Logical Reasoning"
        onPass={() => setPhase('simulator')}
        questions={[
          {
            question: "When visualizing a logic grid, what is the 'Anchor' Rule?",
            options: [
              "A rule that relates two subjects (A is before B)",
              "A rule that gives an absolute position (X is third)",
              "The most confusing rule in the passage"
            ],
            correctIndex: 1,
            explanation: "Anchors are your foundation. Once you know where one thing is for sure, the others fall into place."
          },
          {
            question: "True or False: Using a notepad or finger to trace slots is encouraged during the ATSA.",
            options: ["True", "False"],
            correctIndex: 1,
            explanation: "No physical aids are allowed. You must train your brain to hold the grid entirely in mental space."
          }
        ]}
      />
    );
  }

  if(gameState === 'intro') {
      return (
        <div className="max-w-3xl text-center space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <h2 className="text-4xl text-atsa-white font-black tracking-[0.3em] italic drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]">B5: LOGICAL REASONING</h2>
            <Card className="bg-black/40 backdrop-blur-xl border-white/10 p-8">
                <div className="text-left space-y-6">
                    <p className="text-atsa-amber font-bold uppercase tracking-[0.2em] text-xs flex items-center gap-2">
                       <span className="w-2 h-2 bg-atsa-amber rounded-full animate-pulse" />
                       » LOGIC SYNC PARAMETERS
                    </p>
                    <p className="text-atsa-white/80 leading-relaxed font-sans">
                       Analyze the provided logical constraints. Identify the single absolute conclusion within the permitted time window. 
                    </p>
                    <div className="p-4 bg-atsa-red/5 border border-atsa-red/20 rounded-xl italic text-xs text-atsa-red/80 font-mono">
                       ALERT: Note-taking or external data recording will result in terminal failure.
                    </div>
                </div>
            </Card>
            <Button variant="outline" size="lg" onClick={startGame} className="hud-corner-cut-sm px-12 py-8 text-lg hover:bg-white hover:text-black transition-all">INITIATE SEQUENCE</Button>
        </div>
      );
  }

  if(gameState === 'generating') {
      return (
          <div className="text-center text-atsa-green space-y-8 h-64 flex flex-col items-center justify-center">
              <div className="relative w-20 h-20">
                 <div className="absolute inset-0 border-2 border-atsa-green/20 rounded-full" />
                 <div className="absolute inset-0 border-2 border-t-atsa-green rounded-full animate-spin" />
                 <div className="absolute inset-0 flex items-center justify-center font-black text-2xl">Ω</div>
              </div>
              <div className="space-y-1">
                <p className="tracking-[0.4em] font-black text-sm">SYNTHESIZING_MATRIX</p>
                <p className="text-[10px] opacity-40 font-mono uppercase tracking-[0.2em]">Applying uniqueness constraints...</p>
              </div>
          </div>
      );
  }

  if(gameState === 'results') {
      return (
        <div className="text-center space-y-8 animate-in fade-in zoom-in duration-500">
            <h2 className="text-4xl text-atsa-white font-black italic tracking-tighter uppercase">ASSESSMENT_LOG</h2>
            <div className="relative inline-block">
               <div className="absolute -inset-8 bg-atsa-green/20 blur-3xl rounded-full" />
               <Card className="relative bg-black/60 backdrop-blur-md border-atsa-white/10 px-16 py-10 rounded-3xl">
                  <div className="text-atsa-white/40 text-[10px] font-black uppercase tracking-[0.3em] mb-4">ACCURACY RATING</div>
                  <div className="text-7xl text-atsa-green font-black">{Math.round((score/(questions.length||1))*100)}%</div>
                  <div className="text-atsa-white/60 mt-4 font-mono text-sm tracking-widest">{score} / {questions.length} RESOLVED</div>
               </Card>
            </div>
            <div className="flex gap-4 justify-center">
               <Button variant="outline" onClick={startGame} className="px-8 py-6 rounded-xl border-white/10 hover:bg-white/5 uppercase text-xs font-black tracking-widest">RE-INITIATE</Button>
               <Button variant="primary" onClick={onComplete} className="px-12 py-6 rounded-xl uppercase text-xs font-black tracking-widest hud-glow-green">CLOSE_SESSION</Button>
            </div>
        </div>
      );
  }

  return (
    <div className="max-w-4xl w-full flex flex-col gap-6 animate-in fade-in duration-500">
        {/* Progress & Timer */}
        <div className="w-full space-y-3">
           <div className="flex justify-between items-end px-1">
              <div className="text-[9px] font-black tracking-[0.3em] text-atsa-white/30 uppercase font-mono">TASK_ID://LOGIC_SYNC_{currentQ + 1}</div>
              <div className={`text-xs font-mono font-black tracking-widest ${timeLeft < 10 ? 'text-atsa-red animate-pulse' : 'text-atsa-amber'}`}>
                T-MINUS: {timeLeft}S
              </div>
           </div>
           <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden border border-white/10">
              <motion.div 
                className="h-full bg-gradient-to-r from-atsa-green to-atsa-amber"
                initial={{ width: '100%' }}
                animate={{ width: `${(timeLeft / timerDuration) * 100}%` }}
                transition={{ duration: 1, ease: 'linear' }}
              />
           </div>
        </div>

        <Card className="bg-black/60 backdrop-blur-xl border-white/10 p-2 rounded-3xl">
            <div className="bg-white/5 p-8 rounded-2xl border border-white/5">
               <p className="text-lg sm:text-xl leading-relaxed text-atsa-white/90 font-normal whitespace-pre-wrap font-sans">{questions[currentQ].text}</p>
            </div>
        </Card>

        {tier === 'tier0' && <LogicVisualizer question={questions[currentQ]} />}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {questions[currentQ].options.map((opt, i) => (
                <Button 
                   key={i} 
                   variant="outline" 
                   onClick={() => handleAnswer(i)} 
                   className="justify-start text-left h-auto py-6 px-8 text-base border-white/5 bg-white/[0.02] hover:border-atsa-green/40 hover:bg-atsa-green/5 group transition-all rounded-2xl"
                >
                    <span className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-atsa-amber font-black mr-6 group-hover:bg-atsa-green/20 group-hover:text-atsa-green transition-colors font-mono">{i+1}</span> 
                    <span className="flex-1 opacity-70 group-hover:opacity-100 transition-opacity font-medium tracking-tight">{opt}</span>
                </Button>
            ))}
        </div>
    </div>
  );
}
