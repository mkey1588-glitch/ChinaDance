import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { WidgetId } from '@/core/types';
import { widgets, widgetList } from './registry';
import { awardLabXP, recordGlobalLabResult, unlockLabAchievement } from './progressBridge';
import { scoreToStars, type WidgetRecord } from './types';

const memoryStorage: StateStorage = (() => {
  const map = new Map<string, string>();
  return {
    getItem: (name) => map.get(name) ?? null,
    setItem: (name, value) => {
      map.set(name, value);
    },
    removeItem: (name) => {
      map.delete(name);
    },
  };
})();

function resolveStorage(): StateStorage {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // fallback in restricted environments
  }
  return memoryStorage;
}

interface LabProgressState {
  records: Partial<Record<WidgetId, WidgetRecord>>;
  totalLabXP: number;
  unlockedBadges: string[];
  recordResult: (
    widgetId: WidgetId,
    score: number,
    options?: { detailKey?: string; durationMin?: number },
  ) => { xpEarned: number; isNewBest: boolean; stars: 0 | 1 | 2 | 3 };
  markDetail: (widgetId: WidgetId, detailKey: string) => void;
  resetLabProgress: () => void;
}

function emptyRecord(): WidgetRecord {
  return {
    bestScore: 0,
    stars: 0,
    playCount: 0,
    completed: false,
    lastPlayedAt: 0,
    details: {},
  };
}

export const useLabStore = create<LabProgressState>()(
  persist(
    (set, get) => ({
      records: {},
      totalLabXP: 0,
      unlockedBadges: [],

      recordResult: (widgetId, rawScore, options) => {
        const score = Math.max(0, Math.min(100, Math.round(rawScore)));
        const stars = scoreToStars(score);
        const prev = get().records[widgetId] ?? emptyRecord();

        const passed = score >= 60;
        const isNewBest = score > prev.bestScore;

        const nextDetails = options?.detailKey
          ? { ...prev.details, [options.detailKey]: true }
          : prev.details;

        const nextRecord: WidgetRecord = {
          bestScore: Math.max(prev.bestScore, score),
          stars: Math.max(prev.stars, stars) as 0 | 1 | 2 | 3,
          playCount: prev.playCount + 1,
          completed: prev.completed || passed,
          lastPlayedAt: Date.now(),
          details: nextDetails,
        };

        const nextRecords: Partial<Record<WidgetId, WidgetRecord>> = {
          ...get().records,
          [widgetId]: nextRecord,
        };

        // Sync with global progress store (@/core/progress) on passing attempt
        let xpEarned = 0;
        if (passed) {
          xpEarned = recordGlobalLabResult(widgetId, score, options?.durationMin ?? 2);
        }

        // Special mastery bonuses tracked locally and synced to global achievements
        const nextBadges = new Set(get().unlockedBadges);
        const addBonusBadge = (id: string, bonusXp: number, reason: string) => {
          if (!nextBadges.has(id)) {
            nextBadges.add(id);
            unlockLabAchievement(id);
            if (bonusXp > 0) {
              awardLabXP(bonusXp, reason);
              xpEarned += bonusXp;
            }
          }
        };

        if (passed) {
          nextBadges.add('lab-first-try');
        }
        if (widgetId === 'rhythm-tap' && score >= 85) {
          nextBadges.add('lab-rhythm-master');
        }
        if (
          widgetId === 'circle-trace' &&
          nextDetails.pingyuan &&
          nextDetails.liyuan &&
          nextDetails.bazi
        ) {
          addBonusBadge('lab-circle-master', 15, '实验室 · 三圆全达标');
        }
        if (widgetId === 'hand-shape' && passed) {
          nextBadges.add('lab-hand-master');
        }
        if (widgetId === 'direction-points' && passed) {
          nextBadges.add('lab-direction-master');
        }
        const allCleared = widgetList.every((w) => nextRecords[w.id]?.completed);
        if (allCleared) {
          nextBadges.add('lab-all-8');
        }

        set({
          records: nextRecords,
          totalLabXP: get().totalLabXP + xpEarned,
          unlockedBadges: Array.from(nextBadges),
        });

        return { xpEarned, isNewBest, stars };
      },

      markDetail: (widgetId, detailKey) => {
        const prev = get().records[widgetId] ?? emptyRecord();
        if (prev.details[detailKey]) return;
        const nextDetails = { ...prev.details, [detailKey]: true };
        set({
          records: {
            ...get().records,
            [widgetId]: {
              ...prev,
              details: nextDetails,
              lastPlayedAt: Date.now(),
            },
          },
        });
      },

      resetLabProgress: () =>
        set({
          records: {},
          totalLabXP: 0,
          unlockedBadges: [],
        }),
    }),
    {
      name: 'wuyun-lab-progress-v1',
      storage: createJSONStorage(() => resolveStorage()),
    },
  ),
);

export function getLabSummary(records: Partial<Record<WidgetId, WidgetRecord>>): {
  completedCount: number;
  totalCount: number;
  totalStars: number;
  maxStars: number;
} {
  const totalCount = widgetList.length;
  let completedCount = 0;
  let totalStars = 0;
  for (const w of widgetList) {
    const rec = records[w.id];
    if (rec?.completed) completedCount++;
    totalStars += rec?.stars ?? 0;
  }
  return {
    completedCount,
    totalCount,
    totalStars,
    maxStars: totalCount * 3,
  };
}
