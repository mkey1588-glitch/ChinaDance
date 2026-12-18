import type { WidgetId } from '@/core/types';
import { useProgress } from '@/core/progress';

/**
 * Direct integration with `@/core/progress` (`recordLab`, `awardXP`, `unlock`).
 * Automatically records lab completion, updates daily streak/minutes,
 * evaluates global achievements, and returns exact XP delta earned.
 */
export function recordGlobalLabResult(
  widgetId: WidgetId,
  score: number,
  durationMin = 2,
): number {
  try {
    const beforeXp = useProgress.getState().xp;
    useProgress.getState().recordLab(widgetId, score, durationMin);
    const afterXp = useProgress.getState().xp;
    return Math.max(0, afterXp - beforeXp);
  } catch {
    return 0;
  }
}

export function awardLabXP(amount: number, reason: string): void {
  if (amount <= 0) return;
  try {
    useProgress.getState().awardXP(amount, reason);
  } catch {
    // Graceful no-op in isolated environments
  }
}

export function unlockLabAchievement(achievementId: string): void {
  try {
    useProgress.getState().unlock(achievementId);
  } catch {
    // Graceful no-op in isolated environments
  }
}
