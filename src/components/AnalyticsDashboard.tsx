import React, { useEffect, useState } from 'react';
import { getProgress, ProgressData, ModuleStats } from '../lib/progress';
import { Card, Button } from './ui';
import { Activity, ShieldAlert } from 'lucide-react';
import { AiCoach } from './AiCoach';

const moduleNames: Record<string, string> = {
  a1: 'Difference Calculation',
  a2: 'Variable Assignments',
  a3: 'Spatial Relationship',
  a4: 'ATC Collision Sim',
  b5: 'Logical Reasoning',
  b6: 'Personality Inventory',
  b7: 'Reading Comprehension',
};

export default function AnalyticsDashboard({ onComplete }: { onComplete: () => void }) {
  const [data, setData] = useState<ProgressData>({});

  useEffect(() => {
    setData(getProgress());
  }, []);

  const statsArray: ModuleStats[] = Object.values(data);
  const totalAttempts = statsArray.reduce((acc, curr) => acc + curr.attempts, 0);
  const totalPassed = statsArray.reduce((acc, curr) => acc + curr.passed, 0);
  const sumScores = statsArray.reduce((acc, curr) => acc + curr.totalScore, 0);
  const modulesAttempted = statsArray.filter(d => d.attempts > 0).length;

  return (
    <div className="w-full min-h-full p-4 md:p-8 flex flex-col items-center bg-atsa-bg text-atsa-white font-mono gap-6 md:gap-8 overflow-y-auto">
      <div className="max-w-4xl w-full flex flex-col sm:flex-row justify-between items-start sm:items-end border-b border-atsa-green/30 pb-4 gap-4">
        <div>
          <h2 className="text-xl md:text-3xl text-atsa-green tracking-widest font-bold flex items-center gap-3 md:gap-4">
            <Activity className="w-6 h-6 md:w-8 md:h-8" />
            ANALYTICS_V4
          </h2>
          <p className="text-atsa-white/50 text-[10px] md:text-sm tracking-widest mt-1 md:mt-2 uppercase">Pilot Performance & Core Competencies</p>
        </div>
        <Button variant="outline" size="sm" onClick={onComplete} className="w-full sm:w-auto">ABORT_DASHBOARD</Button>
      </div>

      {Object.keys(data).length > 0 && (
        <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-atsa-surface border-atsa-green/30 p-4 flex flex-col justify-center items-center text-center">
            <span className="text-xs text-atsa-white/50 uppercase tracking-widest mb-1">Modules Attempted</span>
            <span className="text-3xl text-atsa-green font-bold">{modulesAttempted} / 7</span>
          </Card>
          <Card className="bg-atsa-surface border-atsa-green/30 p-4 flex flex-col justify-center items-center text-center">
            <span className="text-xs text-atsa-white/50 uppercase tracking-widest mb-1">Overall Pass Rate</span>
            <span className="text-3xl text-atsa-white font-bold">
              {totalAttempts > 0 ? Math.round((totalPassed / totalAttempts) * 100) : 0}%
            </span>
          </Card>
          <Card className="bg-atsa-surface border-atsa-green/30 p-4 flex flex-col justify-center items-center text-center">
            <span className="text-xs text-atsa-white/50 uppercase tracking-widest mb-1">Avg Score (All Modules)</span>
            <span className="text-3xl text-atsa-amber font-bold">
              {totalAttempts > 0 ? Math.round(sumScores / totalAttempts) : 0}
            </span>
          </Card>
        </div>
      )}

      <div className="max-w-4xl w-full">
        <AiCoach data={data} />
      </div>

      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 gap-4">
        {Object.entries(moduleNames).map(([id, name]) => {
          const stats = data[id];
          const attempts = stats?.attempts || 0;
          const highestScore = stats?.highestScore || 0;
          const passed = stats?.passed || 0;
          const passRate = attempts > 0 ? Math.round((passed / attempts) * 100) : 0;
          const lastAttempt = stats?.lastAttemptDate ? new Date(stats.lastAttemptDate).toLocaleString() : 'N/A';

          return (
            <Card key={id} className="bg-atsa-surface border-atsa-green/20">
              <div className="flex justify-between items-start mb-4 border-b border-white/10 pb-2">
                <span className="text-xs text-atsa-green/60 font-bold uppercase tracking-widest">Mod {id.toUpperCase()}</span>
                {attempts > 0 && passRate >= 80 ? (
                  <span className="text-xs bg-atsa-green/20 text-atsa-green px-2 py-0.5 rounded uppercase">Qualified</span>
                ) : attempts > 0 ? (
                  <span className="text-xs bg-atsa-red/20 text-atsa-red px-2 py-0.5 rounded uppercase">Review Needed</span>
                ) : (
                  <span className="text-xs bg-white/10 text-white/50 px-2 py-0.5 rounded uppercase">No Data</span>
                )}
              </div>
              <h3 className="text-lg font-bold text-atsa-white mb-4 leading-tight uppercase tracking-wide">{name}</h3>
              
              <div className="grid grid-cols-2 gap-4 text-sm mt-4">
                <div className="bg-white/5 p-2 rounded">
                  <div className="text-[10px] text-atsa-white/50 uppercase">Highest Score</div>
                  <div className="text-xl text-atsa-green">{highestScore}</div>
                </div>
                <div className="bg-white/5 p-2 rounded">
                  <div className="text-[10px] text-atsa-white/50 uppercase">Total Attempts</div>
                  <div className="text-xl text-atsa-amber">{attempts}</div>
                </div>
                <div className="bg-white/5 p-2 rounded">
                  <div className="text-[10px] text-atsa-white/50 uppercase">Clearance Rate</div>
                  <div className="text-xl text-atsa-white">{passRate}%</div>
                </div>
                <div className="bg-white/5 p-2 rounded">
                  <div className="text-[10px] text-atsa-white/50 uppercase">Last Session</div>
                  <div className="text-xs text-atsa-white/80 mt-1 truncate">{lastAttempt}</div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
      
      {Object.keys(data).length === 0 && (
          <div className="flex flex-col items-center mt-12 text-atsa-white/30">
            <ShieldAlert className="w-12 h-12 mb-4 opacity-50" />
            <p>NO FLIGHT DATA LOGGED YET.</p>
            <p className="text-xs mt-2">Complete modules to build your performance profile.</p>
          </div>
      )}
    </div>
  );
}
