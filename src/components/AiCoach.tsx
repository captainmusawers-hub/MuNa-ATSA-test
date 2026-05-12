import React, { useState, useEffect } from 'react';
import { ProgressData } from '../lib/progress';
import { Card } from './ui';
import { BrainCircuit, TrendingUp, AlertTriangle, Crosshair, Zap, Loader2 } from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";

interface AiCoachProps {
  data: ProgressData;
}

export function AiCoach({ data }: AiCoachProps) {
  const [analysis, setAnalysis] = useState<{
    level: string;
    message: string;
    actionItems: string[];
    struggles: string[];
    strengths: string[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function generateFeedback() {
      const modulesWithData = Object.keys(data).filter((k) => data[k].attempts > 0);
      
      if (modulesWithData.length === 0) {
        setAnalysis({
          level: 'NOVICE',
          message: 'No flight data recorded. Complete modules to receive your personalized training program.',
          actionItems: [
            'Complete Module A1 to baseline your math processing speed.',
            'Try Module B6 to establish your behavioral profile.'
          ],
          struggles: [],
          strengths: []
        });
        setLoading(false);
        return;
      }

      // 1. Check Cache first
      const dataHash = JSON.stringify(data);
      const cached = localStorage.getItem('atsa_ai_coach_cache');
      if (cached) {
        try {
          const { hash, result, timestamp } = JSON.parse(cached);
          // Only use cache if it's the same data and less than 1 hour old
          if (hash === dataHash && Date.now() - timestamp < 3600000) {
            setAnalysis(result);
            setLoading(false);
            return;
          }
        } catch (e) {
          console.warn("Failed to parse AI coach cache", e);
        }
      }

      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        
        const prompt = `
          Analyze the following user performance data from an Air Traffic Skills Assessment (ATSA) training application.
          Provide structured feedback and action items. Specific metrics exist in the details object:
          - A1 tracks errorTypes: 'echo' (user typed the number they saw instead of difference), 'addition' (user added instead of tracking difference), 'other'.
          - A2 tracks accuracy and errors in variable assignment solving.
          - A4 tracks 'crashes' (failing to delete planes on collision courses).
          Call out these specific behaviors when offering targeted advice. Give them a pilot classification level.
          Data: ${dataHash}
        `;

        const response = await ai.models.generateContent({
          model: "gemini-2.0-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                level: { type: Type.STRING, description: "The pilot classification level (e.g., CADET, ADVANCED, VETERAN)." },
                message: { type: Type.STRING, description: "A highly sophisticated 2-3 sentence personalized message summarizing their performance and state." },
                actionItems: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3 targeted directives for improvement, linking to specific academy modules where possible." },
                struggles: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Module IDs (e.g., A1, A4) the user struggles with." },
                strengths: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Module IDs (e.g., A2, B5) the user is strong in." },
              },
              required: ["level", "message", "actionItems", "struggles", "strengths"]
            }
          }
        });

        const result = JSON.parse(response.text.trim());
        setAnalysis(result);

        // 2. Update Cache
        localStorage.setItem('atsa_ai_coach_cache', JSON.stringify({
          hash: dataHash,
          result: result,
          timestamp: Date.now()
        }));

      } catch (e: unknown) {
        // Handle 429 specifically
        const errMsg = e instanceof Error ? e.message : String(e);
        const isQuotaError = errMsg.includes('429') || errMsg.includes('quota');
        
        if (!isQuotaError) {
           console.error("AI coaching failed:", e);
        }

        // Fallback to static logic
        let totalAttempts = 0; let totalPassed = 0; let struggles: string[] = []; let strengths: string[] = [];
        Object.entries(data).forEach(([id, stats]) => {
          totalAttempts += stats.attempts; totalPassed += stats.passed;
          const passRate = stats.attempts > 0 ? stats.passed / stats.attempts : 0;
          if (stats.attempts >= 1) { 
            if (passRate < 0.6) struggles.push(id.toUpperCase()); 
            if (passRate >= 0.8) strengths.push(id.toUpperCase()); 
          }
        });

        const message = isQuotaError 
          ? "The AI cognitive engine is currently at peak capacity. Providing localized performance analysis based on available telemetry."
          : "Encrypted communication link unstable. Running localized heuristics analysis.";

        const actionItems = struggles.length > 0
          ? [`Intensive focus required on ${struggles.join(', ')} systems.`, 'Review operational procedure videos.', 'Maintain sequence spacing in high-density sectors.']
          : ['Continue current training trajectory.', 'Consider Tier 3 simulation for stress testing.', 'Optimize reaction times in spatial awareness modules.'];

        setAnalysis({ 
          level: totalPassed / totalAttempts > 0.8 ? 'ADVANCED' : 'CADET', 
          message, 
          actionItems, 
          struggles, 
          strengths 
        });
      } finally {
        setLoading(false);
      }
    }

    generateFeedback();
  }, [data]);

  return (
    <Card className="w-full bg-[#111111] border-atsa-amber/30 text-atsa-white p-6 relative overflow-hidden min-h-[300px]">
      <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'linear-gradient(#f5f5f5 1px, transparent 1px), linear-gradient(90deg, #f5f5f5 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
      
      <div className="flex flex-col md:flex-row gap-6 relative z-10 w-full h-full">
        {loading || !analysis ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-12 text-atsa-amber">
            <Loader2 className="w-8 h-8 animate-spin mb-4" />
            <p className="tracking-widest uppercase text-sm">Gemini AI is analyzing your neurometrics...</p>
          </div>
        ) : (
          <>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-4 border-b border-atsa-amber/20 pb-4">
                <div className="p-3 bg-atsa-amber/10 rounded-full text-atsa-amber shadow-[0_0_15px_rgba(255,191,0,0.2)]">
                  <BrainCircuit className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <h2 className="text-xl font-bold tracking-widest text-atsa-amber flex items-center gap-2">
                    AI PERFORMANCE COACH
                  </h2>
                  <div className="text-xs text-atsa-white/50 tracking-widest uppercase">Powered by Gemini</div>
                </div>
              </div>
              
              <div className="mb-6 space-y-4">
                <p className="text-sm text-atsa-white/90 leading-relaxed italic border-l-2 border-atsa-amber/50 pl-4 bg-atsa-amber/5 p-3">
                  "{analysis.message}"
                </p>
                
                <div className="flex flex-wrap gap-4 text-xs font-bold uppercase tracking-widest">
                  <div className="flex items-center gap-2 bg-black/50 px-3 py-1.5 rounded border border-white/10">
                    <TrendingUp className="w-4 h-4 text-atsa-green" />
                    Classification: <span className="text-atsa-green">{analysis.level}</span>
                  </div>
                  {analysis.strengths.length > 0 && (
                    <div className="flex items-center gap-2 bg-black/50 px-3 py-1.5 rounded border border-white/10">
                      <Zap className="w-4 h-4 text-atsa-green" />
                      Strengths: <span className="text-atsa-green">{analysis.strengths.join(', ')}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex-1 bg-black/60 rounded border border-atsa-white/10 p-4">
              <h3 className="text-sm font-bold text-atsa-white/70 tracking-widest uppercase mb-4 flex items-center gap-2">
                <Crosshair className="w-4 h-4" /> Targeted Directives
              </h3>
              <ul className="space-y-3">
                {analysis.actionItems.map((item, idx) => (
                  <li key={idx} className="text-sm flex gap-3 items-start bg-atsa-surface p-3 rounded border-l-2 border-atsa-amber">
                    <AlertTriangle className="w-4 h-4 text-atsa-amber shrink-0 mt-0.5" />
                    <span className="text-atsa-white/80">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
