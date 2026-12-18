import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { PracticeGrade, PracticeResult, WidgetId } from '@/core/types';
import { courses, getLesson } from '@/content';
import {
  ACHIEVEMENTS,
  getAchievement,
  type AchievementEvalSnapshot,
  type DailyActivityRecord,
  type LabStatRecord,
} from './achievements';
import { getDanceCard, getDanceCardsForMotion } from './cards';
import {
  getDailyChallengeStatus,
  getWeeklyChallengeStatus,
  type ChallengeStatus,
} from './challenges';
import { diffDateKeys, toIsoWeekKey, toLocalDateKey } from './date';
import { getRankForXP } from './ranks';

export const PROGRESS_STORAGE_KEY = 'wuyun-progress-v1';
export const PROGRESS_SCHEMA_VERSION = 1;

export interface MotionPersonalBest {
  motionId: string;
  bestScore: number;
  bestStars: 0 | 1 | 2 | 3;
  bestGrade: PracticeGrade;
  bestCombo: number;
  sessionId: string;
  achievedAt: number;
  attempts: number;
}

export interface QuizRecord {
  best: number;
  lastScore: number;
  attempts: number;
  lastAt: number;
}

export interface XpLogEntry {
  id: string;
  amount: number;
  reason: string;
  at: number;
}

export interface ProgressNotification {
  id: string;
  kind: 'achievement' | 'card' | 'rank' | 'challenge';
  refId: string;
  title: string;
  subtitle?: string;
  xp?: number;
  at: number;
}

export interface LastVisitedLesson {
  courseId: string;
  lessonId: string;
  visitedAt: number;
}

export interface ProgressData {
  xp: number;
  level: number;
  streak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  dailyGoalMin: number;
  completedLessons: string[];
  lessonCompletedAt: Record<string, number>;
  quizScores: Record<string, number>;
  quizRecords: Record<string, QuizRecord>;
  practiceSessions: PracticeResult[];
  bestMotionScores: Record<string, MotionPersonalBest>;
  achievements: string[];
  achievementUnlockedAt: Record<string, number>;
  unlockedCards: string[];
  cardUnlockedAt: Record<string, number>;
  labStats: Record<string, LabStatRecord>;
  dailyActivity: Record<string, DailyActivityRecord>;
  activePathId: string | null;
  lastVisitedLesson: LastVisitedLesson | null;
  claimedDailyChallenges: Record<string, number>;
  claimedWeeklyChallenges: Record<string, number>;
  ghostWins: number;
  xpLog: XpLogEntry[];
  notifications: ProgressNotification[];
}

export interface ProgressActions {
  /** SPEC core actions */
  markLessonComplete: (lessonId: string, durationMin?: number) => void;
  recordQuiz: (lessonId: string, score: number) => void;
  recordPractice: (result: PracticeResult) => void;
  awardXP: (n: number, reason: string) => void;
  unlock: (id: string) => void;

  /** Extended gamification & settings actions */
  recordLab: (widgetId: WidgetId | string, score?: number, durationMin?: number) => void;
  recordLessonVisit: (courseId: string, lessonId: string) => void;
  setDailyGoalMin: (minutes: number) => void;
  setActivePath: (pathId: string | null) => void;
  claimChallenge: (period: 'daily' | 'weekly') => boolean;
  dismissNotification: (id: string) => void;
  clearNotifications: () => void;

  /** Persistence utilities */
  exportProgressJson: () => string;
  importProgressJson: (raw: string) => { ok: boolean; error?: string };
  resetProgress: () => void;

  /** Query helpers */
  getDailyChallenge: (now?: Date | number) => ChallengeStatus;
  getWeeklyChallenge: (now?: Date | number) => ChallengeStatus;
  getPracticeById: (sessionId: string) => PracticeResult | undefined;
}

export type ProgressStore = ProgressData & ProgressActions;

export function createInitialProgressData(): ProgressData {
  return {
    xp: 0,
    level: 1,
    streak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    dailyGoalMin: 15,
    completedLessons: [],
    lessonCompletedAt: {},
    quizScores: {},
    quizRecords: {},
    practiceSessions: [],
    bestMotionScores: {},
    achievements: [],
    achievementUnlockedAt: {},
    unlockedCards: [],
    cardUnlockedAt: {},
    labStats: {},
    dailyActivity: {},
    activePathId: null,
    lastVisitedLesson: null,
    claimedDailyChallenges: {},
    claimedWeeklyChallenges: {},
    ghostWins: 0,
    xpLog: [],
    notifications: [],
  };
}

