export type WidgetId =
  | 'rhythm-tap'
  | 'hand-shape'
  | 'direction-points'
  | 'circle-trace'
  | 'breath-tichen'
  | 'pose-puzzle'
  | 'style-quiz'
  | 'balance-lab';

export interface WidgetMeta {
  id: WidgetId;
  title: string;
  subtitle?: string;
  description: string;
  category?: string;
  difficulty?: 1 | 2 | 3;
  xpReward?: number;
}
