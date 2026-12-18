import { courses, getLesson, learningPaths } from '@/content';
import { getMotion } from '@/content/motions';
import {
  DANCE_CARDS,
  toLocalDateKey,
  type ProgressData,
} from '@/core/progress';
import type { Course, DanceSystem, LearningPath, Lesson, PracticeMode, Unit } from '@/core/types';

export const SYSTEM_LABELS: Record<DanceSystem, string> = {
  foundation: '科学基础',
  grading: '考级进阶',
  'classical-jixun': '古典基训',
  'classical-shenyun': '古典身韵',
  hantang: '汉唐古典',
  dunhuang: '敦煌舞',
  folk: '民族民间',
};

export const MODE_LABELS: Record<PracticeMode, string> = {
  follow: '跟练',
  hold: '定点',
  rhythm: '节奏闯关',
  diagnose: '镜面诊断',
};

const FALLBACK_MOTION_NAMES: Record<string, string> = {
  'pos-zhengbu': '正步',
  'pos-xiaobazi': '小八字步',
  'pos-dabazi': '大八字步',
  'pos-dingzi': '丁字步',
  'pos-tabu': '踏步',
  'pos-gongjian': '弓箭步',
  'pos-xubu': '虚步',
  'pos-dayebu': '大掖步',
  'arm-shanbang': '山膀',
  'arm-anzhang': '按掌',
  'arm-tijin': '提襟',
  'arm-tuozhang': '托掌',
  'arm-shunfengqi': '顺风旗',
  'arm-tuoanzhang': '托按掌',
  'sy-tichen': '提沉',
  'sy-chongkao': '冲靠',
  'sy-hantian': '含腆',
  'sy-yi': '移',
  'sy-yunshou': '云手',
  'sy-huangshou': '晃手',
  'sy-panwan': '盘腕',
  'sy-xiaowuhua': '小五花',
  'sy-fenghuolun': '风火轮',
  'sy-yaobi': '摇臂',
  'jx-goubeng': '勾绷脚',
  'jx-yatui': '压腿',
  'jx-dun': '蹲',
  'jx-cadi': '擦地',
  'jx-xiaotitui': '小踢腿',
  'jx-datitui': '大踢腿',
  'jx-kongzhi': '控制',
  'jx-pingzhuan': '平转',
  'jx-tanhai': '探海',
  'jx-dianbu-fanshen': '点步翻身',
  'fk-db-qiantibu': '东北秧歌 · 前踢步',
  'fk-db-raohua': '东北秧歌 · 绕花',
  'fk-jz-niu': '胶州秧歌 · 扭',
  'fk-hd-wai': '云南花灯 · 崴',
  'fk-zang-xianzi': '藏族 · 弦子',
  'fk-zang-guozhuang': '藏族 · 锅庄',
  'fk-meng-yingjian': '蒙古族 · 硬肩',
  'fk-meng-roubi': '蒙古族 · 柔臂',
  'fk-wei-yijing': '维吾尔族 · 移颈',
  'fk-wei-dianbu': '维吾尔族 · 垫步',
  'fk-chx-huxi': '朝鲜族 · 呼吸律动',
  'fk-chx-gugeli': '朝鲜族 · 古格里',
  'fk-dai-sandaowan': '傣族 · 三道弯',
  'fk-dai-kongque': '傣族 · 孔雀手',
  'wu-neck': '颈部热身',
  'wu-shoulder': '肩部热身',
  'wu-hip': '髋部热身',
  'wu-ankle': '踝关节热身',
};

const CARD_TITLE_BY_MOTION = new Map(DANCE_CARDS.map((c) => [c.motionId, c.title]));

export function getMotionDisplayName(motionId: string): string {
  const m = getMotion(motionId);
  if (m?.name) return m.name;
  return FALLBACK_MOTION_NAMES[motionId] ?? CARD_TITLE_BY_MOTION.get(motionId) ?? motionId;
}

export function getMotionSubtitle(motionId: string): string {
  const m = getMotion(motionId);
  if (m?.description) return m.description;
  const card = DANCE_CARDS.find((c) => c.motionId === motionId);
  if (card) return card.poem;
  return '配合 3D 示范与本地摄像头姿态分析，循序打磨形神要领。';
}

export interface TimeGreeting {
  salutation: string;
  poeticHint: string;
}

export function getTimeGreeting(now: Date = new Date()): TimeGreeting {
  const h = now.getHours();
  if (h < 6) {
    return { salutation: '夜深静雅', poeticHint: '深夜宜静赏舞论与呼吸调息，勿做剧烈拉伸。' };
  }
  if (h < 11) {
    return { salutation: '晨光习舞', poeticHint: '晨起关节尚紧，宜先以温和热身与提沉唤醒气息。' };
  }
  if (h < 14) {
    return { salutation: '午间清修', poeticHint: '午后舒展肩颈、练习手位与节拍，片刻即可神清气爽。' };
  }
  if (h < 19) {
    return { salutation: '暮色合韵', poeticHint: '傍晚体表温润，最宜基训控腿、身韵短句与 AI 陪练。' };
  }
  return { salutation: '晚风雅练', poeticHint: '夜练重在呼吸与松沉，收功后别忘轻柔拉伸放松。' };
}

