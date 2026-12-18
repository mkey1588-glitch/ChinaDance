import type { PracticeResult } from '@/core/types';
import type { DailyActivityRecord } from './achievements';
import { getIsoWeekDateKeys, hashString, toIsoWeekKey, toLocalDateKey } from './date';

export interface ChallengeEvalState {
  dailyGoalMin: number;
  dailyActivity: Record<string, DailyActivityRecord>;
  practiceSessions: PracticeResult[];
  quizRecords: Record<string, { best: number; lastScore: number; attempts: number; lastAt: number }>;
  claimedDailyChallenges: Record<string, number>;
  claimedWeeklyChallenges: Record<string, number>;
}

export interface ChallengeStatus {
  id: string;
  period: 'daily' | 'weekly';
  periodKey: string;
  title: string;
  description: string;
  xpReward: number;
  current: number;
  target: number;
  unit: string;
  completed: boolean;
  claimed: boolean;
  ctaLabel: string;
  ctaTo: string;
}

interface DailyTemplate {
  id: string;
  title: string;
  description: (dailyGoalMin: number) => string;
  xpReward: number;
  target: (dailyGoalMin: number) => number;
  unit: string;
  ctaLabel: string;
  ctaTo: string;
  measure: (state: ChallengeEvalState, todayKey: string) => number;
}

const DAILY_TEMPLATES: readonly DailyTemplate[] = [
  {
    id: 'daily-lesson-1',
    title: '修习一课',
    description: () => '今日完成任意 1 节课程学习，温润形体基本功',
    xpReward: 40,
    target: () => 1,
    unit: '课',
    ctaLabel: '去学习',
    ctaTo: '/learn',
    measure: (s, today) => s.dailyActivity[today]?.lessonsCompleted ?? 0,
  },
  {
    id: 'daily-coach-75',
    title: '镜前精进',
    description: () => '今日完成 1 次 AI 陪练，且综合评分达到 75 分以上',
    xpReward: 50,
    target: () => 1,
    unit: '次',
    ctaLabel: '去陪练',
    ctaTo: '/coach',
    measure: (s, today) =>
      s.practiceSessions.filter(
        (p) => toLocalDateKey(p.startedAt) === today && p.score >= 75,
      ).length,
  },
  {
    id: 'daily-goal-min',
    title: '日课达标',
    description: (goal) => `今日累计习舞或学习时长达到 ${goal} 分钟`,
    xpReward: 45,
    target: (goal) => Math.max(5, goal),
    unit: '分钟',
    ctaLabel: '开始习舞',
    ctaTo: '/learn',
    measure: (s, today) => s.dailyActivity[today]?.minutes ?? 0,
  },
  {
    id: 'daily-quiz-80',
    title: '温故自测',
    description: () => '今日在任意随堂测验中取得 80 分以上成绩',
    xpReward: 40,
    target: () => 1,
    unit: '次',
    ctaLabel: '去测验',
    ctaTo: '/learn',
    measure: (s, today) =>
      Object.values(s.quizRecords).filter(
        (q) => toLocalDateKey(q.lastAt) === today && q.lastScore >= 80,
      ).length,
  },
  {
    id: 'daily-shenyun-or-pos',
    title: '形神打磨',
    description: () => '今日完成 1 次身韵或基础手脚位动作的 AI 陪练',
    xpReward: 50,
    target: () => 1,
    unit: '次',
    ctaLabel: '练身韵',
    ctaTo: '/coach/session/sy-tichen?mode=follow',
    measure: (s, today) =>
      s.practiceSessions.filter(
        (p) =>
          toLocalDateKey(p.startedAt) === today &&
          (p.motionId.startsWith('sy-') ||
            p.motionId.startsWith('pos-') ||
            p.motionId.startsWith('arm-')),
      ).length,
  },
  {
    id: 'daily-lab-1',
    title: '工坊研习',
    description: () => '今日在互动实验室完成 1 项节奏、方位或轨迹练习',
    xpReward: 40,
    target: () => 1,
    unit: '项',
    ctaLabel: '进实验室',
    ctaTo: '/lab',
    measure: (s, today) => s.dailyActivity[today]?.labsCompleted ?? 0,
  },
  {
    id: 'daily-coach-2',
    title: '双倍功课',
    description: () => '今日累计完成 2 次 AI 陪练（任意模式均可）',
    xpReward: 60,
    target: () => 2,
    unit: '次',
    ctaLabel: '去陪练',
    ctaTo: '/coach',
    measure: (s, today) => s.dailyActivity[today]?.practiceCount ?? 0,
  },
];

