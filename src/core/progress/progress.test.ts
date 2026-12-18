import { beforeEach, describe, expect, it } from 'vitest';
import type { PracticeResult } from '@/core/types';
import {
  ACHIEVEMENTS,
  DANCE_CARDS,
  DANCE_RANKS,
  getDailyChallengeStatus,
  getRankForXP,
  getRankProgress,
  getWeeklyChallengeStatus,
  useProgress,
} from './index';

function makePractice(overrides: Partial<PracticeResult> = {}): PracticeResult {
  return {
    id: `sess-${Math.random().toString(36).slice(2, 8)}`,
    motionId: 'sy-tichen',
    mode: 'follow',
    startedAt: Date.now(),
    durationSec: 120,
    score: 82,
    stars: 2,
    grade: 'A',
    maxCombo: 8,
    jointScores: { lUpperArm: 85, rUpperArm: 80, chest: 84 },
    feedback: ['沉肩坠肘，呼吸再绵长一些'],
    ...overrides,
  };
}

describe('progress store & gamification engine', () => {
  beforeEach(() => {
    useProgress.getState().resetProgress();
  });

  it('has 7 poetic ranks, >=30 unique achievements, and 24 unique dance cards', () => {
    expect(DANCE_RANKS.length).toBe(7);
    expect(DANCE_RANKS[0].name).toBe('初入舞门');
    expect(DANCE_RANKS[6].name).toBe('大成宗师');

    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);

    expect(DANCE_CARDS.length).toBe(24);
    expect(new Set(DANCE_CARDS.map((c) => c.id)).size).toBe(DANCE_CARDS.length);
  });

  it('computes poetic rank progression accurately', () => {
    expect(getRankForXP(0).level).toBe(1);
    expect(getRankForXP(199).level).toBe(1);
    expect(getRankForXP(200).name).toBe('舒筋展骨');
    expect(getRankForXP(1400).name).toBe('身韵兼备');
    expect(getRankForXP(99999).name).toBe('大成宗师');

    const p = getRankProgress(100);
    expect(p.current.level).toBe(1);
    expect(p.next?.level).toBe(2);
    expect(p.percent).toBe(50);
    expect(p.remainingXp).toBe(100);
  });

  it('marks lessons complete idempotently, updates streak, and unlocks first-lesson achievement', () => {
    useProgress.getState().markLessonComplete('cl-jx-01', 12);
    let s = useProgress.getState();
    expect(s.completedLessons).toContain('cl-jx-01');
    expect(s.streak).toBe(1);
    expect(s.achievements).toContain('learn-first-lesson');
    // 50 (lesson) + 30 (learn-first-lesson) = 80 XP
    expect(s.xp).toBe(80);

    const xpBeforeRepeat = s.xp;
    useProgress.getState().markLessonComplete('cl-jx-01', 12);
    s = useProgress.getState();
    expect(s.completedLessons.length).toBe(1);
    expect(s.xp).toBe(xpBeforeRepeat);
  });

  it('records quizzes, tracks best score, and unlocks quiz achievements', () => {
    useProgress.getState().recordQuiz('fd-01', 80);
    let s = useProgress.getState();
    expect(s.quizScores['fd-01']).toBe(80);
    expect(s.achievements).toContain('quiz-first-pass');
    expect(s.achievements).not.toContain('quiz-first-perfect');

    useProgress.getState().recordQuiz('fd-01', 100);
    s = useProgress.getState();
    expect(s.quizScores['fd-01']).toBe(100);
    expect(s.achievements).toContain('quiz-first-perfect');

    // Lower subsequent score should keep best=100
    useProgress.getState().recordQuiz('fd-01', 70);
    expect(useProgress.getState().quizScores['fd-01']).toBe(100);
  });

  it('records AI practice, tracks ghost PB wins, unlocks cards & coach achievements', () => {
    const first = makePractice({
      id: 'p-1',
      motionId: 'sy-tichen',
      mode: 'follow',
      score: 78,
      grade: 'B',
      stars: 2,
      maxCombo: 6,
    });
    useProgress.getState().recordPractice(first);

    let s = useProgress.getState();
    expect(s.practiceSessions).toHaveLength(1);
    expect(s.bestMotionScores['sy-tichen']?.bestScore).toBe(78);
    expect(s.ghostWins).toBe(0);
    expect(s.unlockedCards).toContain('card-sy-tichen');
    expect(s.achievements).toContain('coach-first-session');

    // Second session on same motion beats personal best -> Ghost Win + S grade + 10 combo!
    const second = makePractice({
      id: 'p-2',
      motionId: 'sy-tichen',
      mode: 'rhythm',
      score: 94,
      grade: 'S',
      stars: 3,
      maxCombo: 14,
    });
    useProgress.getState().recordPractice(second);

    s = useProgress.getState();
    expect(s.ghostWins).toBe(1);
    expect(s.bestMotionScores['sy-tichen']?.bestScore).toBe(94);
    expect(s.bestMotionScores['sy-tichen']?.attempts).toBe(2);
    expect(s.achievements).toContain('coach-ghost-win');
    expect(s.achievements).toContain('coach-first-s');
    expect(s.achievements).toContain('coach-combo-10');
    expect(s.getPracticeById('p-2')?.score).toBe(94);
  });

  it('records lab sessions and unlocks lab achievements', () => {
    useProgress.getState().recordLab('rhythm-tap', 92, 4);
    const s = useProgress.getState();
    expect(s.labStats['rhythm-tap']?.bestScore).toBe(92);
    expect(s.achievements).toContain('lab-first-try');
    expect(s.achievements).toContain('lab-rhythm-master');
  });

  it('supports manual unlock for cards, achievements, and custom IDs, plus awardXP rank-up', () => {
    useProgress.getState().unlock('card-sy-yunshou');
    expect(useProgress.getState().unlockedCards).toContain('card-sy-yunshou');

    useProgress.getState().awardXP(1500, '测试升级');
    const s = useProgress.getState();
    expect(s.level).toBe(4);
    expect(s.achievements).toContain('rank-lv4');
    expect(s.notifications.some((n) => n.kind === 'rank')).toBe(true);
  });

  it('evaluates daily and weekly challenges and allows claiming once completed', () => {
    const now = new Date(2026, 11, 18, 12, 0, 0);
    const dailyBefore = getDailyChallengeStatus(useProgress.getState(), now);
    const weeklyBefore = getWeeklyChallengeStatus(useProgress.getState(), now);
    expect(dailyBefore.period).toBe('daily');
    expect(weeklyBefore.period).toBe('weekly');
    expect(dailyBefore.claimed).toBe(false);

    // Fulfill all daily template possibilities on today's date
    useProgress.getState().markLessonComplete('cl-jx-01', 25);
    useProgress.getState().recordQuiz('cl-jx-01', 95);
    useProgress.getState().recordLab('rhythm-tap', 90, 5);
    useProgress.getState().recordPractice(makePractice({ id: 'c1', motionId: 'sy-tichen', score: 88, grade: 'A' }));
    useProgress.getState().recordPractice(makePractice({ id: 'c2', motionId: 'pos-zhengbu', score: 91, grade: 'S' }));

    const todayStatus = useProgress.getState().getDailyChallenge();
    expect(todayStatus.completed).toBe(true);

    const xpBefore = useProgress.getState().xp;
    expect(useProgress.getState().claimChallenge('daily')).toBe(true);
    expect(useProgress.getState().xp).toBeGreaterThanOrEqual(xpBefore + todayStatus.xpReward);
    // Claiming a second time is rejected
    expect(useProgress.getState().claimChallenge('daily')).toBe(false);
  });

  it('exports, resets, and imports progress JSON cleanly and rejects invalid JSON', () => {
    useProgress.getState().markLessonComplete('fd-01', 15);
    useProgress.getState().setDailyGoalMin(30);
    const exported = useProgress.getState().exportProgressJson();
    const expectedXp = useProgress.getState().xp;

    useProgress.getState().resetProgress();
    expect(useProgress.getState().xp).toBe(0);
    expect(useProgress.getState().completedLessons).toHaveLength(0);

    const bad = useProgress.getState().importProgressJson('{not json');
    expect(bad.ok).toBe(false);

    const badShape = useProgress.getState().importProgressJson('{"foo": 1}');
    expect(badShape.ok).toBe(false);

    const ok = useProgress.getState().importProgressJson(exported);
    expect(ok.ok).toBe(true);
    expect(useProgress.getState().xp).toBe(expectedXp);
    expect(useProgress.getState().dailyGoalMin).toBe(30);
    expect(useProgress.getState().completedLessons).toContain('fd-01');
  });
});
