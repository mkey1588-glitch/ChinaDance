export {
  useProgress,
  PROGRESS_STORAGE_KEY,
  PROGRESS_SCHEMA_VERSION,
  createInitialProgressData,
  createEmptyDailyActivity,
  getEffectiveStreak,
  buildAchievementEvalSnapshot,
  type ProgressData,
  type ProgressActions,
  type ProgressStore,
  type MotionPersonalBest,
  type QuizRecord,
  type XpLogEntry,
  type ProgressNotification,
  type LastVisitedLesson,
} from './store';

export {
  DANCE_RANKS,
  getRankForXP,
  getNextRank,
  getRankProgress,
  type DanceRank,
  type RankProgress,
} from './ranks';

export {
  ACHIEVEMENTS,
  ACHIEVEMENT_CATEGORY_META,
  ACHIEVEMENT_RARITY_META,
  getAchievement,
  type AchievementDef,
  type AchievementCategory,
  type AchievementRarity,
  type AchievementEvalSnapshot,
  type DailyActivityRecord,
  type LabStatRecord,
} from './achievements';

export {
  DANCE_CARDS,
  CARD_RARITY_META,
  getDanceCard,
  getDanceCardsForMotion,
  type DanceCard,
  type CardRarity,
} from './cards';

export {
  getDailyChallengeStatus,
  getWeeklyChallengeStatus,
  type ChallengeStatus,
  type ChallengeEvalState,
} from './challenges';

export {
  toLocalDateKey,
  parseLocalDateKey,
  diffDateKeys,
  toIsoWeekKey,
  getRecentDateKeys,
  getIsoWeekDateKeys,
  formatShortDate,
} from './date';
