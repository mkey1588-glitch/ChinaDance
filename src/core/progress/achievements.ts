import type { PracticeResult } from '@/core/types';
import { getRankForXP } from './ranks';

export type AchievementCategory = 'learn' | 'quiz' | 'lab' | 'coach' | 'streak' | 'collection';
export type AchievementRarity = 'bronze' | 'silver' | 'gold' | 'jade';

export interface DailyActivityRecord {
  date: string;
  minutes: number;
  lessonsCompleted: number;
  quizzesTaken: number;
  practiceCount: number;
  labsCompleted: number;
  xpEarned: number;
}

export interface LabStatRecord {
  bestScore: number;
  completions: number;
  lastAt: number;
}

export interface AchievementEvalSnapshot {
  xp: number;
  streak: number;
  longestStreak: number;
  dailyGoalMin: number;
  completedLessons: string[];
  quizScores: Record<string, number>;
  practiceSessions: PracticeResult[];
  labStats: Record<string, LabStatRecord>;
  dailyActivity: Record<string, DailyActivityRecord>;
  unlockedCards: string[];
  ghostWins: number;
  completedCoursesCount: number;
  classicalLessonsCount: number;
  folkCoursesTouchedCount: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  rarity: AchievementRarity;
  xpReward: number;
  seal: string;
  target: number;
  getProgress: (snap: AchievementEvalSnapshot) => number;
}

export const ACHIEVEMENT_CATEGORY_META: Record<
  AchievementCategory,
  { label: string; subtitle: string }
> = {
  learn: { label: '学海拾贝', subtitle: '课程学习与系统修习' },
  quiz: { label: '明辨笃行', subtitle: '随堂测验与乐理舞论' },
  lab: { label: '格物致知', subtitle: '互动实验室专项挑战' },
  coach: { label: 'AI 陪练', subtitle: '动作评分、连击与残影竞速' },
  streak: { label: '持之以恒', subtitle: '连续打卡与每日目标' },
  collection: { label: '雅藏风华', subtitle: '舞谱收藏与段位境界' },
};

export const ACHIEVEMENT_RARITY_META: Record<
  AchievementRarity,
  { label: string; badgeVariant: 'default' | 'indigo' | 'gold' | 'jade' }
> = {
  bronze: { label: '素铜', badgeVariant: 'default' },
  silver: { label: '霜银', badgeVariant: 'indigo' },
  gold: { label: '鎏金', badgeVariant: 'gold' },
  jade: { label: '翠玉', badgeVariant: 'jade' },
};

function countDistinctMotions(sessions: PracticeResult[]): number {
  return new Set(sessions.map((s) => s.motionId)).size;
}

function countDistinctModes(sessions: PracticeResult[]): number {
  return new Set(sessions.map((s) => s.mode)).size;
}

function maxComboAcross(sessions: PracticeResult[]): number {
  let max = 0;
  for (const s of sessions) {
    if (s.maxCombo > max) max = s.maxCombo;
  }
  return max;
}

