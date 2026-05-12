import React, { useState } from 'react';
import { Button, Card } from '../ui';
import { ShieldCheck } from 'lucide-react';

interface Question {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface KnowledgeCheckProps {
  moduleName: string;
  questions: Question[];
  onPass: () => void;
}

export function KnowledgeCheck({ moduleName, questions, onPass }: KnowledgeCheckProps) {
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleSubmit = () => {
    if (selected === questions[currentQ].correctIndex) {
      if (currentQ + 1 >= questions.length) {
        onPass();
      } else {
        setShowExplanation(true);
      }
    } else {
      setFailed(true);
      setShowExplanation(true);
    }
  };

  const handleNext = () => {
    if (failed) {
      // Force restart check
      setCurrentQ(0);
      setSelected(null);
      setShowExplanation(false);
      setFailed(false);
    } else {
      setCurrentQ(q => q + 1);
      setSelected(null);
      setShowExplanation(false);
    }
  };

  return (
    <div className="max-w-3xl w-full mx-auto space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-atsa-white uppercase">Pre-Test Knowledge Check</h2>
        <p className="text-atsa-green/60 text-sm">{moduleName}</p>
      </div>
      
      <Card className="bg-black border-atsa-green/30">
        <div className="mb-4 flex justify-between items-center text-xs text-atsa-green/50">
          <span>Question {currentQ + 1} of {questions.length}</span>
          <span>{failed ? 'RETRY REQUIRED' : 'UNTIMED'}</span>
        </div>
        
        <p className="text-lg text-atsa-white mb-6">{questions[currentQ].question}</p>
        
        <div className="space-y-3">
          {questions[currentQ].options.map((opt, i) => (
            <Button
              key={i}
              variant={selected === i ? 'primary' : 'outline'}
              className={`w-full justify-start text-left h-auto py-3 px-4 ${showExplanation && i === questions[currentQ].correctIndex ? 'border-atsa-green bg-atsa-green/20' : ''} ${showExplanation && selected === i && selected !== questions[currentQ].correctIndex ? 'border-atsa-red bg-atsa-red/20' : ''}`}
              onClick={() => !showExplanation && setSelected(i)}
              disabled={showExplanation}
            >
              {opt}
            </Button>
          ))}
        </div>

        {showExplanation && (
          <div className={`mt-6 p-4 border ${failed ? 'bg-atsa-red/10 border-atsa-red/30' : 'bg-atsa-green/10 border-atsa-green/30'}`}>
            <h4 className={`font-bold mb-2 ${failed ? 'text-atsa-red' : 'text-atsa-green'}`}>
              {failed ? 'INCORRECT' : 'CORRECT'}
            </h4>
            <p className="text-sm text-atsa-white/80">{questions[currentQ].explanation}</p>
            <div className="mt-4 flex justify-end">
              <Button onClick={handleNext} variant={failed ? 'danger' : 'primary'}>
                {failed ? 'RESTART CHECK' : 'CONTINUE'}
              </Button>
            </div>
          </div>
        )}

        {!showExplanation && (
          <div className="mt-6 flex justify-end">
            <Button 
              onClick={handleSubmit} 
              disabled={selected === null}
              variant="outline"
            >
              SUBMIT ANSWER
            </Button>
          </div>
        )}
      </Card>
      
      <div className="text-center text-xs text-atsa-green/40">
        <ShieldCheck className="w-4 h-4 inline-block mr-1" />
        Verification required to unlock Examiner Mode
      </div>
    </div>
  );
}