interface WeeklyTemplate {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  target: number;
  unit: string;
  ctaLabel: string;
  ctaTo: string;
  measure: (state: ChallengeEvalState, weekDays: Set<string>) => number;
}

const WEEKLY_TEMPLATES: readonly WeeklyTemplate[] = [
  {
    id: 'weekly-active-4',
    title: '四日清修',
    description: '本周累计有 4 天完成学习或练舞打卡',
    xpReward: 150,
    target: 4,
    unit: '天',
    ctaLabel: '继续打卡',
    ctaTo: '/learn',
    measure: (s, weekDays) => {
      let days = 0;
      for (const day of weekDays) {
        const act = s.dailyActivity[day];
        if (act && (act.minutes > 0 || act.lessonsCompleted > 0 || act.practiceCount > 0 || act.labsCompleted > 0)) {
          days += 1;
        }
      }
      return days;
    },
  },
  {
    id: 'weekly-mix-6',
    title: '学练并举',
    description: '本周累计完成 6 次课程学习或 AI 陪练',
    xpReward: 180,
    target: 6,
    unit: '次',
    ctaLabel: '前往学习',
    ctaTo: '/learn',
    measure: (s, weekDays) => {
      let total = 0;
      for (const day of weekDays) {
        const act = s.dailyActivity[day];
        if (act) total += act.lessonsCompleted + act.practiceCount;
      }
      return total;
    },
  },
  {
    id: 'weekly-grade-a-2',
    title: '精益求精',
    description: '本周在 AI 陪练中斩获 2 次 A 级或 S 级评价',
    xpReward: 160,
    target: 2,
    unit: '次',
    ctaLabel: '挑战陪练',
    ctaTo: '/coach',
    measure: (s, weekDays) =>
      s.practiceSessions.filter(
        (p) =>
          weekDays.has(toLocalDateKey(p.startedAt)) && (p.grade === 'S' || p.grade === 'A'),
      ).length,
  },
  {
    id: 'weekly-minutes-60',
    title: '积跬致远',
    description: '本周累计学习与练习时长满 60 分钟',
    xpReward: 180,
    target: 60,
    unit: '分钟',
    ctaLabel: '开始习舞',
    ctaTo: '/coach',
    measure: (s, weekDays) => {
      let mins = 0;
      for (const day of weekDays) {
        mins += s.dailyActivity[day]?.minutes ?? 0;
      }
      return mins;
    },
  },
];

export function getDailyChallengeStatus(
  state: ChallengeEvalState,
  now: Date | number = Date.now(),
): ChallengeStatus {
  const periodKey = toLocalDateKey(now);
  const tpl = DAILY_TEMPLATES[hashString(`daily:${periodKey}`) % DAILY_TEMPLATES.length];
  const target = tpl.target(state.dailyGoalMin);
  const current = Math.min(target, tpl.measure(state, periodKey));
  const claimed = Boolean(state.claimedDailyChallenges[periodKey]);

  return {
    id: tpl.id,
    period: 'daily',
    periodKey,
    title: tpl.title,
    description: tpl.description(state.dailyGoalMin),
    xpReward: tpl.xpReward,
    current,
    target,
    unit: tpl.unit,
    completed: current >= target,
    claimed,
    ctaLabel: tpl.ctaLabel,
    ctaTo: tpl.ctaTo,
  };
}

export function getWeeklyChallengeStatus(
  state: ChallengeEvalState,
  now: Date | number = Date.now(),
): ChallengeStatus {
  const periodKey = toIsoWeekKey(now);
  const weekDays = new Set(getIsoWeekDateKeys(now));
  const tpl = WEEKLY_TEMPLATES[hashString(`weekly:${periodKey}`) % WEEKLY_TEMPLATES.length];
  const current = Math.min(tpl.target, tpl.measure(state, weekDays));
  const claimed = Boolean(state.claimedWeeklyChallenges[periodKey]);

  return {
    id: tpl.id,
    period: 'weekly',
    periodKey,
    title: tpl.title,
    description: tpl.description,
    xpReward: tpl.xpReward,
    current,
    target: tpl.target,
    unit: tpl.unit,
    completed: current >= tpl.target,
    claimed,
    ctaLabel: tpl.ctaLabel,
    ctaTo: tpl.ctaTo,
  };
}
