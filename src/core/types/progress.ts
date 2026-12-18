import type { JointName } from './motion';

export type PracticeMode = 'follow' | 'hold' | 'rhythm' | 'diagnose';
export type PracticeGrade = 'S' | 'A' | 'B' | 'C';

export interface PracticeResult {
  id: string;
  motionId: string;
  mode: PracticeMode;
  startedAt: number;
  durationSec: number;
  score: number; // 0-100
  stars: 0 | 1 | 2 | 3;
  grade: PracticeGrade;
  maxCombo: number;
  jointScores: Partial<Record<JointName, number>>;
  feedback: string[];
}