const memoryStorageMap = new Map<string, string>();
const fallbackMemoryStorage: StateStorage = {
  getItem: (name) => memoryStorageMap.get(name) ?? null,
  setItem: (name, value) => {
    memoryStorageMap.set(name, value);
  },
  removeItem: (name) => {
    memoryStorageMap.delete(name);
  },
};

function getSafeStorage(): StateStorage {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // ignore restricted environments
  }
  return fallbackMemoryStorage;
}

let seqCounter = 0;
function nextUid(prefix: string, now: number): string {
  seqCounter = (seqCounter + 1) % 100000;
  return `${prefix}-${now}-${seqCounter}`;
}

export function createEmptyDailyActivity(date: string): DailyActivityRecord {
  return {
    date,
    minutes: 0,
    lessonsCompleted: 0,
    quizzesTaken: 0,
    practiceCount: 0,
    labsCompleted: 0,
    xpEarned: 0,
  };
}

function updateStreakForActivity(
  state: ProgressData,
  activityDateKey: string,
): Pick<ProgressData, 'streak' | 'longestStreak' | 'lastActiveDate'> {
  const prevDate = state.lastActiveDate;
  if (!prevDate) {
    return {
      streak: 1,
      longestStreak: Math.max(1, state.longestStreak),
      lastActiveDate: activityDateKey,
    };
  }
  const diff = diffDateKeys(prevDate, activityDateKey);
  if (diff === 0) {
    const nextStreak = Math.max(1, state.streak);
    return {
      streak: nextStreak,
      longestStreak: Math.max(state.longestStreak, nextStreak),
      lastActiveDate: prevDate,
    };
  }
  if (diff === 1) {
    const nextStreak = state.streak + 1;
    return {
      streak: nextStreak,
      longestStreak: Math.max(state.longestStreak, nextStreak),
      lastActiveDate: activityDateKey,
    };
  }
  if (diff < 0) {
    // Past event (e.g. imported or backdated): preserve existing latest streak
    return {
      streak: state.streak,
      longestStreak: state.longestStreak,
      lastActiveDate: prevDate,
    };
  }
  return {
    streak: 1,
    longestStreak: Math.max(state.longestStreak, 1),
    lastActiveDate: activityDateKey,
  };
}

export function getEffectiveStreak(
  state: Pick<ProgressData, 'streak' | 'lastActiveDate'>,
  now: Date | number = Date.now(),
): number {
  if (!state.lastActiveDate || state.streak <= 0) return 0;
  const diff = diffDateKeys(state.lastActiveDate, toLocalDateKey(now));
  if (diff > 1) return 0;
  return state.streak;
}

export function buildAchievementEvalSnapshot(state: ProgressData): AchievementEvalSnapshot {
  const completedSet = new Set(state.completedLessons);

  let completedCoursesCount = 0;
  let classicalLessonsCount = 0;
  const folkCoursesTouched = new Set<string>();

  if (courses.length > 0) {
    for (const course of courses) {
      const allLessons = course.units.flatMap((u) => u.lessons);
      if (allLessons.length > 0 && allLessons.every((l) => completedSet.has(l.id))) {
        completedCoursesCount += 1;
      }
      const completedInCourse = allLessons.filter((l) => completedSet.has(l.id)).length;
      if (
        course.system === 'classical-jixun' ||
        course.system === 'classical-shenyun' ||
        course.system === 'hantang' ||
        course.system === 'dunhuang'
      ) {
        classicalLessonsCount += completedInCourse;
      }
      if (course.system === 'folk' && completedInCourse > 0) {
        folkCoursesTouched.add(course.id);
      }
    }
  } else {
    // Fallback heuristic when content catalog is still empty (e.g. unit tests)
    for (const lessonId of state.completedLessons) {
      if (lessonId.startsWith('cl-')) classicalLessonsCount += 1;
      if (lessonId.startsWith('fk-')) {
        const prefix = lessonId.split('-').slice(0, 2).join('-');
        folkCoursesTouched.add(prefix);
      }
    }
  }

  return {
    xp: state.xp,
    streak: state.streak,
    longestStreak: state.longestStreak,
    dailyGoalMin: state.dailyGoalMin,
    completedLessons: state.completedLessons,
    quizScores: state.quizScores,
    practiceSessions: state.practiceSessions,
    labStats: state.labStats,
    dailyActivity: state.dailyActivity,
    unlockedCards: state.unlockedCards,
    ghostWins: state.ghostWins,
    completedCoursesCount,
    classicalLessonsCount,
    folkCoursesTouchedCount: folkCoursesTouched.size,
  };
}