function countGoalMetDays(
  dailyActivity: Record<string, DailyActivityRecord>,
  dailyGoalMin: number,
): number {
  const goal = Math.max(1, dailyGoalMin);
  return Object.values(dailyActivity).filter((d) => d.minutes >= goal).length;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  // A. 学海拾贝 · Learning (7)
  {
    id: 'learn-first-lesson',
    title: '初启舞卷',
    description: '完成第 1 节课程学习',
    category: 'learn',
    rarity: 'bronze',
    xpReward: 30,
    seal: '启卷',
    target: 1,
    getProgress: (s) => s.completedLessons.length,
  },
  {
    id: 'learn-5-lessons',
    title: '勤学不辍',
    description: '累计完成 5 节课程',
    category: 'learn',
    rarity: 'bronze',
    xpReward: 50,
    seal: '勤学',
    target: 5,
    getProgress: (s) => s.completedLessons.length,
  },
  {
    id: 'learn-15-lessons',
    title: '渐入佳境',
    description: '累计完成 15 节课程',
    category: 'learn',
    rarity: 'silver',
    xpReward: 80,
    seal: '佳境',
    target: 15,
    getProgress: (s) => s.completedLessons.length,
  },
  {
    id: 'learn-30-lessons',
    title: '博观约取',
    description: '累计完成 30 节课程',
    category: 'learn',
    rarity: 'gold',
    xpReward: 120,
    seal: '博观',
    target: 30,
    getProgress: (s) => s.completedLessons.length,
  },
  {
    id: 'learn-first-course',
    title: '一卷功成',
    description: '完整修完任意 1 门课程的全部课时',
    category: 'learn',
    rarity: 'silver',
    xpReward: 100,
    seal: '功成',
    target: 1,
    getProgress: (s) => s.completedCoursesCount,
  },
  {
    id: 'learn-classical-5',
    title: '古典雅韵',
    description: '完成 5 节古典舞体系课时（基训/身韵/汉唐/敦煌）',
    category: 'learn',
    rarity: 'silver',
    xpReward: 80,
    seal: '雅韵',
    target: 5,
    getProgress: (s) => s.classicalLessonsCount,
  },
  {
    id: 'learn-folk-3',
    title: '民族百花',
    description: '在 3 门不同的民族民间舞课程中完成课时学习',
    category: 'learn',
    rarity: 'gold',
    xpReward: 90,
    seal: '百花',
    target: 3,
    getProgress: (s) => s.folkCoursesTouchedCount,
  },

  // B. 明辨笃行 · Quizzes (5)
  {
    id: 'quiz-first-pass',
    title: '初试锋芒',
    description: '首次在随堂测验中及格（≥ 60 分）',
    category: 'quiz',
    rarity: 'bronze',
    xpReward: 25,
    seal: '初试',
    target: 1,
    getProgress: (s) => Object.values(s.quizScores).filter((v) => v >= 60).length,
  },
  {
    id: 'quiz-first-perfect',
    title: '满分答卷',
    description: '首次在随堂测验中获得 100 分',
    category: 'quiz',
    rarity: 'silver',
    xpReward: 45,
    seal: '满分',
    target: 1,
    getProgress: (s) => Object.values(s.quizScores).filter((v) => v >= 100).length,
  },
  {
    id: 'quiz-5-perfect',
    title: '了然于胸',
    description: '累计在 5 节课程的随堂测验中获得满分',
    category: 'quiz',
    rarity: 'gold',
    xpReward: 90,
    seal: '于胸',
    target: 5,
    getProgress: (s) => Object.values(s.quizScores).filter((v) => v >= 100).length,
  },
  {
    id: 'quiz-10-taken',
    title: '温故知新',
    description: '累计完成 10 课时的随堂测验',
    category: 'quiz',
    rarity: 'silver',
    xpReward: 60,
    seal: '知新',
    target: 10,
    getProgress: (s) => Object.keys(s.quizScores).length,
  },
  {
    id: 'quiz-scholar',
    title: '舞论通达',
    description: '完成至少 5 课测验且平均最佳分 ≥ 90 分',
    category: 'quiz',
    rarity: 'gold',
    xpReward: 100,
    seal: '通达',
    target: 5,
    getProgress: (s) => {
      const vals = Object.values(s.quizScores);
      if (vals.length === 0) return 0;
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      return avg >= 90 ? vals.length : Math.min(vals.length, 4);
    },
  },

  // C. 格物致知 · Labs (6)
  {
    id: 'lab-first-try',
    title: '初探工坊',
    description: '首次完成任意 1 项互动实验室训练',
    category: 'lab',
    rarity: 'bronze',
    xpReward: 25,
    seal: '初探',
    target: 1,
    getProgress: (s) => Object.values(s.labStats).filter((l) => l.completions > 0).length,
  },
  {
    id: 'lab-rhythm-master',
    title: '节拍在心',
    description: '在「节奏感训练」实验室中取得 ≥ 85 分',
    category: 'lab',
    rarity: 'silver',
    xpReward: 50,
    seal: '节拍',
    target: 85,
    getProgress: (s) => s.labStats['rhythm-tap']?.bestScore ?? 0,
  },
  {
    id: 'lab-circle-master',
    title: '运圆如墨',
    description: '在「圆的轨迹」实验室中取得 ≥ 85 分',
    category: 'lab',
    rarity: 'silver',
    xpReward: 50,
    seal: '运圆',
    target: 85,
    getProgress: (s) => s.labStats['circle-trace']?.bestScore ?? 0,
  },
  {
    id: 'lab-hand-master',
    title: '纤指兰花',
    description: '完成「手型实验室」互动挑战',
    category: 'lab',
    rarity: 'bronze',
    xpReward: 40,
    seal: '兰花',
    target: 1,
    getProgress: (s) => s.labStats['hand-shape']?.completions ?? 0,
  },
  {
    id: 'lab-direction-master',
    title: '八方了然',
    description: '完成「八个方位点」舞台方位挑战',
    category: 'lab',
    rarity: 'bronze',
    xpReward: 40,
    seal: '八方',
    target: 1,
    getProgress: (s) => s.labStats['direction-points']?.completions ?? 0,
  },
  {
    id: 'lab-all-8',
    title: '工坊全才',
    description: '体验并完成全部 8 项互动实验室',
    category: 'lab',
    rarity: 'gold',
    xpReward: 120,
    seal: '全才',
    target: 8,
    getProgress: (s) => Object.values(s.labStats).filter((l) => l.completions > 0).length,
  },

  // D. AI 陪练 · Coach (9)
  {
    id: 'coach-first-session',
    title: '初登练功房',
    description: '完成第 1 次 AI 陪练',
    category: 'coach',
    rarity: 'bronze',
    xpReward: 35,
    seal: '练功',
    target: 1,
    getProgress: (s) => s.practiceSessions.length,
  },
  {
    id: 'coach-first-s',
    title: '惊鸿一瞥',
    description: '首次在 AI 陪练中斩获 S 级评价',
    category: 'coach',
    rarity: 'silver',
    xpReward: 60,
    seal: '惊鸿',
    target: 1,
    getProgress: (s) => s.practiceSessions.filter((p) => p.grade === 'S').length,
  },
  {
    id: 'coach-5-s',
    title: '炉火纯青',
    description: '累计获得 5 次 AI 陪练 S 级评价',
    category: 'coach',
    rarity: 'gold',
    xpReward: 110,
    seal: '纯青',
    target: 5,
    getProgress: (s) => s.practiceSessions.filter((p) => p.grade === 'S').length,
  },
  {
    id: 'coach-all-modes',
    title: '四法兼修',
    description: '体验全部 4 种 AI 陪练模式（跟练/定点/节奏/诊断）',
    category: 'coach',
    rarity: 'silver',
    xpReward: 80,
    seal: '四法',
    target: 4,
    getProgress: (s) => countDistinctModes(s.practiceSessions),
  },
  {
    id: 'coach-combo-10',
    title: '行云流水',
    description: '单次 AI 陪练最高连击达到 10 次',
    category: 'coach',
    rarity: 'silver',
    xpReward: 50,
    seal: '行云',
    target: 10,
    getProgress: (s) => maxComboAcross(s.practiceSessions),
  },
  {
    id: 'coach-combo-25',
    title: '一气呵成',
    description: '单次 AI 陪练最高连击达到 25 次',
    category: 'coach',
    rarity: 'gold',
    xpReward: 90,
    seal: '呵成',
    target: 25,
    getProgress: (s) => maxComboAcross(s.practiceSessions),
  },
  {
    id: 'coach-10-motions',
    title: '招式博采',
    description: '使用 AI 陪练累计练习过 10 个不同动作',
    category: 'coach',
    rarity: 'silver',
    xpReward: 90,
    seal: '博采',
    target: 10,
    getProgress: (s) => countDistinctMotions(s.practiceSessions),
  },
  {
    id: 'coach-ghost-win',
    title: '超越昨我',
    description: '在「往日残影」自我竞速中打破个人历史最高分',
    category: 'coach',
    rarity: 'silver',
    xpReward: 65,
    seal: '超我',
    target: 1,
    getProgress: (s) => s.ghostWins,
  },
  {
    id: 'coach-30-sessions',
    title: '闻鸡起舞',
    description: '累计完成 30 次 AI 陪练训练',
    category: 'coach',
    rarity: 'jade',
    xpReward: 150,
    seal: '起舞',
    target: 30,
    getProgress: (s) => s.practiceSessions.length,
  },

  // E. 持之以恒 · Streaks & Goals (5)
  {
    id: 'streak-3',
    title: '三日有恒',
    description: '连续学习或练舞 3 天',
    category: 'streak',
    rarity: 'bronze',
    xpReward: 40,
    seal: '三日',
    target: 3,
    getProgress: (s) => Math.max(s.streak, s.longestStreak),
  },
  {
    id: 'streak-7',
    title: '七日生韵',
    description: '连续学习或练舞 7 天',
    category: 'streak',
    rarity: 'silver',
    xpReward: 80,
    seal: '七日',
    target: 7,
    getProgress: (s) => Math.max(s.streak, s.longestStreak),
  },
  {
    id: 'streak-14',
    title: '半月不懈',
    description: '连续学习或练舞 14 天',
    category: 'streak',
    rarity: 'gold',
    xpReward: 140,
    seal: '半月',
    target: 14,
    getProgress: (s) => Math.max(s.streak, s.longestStreak),
  },
  {
    id: 'streak-30',
    title: '月满功深',
    description: '连续学习或练舞 30 天',
    category: 'streak',
    rarity: 'jade',
    xpReward: 250,
    seal: '月满',
    target: 30,
    getProgress: (s) => Math.max(s.streak, s.longestStreak),
  },
  {
    id: 'goal-7-days',
    title: '功课圆满',
    description: '累计 7 天达成每日学习目标时长',
    category: 'streak',
    rarity: 'gold',
    xpReward: 100,
    seal: '圆满',
    target: 7,
    getProgress: (s) => countGoalMetDays(s.dailyActivity, s.dailyGoalMin),
  },

  // F. 雅藏风华 · Collection & Ranks (4)
  {
    id: 'cards-5',
    title: '初集舞谱',
    description: '收藏 5 张「舞谱卡」',
    category: 'collection',
    rarity: 'bronze',
    xpReward: 45,
    seal: '初集',
    target: 5,
    getProgress: (s) => s.unlockedCards.length,
  },
  {
    id: 'cards-15',
    title: '卷帙琳琅',
    description: '收藏 15 张「舞谱卡」',
    category: 'collection',
    rarity: 'gold',
    xpReward: 100,
    seal: '琳琅',
    target: 15,
    getProgress: (s) => s.unlockedCards.length,
  },
  {
    id: 'rank-lv4',
    title: '身韵初成',
    description: '段位晋升至「身韵兼备」(Lv.4)',
    category: 'collection',
    rarity: 'silver',
    xpReward: 80,
    seal: '身韵',
    target: 4,
    getProgress: (s) => getRankForXP(s.xp).level,
  },
  {
    id: 'rank-lv7',
    title: '一代宗师',
    description: '段位晋升至「大成宗师」(Lv.7)',
    category: 'collection',
    rarity: 'jade',
    xpReward: 300,
    seal: '宗师',
    target: 7,
    getProgress: (s) => getRankForXP(s.xp).level,
  },
] as const;

const achievementMap = new Map<string, AchievementDef>(ACHIEVEMENTS.map((a) => [a.id, a]));

export function getAchievement(id: string): AchievementDef | undefined {
  return achievementMap.get(id);
}
