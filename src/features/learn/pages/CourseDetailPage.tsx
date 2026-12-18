import { useMemo, useState, type ReactElement } from 'react';
import { Link, useParams } from 'react-router';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Play,
  Sparkles,
} from 'lucide-react';
import { getCourse, getLesson } from '@/content';
import {
  Badge,
  Card,
  CourseCover,
  EmptyState,
  ProgressRing,
  cn,
} from '@/components/ui';
import { DANCE_SYSTEM_META, LEVEL_META } from '../constants';
import { useLearnProgress } from '../hooks/useLearnProgress';
import { getCourseStats } from '../utils/motionRefs';

function DifficultyDots({ level }: { level: 1 | 2 | 3 | 4 | 5 }): ReactElement {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`难度 ${level} / 5`}
      title={`难度 ${level} / 5`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            n <= level ? 'bg-vermilion' : 'bg-ink/15',
          )}
        />
      ))}
    </span>
  );
}

export function CourseDetailPage(): ReactElement {
  const { courseId = '' } = useParams<{ courseId: string }>();
  const course = getCourse(courseId);
  const { completedLessons, getQuizScore } = useLearnProgress();
  const completedSet = useMemo(() => new Set(completedLessons), [completedLessons]);

  const [collapsedUnits, setCollapsedUnits] = useState<Record<string, boolean>>({});

  if (!course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          seal="寻"
          title="未找到该课程"
          description={`课程编号「${courseId}」不存在或已调整，请返回课程学堂重新选择。`}
          action={
            <Link
              to="/learn"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-vermilion px-5 text-sm font-medium text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>返回课程目录</span>
            </Link>
          }
        />
      </div>
    );
  }

  const systemMeta = DANCE_SYSTEM_META[course.system];
  const levelMeta = LEVEL_META[course.level];
  const stats = getCourseStats(course, completedSet);
  const nextLesson = stats.nextUnfinished?.lesson;

  const toggleUnit = (unitId: string) => {
    setCollapsedUnits((prev) => ({ ...prev, [unitId]: !prev[unitId] }));
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8 space-y-6">
      {/* Breadcrumb Back */}
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/learn"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-paper-subtle hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回课程目录</span>
        </Link>
        <Badge variant="outline">{systemMeta.label}</Badge>
      </div>

      {/* Course Hero Card */}
      <Card variant="elevated" padding="none" className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="p-4 pb-0 lg:col-span-5 lg:flex lg:items-center lg:p-5">
            <CourseCover
              title={course.title}
              subtitle={course.subtitle}
              system={course.system}
              coverStyle={course.coverStyle}
              ethnicity={course.ethnicity}
              level={course.level}
              aspect="card"
              className="w-full"
            />
          </div>

          <div className="flex flex-col justify-between p-5 lg:col-span-7 lg:py-6 lg:pr-6 lg:pl-1">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={systemMeta.badgeVariant} size="md">
                  {systemMeta.shortLabel}
                </Badge>
                {course.ethnicity && (
                  <Badge variant="seal" size="md">
                    {course.ethnicity}
                  </Badge>
                )}
                <Badge variant={levelMeta.badgeVariant} size="md">
                  {levelMeta.label}
                </Badge>
              </div>

              <h1 className="mt-3 font-serif text-2xl font-semibold tracking-wide text-ink sm:text-3xl">
                {course.title}
              </h1>
              {course.subtitle && (
                <p className="mt-1 font-serif text-sm text-ink-muted">{course.subtitle}</p>
              )}
              <p className="mt-3 text-sm leading-relaxed text-ink/85">{course.description}</p>
            </div>

            <div className="mt-5 flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <ProgressRing
                  value={stats.percent}
                  size={68}
                  strokeWidth={6}
                  tone={stats.percent === 100 ? 'jade' : 'vermilion'}
                  sublabel="已完成"
                />
                <div className="space-y-1 text-xs text-ink-muted">
                  <div className="flex items-center gap-1.5 font-medium text-ink">
                    <BookOpen className="h-3.5 w-3.5 text-vermilion" />
                    <span>
                      已完成 {stats.completedCount} / {stats.totalLessons} 课时（{course.units.length} 单元）
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-indigo" />
                    <span>预计总学习时长约 {stats.totalMinutes} 分钟</span>
                  </div>
                </div>
              </div>

              {nextLesson && (
                <Link
                  to={`/learn/${encodeURIComponent(course.id)}/${encodeURIComponent(nextLesson.id)}`}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-vermilion px-5 text-sm font-medium text-white shadow-xs transition-all hover:brightness-110"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span className="truncate max-w-[220px]">
                    {stats.completedCount === 0
                      ? '开始第 1 课'
                      : stats.completedCount === stats.totalLessons
                        ? '回顾第 1 课'
                        : `继续：${nextLesson.title}`}
                  </span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Unit Accordions & Lesson Lists */}
      <section aria-label="课程大纲" className="space-y-4">
        {course.units.map((unit, unitIndex) => {
          const isCollapsed = Boolean(collapsedUnits[unit.id]);
          const unitCompletedCount = unit.lessons.filter((l) => completedSet.has(l.id)).length;
          const unitDone = unit.lessons.length > 0 && unitCompletedCount === unit.lessons.length;

          return (
            <Card key={unit.id} variant="elevated" padding="none" className="overflow-hidden">
              <button
                type="button"
                onClick={() => toggleUnit(unit.id)}
                aria-expanded={!isCollapsed}
                className="flex min-h-16 w-full items-center justify-between gap-3 bg-paper-subtle/45 px-5 py-4 text-left transition-colors hover:bg-paper-subtle/75 cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={unitDone ? 'jade' : 'indigo'}>
                      第 {unitIndex + 1} 单元
                    </Badge>
                    <h2 className="font-serif text-lg font-semibold text-ink">
                      {unit.title}
                    </h2>
                  </div>
                  {unit.summary && (
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-sm">
                      {unit.summary}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="text-xs font-medium text-ink-muted">
                    {unitCompletedCount}/{unit.lessons.length}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-paper-elevated text-ink-muted">
                    {isCollapsed ? (
                      <ChevronDown className="h-4.5 w-4.5" />
                    ) : (
                      <ChevronUp className="h-4.5 w-4.5" />
                    )}
                  </span>
                </div>
              </button>

              {!isCollapsed && (
                <div className="divide-y divide-border">
                  {unit.lessons.map((lesson, lessonIdx) => {
                    const isDone = completedSet.has(lesson.id);
                    const isNextRecommended = nextLesson?.id === lesson.id && !isDone;
                    const bestQuiz = getQuizScore(lesson.id);
                    const unmetPrereqs = (lesson.prerequisites ?? []).filter(
                      (preId) => !completedSet.has(preId),
                    );
                    const unmetPrereqNames = unmetPrereqs
                      .map((id) => getLesson(id)?.lesson.title ?? id)
                      .slice(0, 2);

                    return (
                      <Link
                        key={lesson.id}
                        to={`/learn/${encodeURIComponent(course.id)}/${encodeURIComponent(lesson.id)}`}
                        className={cn(
                          'group flex min-h-16 items-start gap-3.5 px-5 py-4 transition-colors hover:bg-paper-subtle/45 sm:items-center',
                          isNextRecommended && 'bg-vermilion-soft/25',
                        )}
                      >
                        {/* Status Circle / Check */}
                        <div className="mt-0.5 shrink-0 sm:mt-0">
                          {isDone ? (
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-jade-soft text-jade">
                              <CheckCircle2 className="h-5 w-5" />
                            </span>
                          ) : isNextRecommended ? (
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-vermilion text-white shadow-xs">
                              <Play className="h-3.5 w-3.5 fill-current" />
                            </span>
                          ) : (
                            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-paper text-xs font-medium text-ink-muted">
                              {lessonIdx + 1}
                            </span>
                          )}
                        </div>

                        {/* Lesson Info */}
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-serif text-[15px] font-semibold text-ink transition-colors group-hover:text-vermilion sm:text-base">
                              {lesson.title}
                            </h3>
                            {isNextRecommended && (
                              <Badge variant="vermilion">推荐下一节</Badge>
                            )}
                            {lesson.practice && (
                              <Badge variant="gold">
                                <Sparkles className="h-3 w-3" />
                                <span>含 AI 陪练</span>
                              </Badge>
                            )}
                            {bestQuiz !== undefined && (
                              <Badge variant="jade">
                                <Award className="h-3 w-3" />
                                <span>自测 {bestQuiz} 分</span>
                              </Badge>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-ink-faint">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" />
                              <span>{lesson.durationMin} 分钟</span>
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <span>难度</span>
                              <DifficultyDots level={lesson.difficulty} />
                            </span>
                            {lesson.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="rounded-md bg-paper-subtle px-1.5 py-0.5 text-[11px] text-ink-muted"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>

                          {unmetPrereqs.length > 0 && (
                            <div className="inline-flex items-center gap-1.5 text-[11px] text-gold">
                              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                建议先修：{unmetPrereqNames.join('、')}
                                {unmetPrereqs.length > 2 ? ` 等 ${unmetPrereqs.length} 课` : ''}
                              </span>
                            </div>
                          )}
                        </div>

                        <ArrowRight className="mt-1 h-4.5 w-4.5 shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-vermilion sm:mt-0" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </Card>
          );
        })}
      </section>
    </div>
  );
}