function pushNotification(draft: ProgressData, item: ProgressNotification): void {
  draft.notifications = [item, ...draft.notifications].slice(0, 20);
}

function addXpInternal(
  draft: ProgressData,
  amount: number,
  reason: string,
  now: number,
  dateKey: string,
): void {
  const delta = Math.max(0, Math.round(amount));
  if (delta <= 0) return;

  const prevRank = getRankForXP(draft.xp);
  draft.xp += delta;
  const nextRank = getRankForXP(draft.xp);
  draft.level = nextRank.level;

  const prevAct = draft.dailyActivity[dateKey] ?? createEmptyDailyActivity(dateKey);
  draft.dailyActivity = {
    ...draft.dailyActivity,
    [dateKey]: {
      ...prevAct,
      xpEarned: prevAct.xpEarned + delta,
    },
  };

  draft.xpLog = [
    { id: nextUid('xp', now), amount: delta, reason, at: now },
    ...draft.xpLog,
  ].slice(0, 60);

  if (nextRank.level > prevRank.level) {
    pushNotification(draft, {
      id: nextUid('rank', now),
      kind: 'rank',
      refId: `rank-${nextRank.level}`,
      title: `段位晋升 · ${nextRank.name}`,
      subtitle: nextRank.motto,
      at: now,
    });
  }
}

function unlockCardInternal(draft: ProgressData, cardId: string, now: number): boolean {
  if (draft.unlockedCards.includes(cardId)) return false;
  const card = getDanceCard(cardId);
  if (!card) return false;

  draft.unlockedCards = [...draft.unlockedCards, cardId];
  draft.cardUnlockedAt = { ...draft.cardUnlockedAt, [cardId]: now };
  pushNotification(draft, {
    id: nextUid('card', now),
    kind: 'card',
    refId: card.id,
    title: `收录舞谱 · ${card.title}`,
    subtitle: card.poem,
    at: now,
  });
  return true;
}

function evaluateAchievementsInternal(draft: ProgressData, now: number, dateKey: string): void {
  for (let pass = 0; pass < 3; pass++) {
    const snap = buildAchievementEvalSnapshot(draft);
    let newlyUnlocked = false;

    for (const def of ACHIEVEMENTS) {
      if (draft.achievements.includes(def.id)) continue;
      if (def.getProgress(snap) >= def.target) {
        draft.achievements = [...draft.achievements, def.id];
        draft.achievementUnlockedAt = { ...draft.achievementUnlockedAt, [def.id]: now };
        pushNotification(draft, {
          id: nextUid('ach', now),
          kind: 'achievement',
          refId: def.id,
          title: `成就达成 · ${def.title}`,
          subtitle: def.description,
          xp: def.xpReward,
          at: now,
        });
        addXpInternal(draft, def.xpReward, `成就「${def.title}」`, now, dateKey);
        newlyUnlocked = true;
      }
    }

    if (!newlyUnlocked) break;
  }
}

