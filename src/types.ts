export type Tier = 'tier0' | 'tier1' | 'tier2' | 'tier3';

export interface UserStats {
  moduleA1: ModuleStats;
  moduleA2: ModuleStats;
  moduleA3: ModuleStats;
  moduleA4: ModuleStats;
  moduleB5: ModuleStats;
  moduleB6: ModuleStats;
  moduleB7: ModuleStats;
  fullSimulationsCompleted: number;
}

export interface ModuleStats {
  attempts: number;
  averageScore: number;
  highestScore: number;
  lastPlayed: string | null;
  weaknesses: string[];
}

export const INITIAL_USER_STATS: UserStats = {
  moduleA1: { attempts: 0, averageScore: 0, highestScore: 0, lastPlayed: null, weaknesses: [] },
  moduleA2: { attempts: 0, averageScore: 0, highestScore: 0, lastPlayed: null, weaknesses: [] },
  moduleA3: { attempts: 0, averageScore: 0, highestScore: 0, lastPlayed: null, weaknesses: [] },
  moduleA4: { attempts: 0, averageScore: 0, highestScore: 0, lastPlayed: null, weaknesses: [] },
  moduleB5: { attempts: 0, averageScore: 0, highestScore: 0, lastPlayed: null, weaknesses: [] },
  moduleB6: { attempts: 0, averageScore: 0, highestScore: 0, lastPlayed: null, weaknesses: [] },
  moduleB7: { attempts: 0, averageScore: 0, highestScore: 0, lastPlayed: null, weaknesses: [] },
  fullSimulationsCompleted: 0,
};