export interface LessonTarget {
  course: Course;
  unit: Unit;
  lesson: Lesson;
  source: 'recent' | 'path' | 'catalog';
  pathNote?: string;
}

export function resolveActivePath(activePathId: string | null): LearningPath | null {
  if (learningPaths.length === 0) return null;
  if (activePathId) {
    const found = learningPaths.find((p) => p.id === activePathId);
    if (found) return found;
  }
  return learningPaths[0];
}

export function getPathProgressStats(
  path: LearningPath,
  completedLessons: string[],
): { completed: number; total: number; percent: number } {
  const set = new Set(completedLessons);
  const validSteps = path.steps.filter((s) => Boolean(getLesson(s.lessonId)));
  const total = validSteps.length || path.steps.length;
  const completed = (validSteps.length > 0 ? validSteps : path.steps).filter((s) =>
    set.has(s.lessonId),
  ).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, percent };
}

export function getContinueLearningTarget(state: ProgressData): LessonTarget | null {
  const completedSet = new Set(state.completedLessons);

  // 1. Last visited incomplete lesson
  if (state.lastVisitedLesson && !completedSet.has(state.lastVisitedLesson.lessonId)) {
    const resolved = getLesson(state.lastVisitedLesson.lessonId);
    if (resolved) {
      return { ...resolved, source: 'recent' };
    }
  }

  // 2. Next incomplete lesson along active learning path
  const activePath = resolveActivePath(state.activePathId);
  if (activePath) {
    for (const step of activePath.steps) {
      if (!completedSet.has(step.lessonId)) {
        const resolved = getLesson(step.lessonId);
        if (resolved) {
          return { ...resolved, source: 'path', pathNote: step.note };
        }
      }
    }
  }

  // 3. First incomplete lesson across catalog
  for (const course of courses) {
    for (const unit of course.units) {
      for (const lesson of unit.lessons) {
        if (!completedSet.has(lesson.id)) {
          return { course, unit, lesson, source: 'catalog' };
        }
      }
    }
  }

  // 4. All complete -> return first lesson for review if catalog non-empty
  const firstCourse = courses[0];
  const firstUnit = firstCourse?.units[0];
  const firstLesson = firstUnit?.lessons[0];
  if (firstCourse && firstUnit && firstLesson) {
    return { course: firstCourse, unit: firstUnit, lesson: firstLesson, source: 'catalog' };
  }

  return null;
}

export interface DailyPlanItem {
  id: string;
  stepNo: string;
  kind: 'warmup' | 'lesson' | 'practice' | 'lab';
  title: string;
  subtitle: string;
  durationLabel: string;
  to: string;
  done: boolean;
  ctaLabel: string;
}

const WARMUP_ROTATION = ['wu-shoulder', 'wu-hip', 'wu-neck', 'wu-ankle'] as const;
const LAB_ROTATION = [
  { id: 'breath-tichen', title: '呼吸与提沉节律', subtitle: '配合气息起落建立古典舞核心律动' },
  { id: 'rhythm-tap', title: '节奏感训练工坊', subtitle: '辨识 2/4、3/4、12/8 民族与古典节拍' },
  { id: 'hand-shape', title: '手型实验室', subtitle: '细辨兰花掌、虎口掌与孔雀手发力要点' },
  { id: 'circle-trace', title: '圆的轨迹描画', subtitle: '感受身韵平圆、立圆与 8 字圆运力路线' },
  { id: 'direction-points', title: '八个方位点定位', subtitle: '熟记舞台 1 点至 8 点顺时针方位基准' },
] as const;