function extractProgressData(state: ProgressStore): ProgressData {
  return {
    xp: state.xp,
    level: state.level,
    streak: state.streak,
    longestStreak: state.longestStreak,
    lastActiveDate: state.lastActiveDate,
    dailyGoalMin: state.dailyGoalMin,
    completedLessons: state.completedLessons,
    lessonCompletedAt: state.lessonCompletedAt,
    quizScores: state.quizScores,
    quizRecords: state.quizRecords,
    practiceSessions: state.practiceSessions,
    bestMotionScores: state.bestMotionScores,
    achievements: state.achievements,
    achievementUnlockedAt: state.achievementUnlockedAt,
    unlockedCards: state.unlockedCards,
    cardUnlockedAt: state.cardUnlockedAt,
    labStats: state.labStats,
    dailyActivity: state.dailyActivity,
    activePathId: state.activePathId,
    lastVisitedLesson: state.lastVisitedLesson,
    claimedDailyChallenges: state.claimedDailyChallenges,
    claimedWeeklyChallenges: state.claimedWeeklyChallenges,
    ghostWins: state.ghostWins,
    xpLog: state.xpLog,
    notifications: state.notifications,
  };
}

function gradeXp(grade: PracticeGrade): number {
  switch (grade) {
    case 'S':
      return 60;
    case 'A':
      return 45;
    case 'B':
      return 30;
    case 'C':
    default:
      return 20;
  }
}

