import type { WidgetId, WidgetMeta } from '@/core/types';

export type LabCategory = 'rhythm' | 'space' | 'posture' | 'style';

export interface LabWidgetMeta extends WidgetMeta {
  id: WidgetId;
  title: string;
  subtitle: string;
  description: string;
  category: LabCategory;
  categoryLabel: string;
  difficulty: 1 | 2 | 3;
  xpReward: number;
  durationLabel: string;
  sealChar: string;
  accent: 'vermilion' | 'indigo' | 'gold' | 'jade';
  trainingGoal: string;
  tips: string[];
}

export interface LabCompletionResult {
  widgetId: WidgetId;
  score: number; // 0-100
  stars: 0 | 1 | 2 | 3;
  summary: string;
  detailKey?: string;
}

export interface WidgetRecord {
  bestScore: number;
  stars: 0 | 1 | 2 | 3;
  playCount: number;
  completed: boolean;
  lastPlayedAt: number;
  details: Record<string, boolean>;
}

export interface WidgetRuntimeProps {
  inline?: boolean;
  config?: Record<string, unknown>;
  onComplete?: (result: LabCompletionResult) => void;
}

export function scoreToStars(score: number): 0 | 1 | 2 | 3 {
  if (score >= 90) return 3;
  if (score >= 78) return 2;
  if (score >= 60) return 1;
  return 0;
}