export function generateDailyPlan(
  state: ProgressData,
  continueTarget: LessonTarget | null,
  now: Date = new Date(),
): DailyPlanItem[] {
  const todayKey = toLocalDateKey(now);
  const todayAct = state.dailyActivity[todayKey];
  const daySeed = now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate();

  const warmupMotionId = WARMUP_ROTATION[daySeed % WARMUP_ROTATION.length];
  const warmupDone =
    state.practiceSessions.some(
      (s) => toLocalDateKey(s.startedAt) === todayKey && s.motionId.startsWith('wu-'),
    ) || (todayAct?.minutes ?? 0) >= 5;

  const items: DailyPlanItem[] = [
    {
      id: 'plan-warmup',
      stepNo: '壹',
      kind: 'warmup',
      title: `科学热身 · ${getMotionDisplayName(warmupMotionId)}`,
      subtitle: '先松肩活髋再入动作，保护成人膝踝与腰椎',
      durationLabel: '3 分钟',
      to: `/coach/session/${warmupMotionId}?mode=follow`,
      done: warmupDone,
      ctaLabel: warmupDone ? '再热身' : '跟练热身',
    },
  ];

  // Step 2: Primary Lesson from active path / catalog
  const completedToday = (todayAct?.lessonsCompleted ?? 0) > 0;
  if (continueTarget) {
    items.push({
      id: 'plan-lesson',
      stepNo: '贰',
      kind: 'lesson',
      title: continueTarget.lesson.title,
      subtitle:
        continueTarget.pathNote ??
        `${continueTarget.course.title} · ${continueTarget.unit.title}`,
      durationLabel: `${continueTarget.lesson.durationMin} 分钟`,
      to: `/learn/${continueTarget.course.id}/${continueTarget.lesson.id}`,
      done: state.completedLessons.includes(continueTarget.lesson.id) || completedToday,
      ctaLabel: '进入课时',
    });
  } else {
    items.push({
      id: 'plan-lesson-browse',
      stepNo: '贰',
      kind: 'lesson',
      title: '探索系统课程目录',
      subtitle: '按北舞基训、身韵与民族民间舞体系挑选今日主修课',
      durationLabel: '10 分钟',
      to: '/learn',
      done: completedToday,
      ctaLabel: '浏览课程',
    });
  }

  // Step 3: Practice motion from today's lesson OR Lab widget
  const practiceMotionId =
    continueTarget?.lesson.practice?.motionId ?? continueTarget?.lesson.motionIds?.[0];
  const practicedToday = (todayAct?.practiceCount ?? 0) > 0;

  if (practiceMotionId) {
    const mode = continueTarget?.lesson.practice?.mode ?? 'follow';
    items.push({
      id: 'plan-practice',
      stepNo: '叁',
      kind: 'practice',
      title: `AI 陪练 · ${getMotionDisplayName(practiceMotionId)}`,
      subtitle: `结合今日课时巩固动作线条（${MODE_LABELS[mode]}模式）`,
      durationLabel: '5 分钟',
      to: `/coach/session/${practiceMotionId}?mode=${mode}`,
      done: practicedToday,
      ctaLabel: practicedToday ? '再练一遍' : '开始陪练',
    });
  } else {
    const labPick = LAB_ROTATION[daySeed % LAB_ROTATION.length];
    const labDoneToday = (todayAct?.labsCompleted ?? 0) > 0;
    items.push({
      id: 'plan-lab',
      stepNo: '叁',
      kind: 'lab',
      title: `互动工坊 · ${labPick.title}`,
      subtitle: labPick.subtitle,
      durationLabel: '4 分钟',
      to: `/lab/${labPick.id}`,
      done: labDoneToday,
      ctaLabel: '进入实验',
    });
  }

  return items;
}

const STARTER_COACH_MOTIONS = [
  'sy-tichen',
  'arm-shanbang',
  'pos-zhengbu',
  'sy-yunshou',
  'fk-zang-xianzi',
  'fk-dai-sandaowan',
] as const;

export interface RecommendedCoachPick {
  motionId: string;
  name: string;
  reason: string;
  mode: PracticeMode;
  bestScore?: number;
  bestGrade?: string;
}

export function getRecommendedCoachMotion(
  state: ProgressData,
  continueTarget: LessonTarget | null,
): RecommendedCoachPick {
  // 1. Tied to today's continue lesson
  const lessonMotion =
    continueTarget?.lesson.practice?.motionId ?? continueTarget?.lesson.motionIds?.[0];
  if (lessonMotion) {
    const pb = state.bestMotionScores[lessonMotion];
    return {
      motionId: lessonMotion,
      name: getMotionDisplayName(lessonMotion),
      reason: `衔接当前主修课「${continueTarget?.lesson.title}」的同步动作精修`,
      mode: continueTarget?.lesson.practice?.mode ?? 'follow',
      bestScore: pb?.bestScore,
      bestGrade: pb?.bestGrade,
    };
  }

  // 2. Lowest-scoring practiced motion (<85) for targeted improvement
  const practicedEntries = Object.values(state.bestMotionScores).sort(
    (a, b) => a.bestScore - b.bestScore,
  );
  const needsPolish = practicedEntries.find((p) => p.bestScore < 85);
  if (needsPolish) {
    return {
      motionId: needsPolish.motionId,
      name: getMotionDisplayName(needsPolish.motionId),
      reason: `历史最佳 ${needsPolish.bestScore} 分，再进一步冲击 A/S 级评价`,
      mode: 'follow',
      bestScore: needsPolish.bestScore,
      bestGrade: needsPolish.bestGrade,
    };
  }

  // 3. Next unpracticed starter motion
  const unpracticed = STARTER_COACH_MOTIONS.find((id) => !state.bestMotionScores[id]);
  const pickId = unpracticed ?? STARTER_COACH_MOTIONS[0];
  const pb = state.bestMotionScores[pickId];
  return {
    motionId: pickId,
    name: getMotionDisplayName(pickId),
    reason: '中国舞核心入门必练动作，支持摄像头与无摄像头模拟演示双模式',
    mode: 'follow',
    bestScore: pb?.bestScore,
    bestGrade: pb?.bestGrade,
  };
}