function rebuildBestMotionScores(
  sessions: PracticeResult[],
  existing?: Record<string, MotionPersonalBest>,
): Record<string, MotionPersonalBest> {
  const out: Record<string, MotionPersonalBest> = existing ? { ...existing } : {};
  // Process oldest to newest so attempts & bests aggregate accurately
  const chronological = [...sessions].sort((a, b) => a.startedAt - b.startedAt);
  for (const s of chronological) {
    const prev = out[s.motionId];
    if (!prev) {
      out[s.motionId] = {
        motionId: s.motionId,
        bestScore: s.score,
        bestStars: s.stars,
        bestGrade: s.grade,
        bestCombo: s.maxCombo,
        sessionId: s.id,
        achievedAt: s.startedAt,
        attempts: 1,
      };
    } else if (!existing) {
      out[s.motionId] = {
        motionId: s.motionId,
        bestScore: s.score >= prev.bestScore ? s.score : prev.bestScore,
        bestStars: s.stars > prev.bestStars ? s.stars : prev.bestStars,
        bestGrade: s.score >= prev.bestScore ? s.grade : prev.bestGrade,
        bestCombo: Math.max(prev.bestCombo, s.maxCombo),
        sessionId: s.score >= prev.bestScore ? s.id : prev.sessionId,
        achievedAt: s.score >= prev.bestScore ? s.startedAt : prev.achievedAt,
        attempts: prev.attempts + 1,
      };
    }
  }
  return out;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isValidPracticeResult(v: unknown): v is PracticeResult {
  if (!isPlainObject(v)) return false;
  return (
    typeof v.id === 'string' &&
    typeof v.motionId === 'string' &&
    typeof v.mode === 'string' &&
    typeof v.startedAt === 'number' &&
    typeof v.durationSec === 'number' &&
    typeof v.score === 'number' &&
    typeof v.stars === 'number' &&
    typeof v.grade === 'string' &&
    typeof v.maxCombo === 'number'
  );
}

export const useProgress = create<ProgressStore>()(
  persist(
    (set, get) => ({
      ...createInitialProgressData(),

      markLessonComplete: (lessonId, durationMin) => {
        if (!lessonId) return;
        const now = Date.now();
        const today = toLocalDateKey(now);
        const found = getLesson(lessonId);
        const mins = Math.max(1, Math.round(durationMin ?? found?.lesson.durationMin ?? 10));

        set((state) => {
          const draft = extractProgressData(state);
          const alreadyDone = draft.completedLessons.includes(lessonId);

          if (!alreadyDone) {
            draft.completedLessons = [...draft.completedLessons, lessonId];
            draft.lessonCompletedAt = { ...draft.lessonCompletedAt, [lessonId]: now };
            addXpInternal(
              draft,
              50,
              `完成课时「${found?.lesson.title ?? lessonId}」`,
              now,
              today,
            );
          }

          const prevAct = draft.dailyActivity[today] ?? createEmptyDailyActivity(today);
          draft.dailyActivity = {
            ...draft.dailyActivity,
            [today]: {
              ...prevAct,
              minutes: prevAct.minutes + (alreadyDone ? Math.min(5, mins) : mins),
              lessonsCompleted: prevAct.lessonsCompleted + (alreadyDone ? 0 : 1),
            },
          };

          Object.assign(draft, updateStreakForActivity(draft, today));

          // Unlock any 舞谱卡 associated with motions referenced by this lesson
          const motionIds = new Set<string>(found?.lesson.motionIds ?? []);
          if (found?.lesson.practice?.motionId) {
            motionIds.add(found.lesson.practice.motionId);
          }
          for (const mid of motionIds) {
            for (const card of getDanceCardsForMotion(mid)) {
              unlockCardInternal(draft, card.id, now);
            }
          }

          evaluateAchievementsInternal(draft, now, today);
          return draft;
        });
      },

      recordQuiz: (lessonId, rawScore) => {
        if (!lessonId) return;
        const score = Math.max(0, Math.min(100, Math.round(rawScore)));
        const now = Date.now();
        const today = toLocalDateKey(now);

        set((state) => {
          const draft = extractProgressData(state);
          const prevBest = draft.quizScores[lessonId];
          const prevRec = draft.quizRecords[lessonId];
          const nextBest = prevBest !== undefined ? Math.max(prevBest, score) : score;

          draft.quizScores = { ...draft.quizScores, [lessonId]: nextBest };
          draft.quizRecords = {
            ...draft.quizRecords,
            [lessonId]: {
              best: nextBest,
              lastScore: score,
              attempts: (prevRec?.attempts ?? 0) + 1,
              lastAt: now,
            },
          };

          let xp = 0;
          if (prevBest === undefined) {
            xp = score >= 60 ? 20 : 8;
            if (score >= 100) xp += 15;
          } else if (score > prevBest) {
            xp = score >= 100 && prevBest < 100 ? 20 : 10;
          } else if (score >= 60) {
            xp = 5;
          }

          if (xp > 0) {
            addXpInternal(draft, xp, `随堂测验（${score} 分）`, now, today);
          }

          const prevAct = draft.dailyActivity[today] ?? createEmptyDailyActivity(today);
          draft.dailyActivity = {
            ...draft.dailyActivity,
            [today]: {
              ...prevAct,
              minutes: prevAct.minutes + 3,
              quizzesTaken: prevAct.quizzesTaken + 1,
            },
          };

          Object.assign(draft, updateStreakForActivity(draft, today));
          evaluateAchievementsInternal(draft, now, today);
          return draft;
        });
      },

      recordPractice: (result) => {
        const now = result.startedAt || Date.now();
        const dateKey = toLocalDateKey(now);
        const clampedScore = Math.max(0, Math.min(100, Math.round(result.score)));
        const cleanResult: PracticeResult = {
          ...result,
          score: clampedScore,
          durationSec: Math.max(1, Math.round(result.durationSec)),
          maxCombo: Math.max(0, Math.round(result.maxCombo)),
          feedback: Array.isArray(result.feedback) ? result.feedback : [],
          jointScores: result.jointScores ?? {},
        };

        set((state) => {
          const draft = extractProgressData(state);
          // Dedupe by session ID if submitted twice
          if (draft.practiceSessions.some((s) => s.id === cleanResult.id)) {
            return draft;
          }

          const prevBest = draft.bestMotionScores[cleanResult.motionId];
          const isFirstForMotion = !prevBest;
          const beatGhost = Boolean(prevBest && cleanResult.score > prevBest.bestScore);

          if (beatGhost) {
            draft.ghostWins += 1;
          }

          draft.bestMotionScores = {
            ...draft.bestMotionScores,
            [cleanResult.motionId]: prevBest
              ? {
                  motionId: cleanResult.motionId,
                  bestScore: Math.max(prevBest.bestScore, cleanResult.score),
                  bestStars:
                    cleanResult.stars > prevBest.bestStars
                      ? cleanResult.stars
                      : prevBest.bestStars,
                  bestGrade:
                    cleanResult.score >= prevBest.bestScore
                      ? cleanResult.grade
                      : prevBest.bestGrade,
                  bestCombo: Math.max(prevBest.bestCombo, cleanResult.maxCombo),
                  sessionId:
                    cleanResult.score >= prevBest.bestScore
                      ? cleanResult.id
                      : prevBest.sessionId,
                  achievedAt:
                    cleanResult.score >= prevBest.bestScore
                      ? cleanResult.startedAt
                      : prevBest.achievedAt,
                  attempts: prevBest.attempts + 1,
                }
              : {
                  motionId: cleanResult.motionId,
                  bestScore: cleanResult.score,
                  bestStars: cleanResult.stars,
                  bestGrade: cleanResult.grade,
                  bestCombo: cleanResult.maxCombo,
                  sessionId: cleanResult.id,
                  achievedAt: cleanResult.startedAt,
                  attempts: 1,
                },
          };

          draft.practiceSessions = [cleanResult, ...draft.practiceSessions].slice(0, 200);

          let xp = gradeXp(cleanResult.grade);
          if (isFirstForMotion) xp += 25;
          if (beatGhost) xp += 15;
          if (cleanResult.maxCombo >= 10) xp += 10;

          addXpInternal(
            draft,
            xp,
            `AI 陪练 · ${cleanResult.grade} 级（${cleanResult.score} 分）`,
            now,
            dateKey,
          );

          const practiceMins = Math.max(1, Math.round(cleanResult.durationSec / 60));
          const prevAct = draft.dailyActivity[dateKey] ?? createEmptyDailyActivity(dateKey);
          draft.dailyActivity = {
            ...draft.dailyActivity,
            [dateKey]: {
              ...prevAct,
              minutes: prevAct.minutes + practiceMins,
              practiceCount: prevAct.practiceCount + 1,
            },
          };

          Object.assign(draft, updateStreakForActivity(draft, dateKey));

          // Unlock 舞谱卡 if score meets threshold
          for (const card of getDanceCardsForMotion(cleanResult.motionId)) {
            const minScore = card.minPracticeScore ?? 70;
            if (cleanResult.score >= minScore) {
              unlockCardInternal(draft, card.id, now);
            }
          }

          evaluateAchievementsInternal(draft, now, dateKey);
          return draft;
        });
      },

      awardXP: (n, reason) => {
        const delta = Math.max(0, Math.round(n));
        if (delta <= 0) return;
        const now = Date.now();
        const today = toLocalDateKey(now);

        set((state) => {
          const draft = extractProgressData(state);
          addXpInternal(draft, delta, reason || '习舞奖励', now, today);
          evaluateAchievementsInternal(draft, now, today);
          return draft;
        });
      },

      unlock: (id) => {
        if (!id) return;
        const now = Date.now();
        const today = toLocalDateKey(now);

        set((state) => {
          const draft = extractProgressData(state);

          // 1. Known 舞谱卡
          const card = getDanceCard(id);
          if (card) {
            if (unlockCardInternal(draft, card.id, now)) {
              evaluateAchievementsInternal(draft, now, today);
            }
            return draft;
          }

          // 2. Known achievement or custom badge ID
          if (draft.achievements.includes(id)) {
            return draft;
          }
          const ach = getAchievement(id);
          draft.achievements = [...draft.achievements, id];
          draft.achievementUnlockedAt = { ...draft.achievementUnlockedAt, [id]: now };

          if (ach) {
            pushNotification(draft, {
              id: nextUid('ach', now),
              kind: 'achievement',
              refId: ach.id,
              title: `成就达成 · ${ach.title}`,
              subtitle: ach.description,
              xp: ach.xpReward,
              at: now,
            });
            addXpInternal(draft, ach.xpReward, `成就「${ach.title}」`, now, today);
          }

          evaluateAchievementsInternal(draft, now, today);
          return draft;
        });
      },

      recordLab: (widgetId, rawScore = 100, durationMin = 3) => {
        if (!widgetId) return;
        const score = Math.max(0, Math.min(100, Math.round(rawScore)));
        const mins = Math.max(1, Math.round(durationMin));
        const now = Date.now();
        const today = toLocalDateKey(now);

        set((state) => {
          const draft = extractProgressData(state);
          const prev = draft.labStats[widgetId];
          const isFirst = !prev || prev.completions === 0;
          const prevDay = prev ? toLocalDateKey(prev.lastAt) : null;

          draft.labStats = {
            ...draft.labStats,
            [widgetId]: {
              bestScore: Math.max(prev?.bestScore ?? 0, score),
              completions: (prev?.completions ?? 0) + 1,
              lastAt: now,
            },
          };

          let xp = isFirst ? 25 : prevDay !== today ? 15 : 5;
          if (score >= 85 && (prev?.bestScore ?? 0) < 85) {
            xp += 10;
          }
          addXpInternal(draft, xp, `互动实验室（${score} 分）`, now, today);

          const prevAct = draft.dailyActivity[today] ?? createEmptyDailyActivity(today);
          draft.dailyActivity = {
            ...draft.dailyActivity,
            [today]: {
              ...prevAct,
              minutes: prevAct.minutes + mins,
              labsCompleted: prevAct.labsCompleted + 1,
            },
          };

          Object.assign(draft, updateStreakForActivity(draft, today));
          evaluateAchievementsInternal(draft, now, today);
          return draft;
        });
      },

      recordLessonVisit: (courseId, lessonId) => {
        if (!courseId || !lessonId) return;
        set({
          lastVisitedLesson: { courseId, lessonId, visitedAt: Date.now() },
        });
      },

      setDailyGoalMin: (minutes) => {
        const clamped = Math.max(5, Math.min(240, Math.round(minutes)));
        set({ dailyGoalMin: clamped });
      },

      setActivePath: (pathId) => {
        set({ activePathId: pathId });
      },

      claimChallenge: (period) => {
        const now = Date.now();
        const today = toLocalDateKey(now);
        const state = get();
        const status =
          period === 'daily'
            ? getDailyChallengeStatus(state, now)
            : getWeeklyChallengeStatus(state, now);

        if (!status.completed || status.claimed) {
          return false;
        }

        set((curr) => {
          const draft = extractProgressData(curr);
          if (period === 'daily') {
            draft.claimedDailyChallenges = {
              ...draft.claimedDailyChallenges,
              [today]: now,
            };
          } else {
            const weekKey = toIsoWeekKey(now);
            draft.claimedWeeklyChallenges = {
              ...draft.claimedWeeklyChallenges,
              [weekKey]: now,
            };
          }

          pushNotification(draft, {
            id: nextUid('chal', now),
            kind: 'challenge',
            refId: status.id,
            title: `${period === 'daily' ? '今日赏格' : '本周雅集'} · ${status.title}`,
            subtitle: `已领取 +${status.xpReward} XP 赏格`,
            xp: status.xpReward,
            at: now,
          });

          addXpInternal(
            draft,
            status.xpReward,
            `${period === 'daily' ? '每日赏格' : '周常雅集'}「${status.title}」`,
            now,
            today,
          );
          evaluateAchievementsInternal(draft, now, today);
          return draft;
        });

        return true;
      },

      dismissNotification: (id) => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        }));
      },

      clearNotifications: () => {
        set({ notifications: [] });
      },

      exportProgressJson: () => {
        const data = extractProgressData(get());
        return JSON.stringify(
          {
            app: 'wuyun-chinese-dance',
            schemaVersion: PROGRESS_SCHEMA_VERSION,
            exportedAt: Date.now(),
            data,
          },
          null,
          2,
        );
      },

      importProgressJson: (raw) => {
        try {
          const parsed: unknown = JSON.parse(raw);
          if (!isPlainObject(parsed)) {
            return { ok: false, error: '备份文件内容不是有效的 JSON 对象。' };
          }
          const payload = isPlainObject(parsed.data) ? parsed.data : parsed;

          if (
            typeof payload.xp !== 'number' ||
            !Number.isFinite(payload.xp) ||
            payload.xp < 0
          ) {
            return { ok: false, error: '缺少有效的经验值 (xp) 字段，无法导入。' };
          }

          const base = createInitialProgressData();
          const xp = Math.max(0, Math.round(payload.xp));
          const completedLessons = Array.isArray(payload.completedLessons)
            ? Array.from(
                new Set(payload.completedLessons.filter((v): v is string => typeof v === 'string')),
              )
            : [];
          const achievements = Array.isArray(payload.achievements)
            ? Array.from(
                new Set(payload.achievements.filter((v): v is string => typeof v === 'string')),
              )
            : [];
          const unlockedCards = Array.isArray(payload.unlockedCards)
            ? Array.from(
                new Set(payload.unlockedCards.filter((v): v is string => typeof v === 'string')),
              )
            : [];
          const practiceSessions = Array.isArray(payload.practiceSessions)
            ? payload.practiceSessions.filter(isValidPracticeResult).slice(0, 200)
            : [];

          const quizScores: Record<string, number> = {};
          if (isPlainObject(payload.quizScores)) {
            for (const [k, v] of Object.entries(payload.quizScores)) {
              if (typeof v === 'number' && Number.isFinite(v)) {
                quizScores[k] = Math.max(0, Math.min(100, Math.round(v)));
              }
            }
          }

          const dailyGoalMin =
            typeof payload.dailyGoalMin === 'number' && Number.isFinite(payload.dailyGoalMin)
              ? Math.max(5, Math.min(240, Math.round(payload.dailyGoalMin)))
              : base.dailyGoalMin;

          const streak =
            typeof payload.streak === 'number' && Number.isFinite(payload.streak)
              ? Math.max(0, Math.round(payload.streak))
              : 0;
          const longestStreak =
            typeof payload.longestStreak === 'number' && Number.isFinite(payload.longestStreak)
              ? Math.max(streak, Math.round(payload.longestStreak))
              : streak;

          const imported: ProgressData = {
            ...base,
            xp,
            level: getRankForXP(xp).level,
            streak,
            longestStreak,
            lastActiveDate:
              typeof payload.lastActiveDate === 'string' ? payload.lastActiveDate : null,
            dailyGoalMin,
            completedLessons,
            lessonCompletedAt: isPlainObject(payload.lessonCompletedAt)
              ? (payload.lessonCompletedAt as Record<string, number>)
              : {},
            quizScores,
            quizRecords: isPlainObject(payload.quizRecords)
              ? (payload.quizRecords as Record<string, QuizRecord>)
              : {},
            practiceSessions,
            bestMotionScores: rebuildBestMotionScores(
              practiceSessions,
              isPlainObject(payload.bestMotionScores)
                ? (payload.bestMotionScores as Record<string, MotionPersonalBest>)
                : undefined,
            ),
            achievements,
            achievementUnlockedAt: isPlainObject(payload.achievementUnlockedAt)
              ? (payload.achievementUnlockedAt as Record<string, number>)
              : {},
            unlockedCards,
            cardUnlockedAt: isPlainObject(payload.cardUnlockedAt)
              ? (payload.cardUnlockedAt as Record<string, number>)
              : {},
            labStats: isPlainObject(payload.labStats)
              ? (payload.labStats as Record<string, LabStatRecord>)
              : {},
            dailyActivity: isPlainObject(payload.dailyActivity)
              ? (payload.dailyActivity as Record<string, DailyActivityRecord>)
              : {},
            activePathId: typeof payload.activePathId === 'string' ? payload.activePathId : null,
            lastVisitedLesson: isPlainObject(payload.lastVisitedLesson)
              ? (payload.lastVisitedLesson as unknown as LastVisitedLesson)
              : null,
            claimedDailyChallenges: isPlainObject(payload.claimedDailyChallenges)
              ? (payload.claimedDailyChallenges as Record<string, number>)
              : {},
            claimedWeeklyChallenges: isPlainObject(payload.claimedWeeklyChallenges)
              ? (payload.claimedWeeklyChallenges as Record<string, number>)
              : {},
            ghostWins:
              typeof payload.ghostWins === 'number' && Number.isFinite(payload.ghostWins)
                ? Math.max(0, Math.round(payload.ghostWins))
                : 0,
            xpLog: Array.isArray(payload.xpLog)
              ? (payload.xpLog as XpLogEntry[]).slice(0, 60)
              : [],
            notifications: [],
          };

          set(imported);
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? `JSON 解析失败：${err.message}` : 'JSON 解析失败。',
          };
        }
      },

      resetProgress: () => {
        set(createInitialProgressData());
      },

      getDailyChallenge: (now) => getDailyChallengeStatus(get(), now),
      getWeeklyChallenge: (now) => getWeeklyChallengeStatus(get(), now),
      getPracticeById: (sessionId) => get().practiceSessions.find((s) => s.id === sessionId),
    }),
    {
      name: PROGRESS_STORAGE_KEY,
      version: PROGRESS_SCHEMA_VERSION,
      storage: createJSONStorage(() => getSafeStorage()),
      partialize: (state) => extractProgressData(state),
    },
  ),
);
