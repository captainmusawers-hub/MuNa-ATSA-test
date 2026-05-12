import { Tier } from '../types';

export interface ModuleStats {
  attempts: number;
  highestScore: number;
  totalScore: number;
  completed: number;
  passed: number;
  lastAttemptDate: string | null;
  details?: Record<string, any>; // Used for tracking specific metrics like error types
}

export type ProgressData = Record<string, ModuleStats>;

const STORAGE_KEY = 'atsa_progress_data';

const defaultStats: ModuleStats = {
  attempts: 0,
  highestScore: 0,
  totalScore: 0,
  completed: 0,
  passed: 0,
  lastAttemptDate: null,
};

export function getProgress(): ProgressData {
  if (typeof window === 'undefined') return {};
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    try {
      return JSON.parse(data);
    } catch {
      return {};
    }
  }
  return {};
}

export function saveProgress(data: ProgressData) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function recordAttempt(moduleId: string, score: number, passed: boolean, details?: Record<string, any>) {
  const data = getProgress();
  const stats = data[moduleId] || { ...defaultStats, details: {} };
  
  stats.attempts += 1;
  stats.completed += 1;
  stats.totalScore += score;
  
  if (score > stats.highestScore) {
    stats.highestScore = score;
  }
  
  if (passed) {
    stats.passed += 1;
  }
  
  stats.lastAttemptDate = new Date().toISOString();
  
  if (details) {
    stats.details = { ...stats.details, ...details };
  }
  
  data[moduleId] = stats;
  saveProgress(data);
}
