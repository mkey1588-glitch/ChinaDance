import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { Link, useParams } from 'react-router';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Sparkles,
  Target,
} from 'lucide-react';
import { getCourse, getLesson } from '@/content';
import { getMotion } from '@/content/motions';
import { Badge, Button, Card, EmptyState, cn } from '@/components/ui';
import { DANCE_SYSTEM_META, PRACTICE_MODE_META } from '../constants';
import { useLearnProgress } from '../hooks/useLearnProgress';
import {
  collectLessonMotionRefs,
  getCourseLessonsFlat,
} from '../utils/motionRefs';
import { BlockRenderer } from '../components/BlockRenderer';
import {
  DesktopMotionPanel,
  type ActiveMotionSelection,
} from '../components/DesktopMotionPanel';
import { MobileMotionDrawer } from '../components/MobileMotionDrawer';

export function LessonPage(): ReactElement {
  const { courseId = '', lessonId = '' } = useParams<{
    courseId: string;
    lessonId: string;
  }>();
  const { completedLessons, isLessonCompleted, markLessonComplete, recordLessonVisit } =
    useLearnProgress();
  const completedSet = useMemo(() => new Set(completedLessons), [completedLessons]);

  const resolved = useMemo(() => {
    const byLesson = getLesson(lessonId);
    if (byLesson && (!courseId || byLesson.course.id === courseId)) {
      return byLesson;
    }
    const byCourse = getCourse(courseId);
    if (byCourse) {
      for (const unit of byCourse.units) {
        const found = unit.lessons.find((l) => l.id === lessonId);
        if (found) return { course: byCourse, unit, lesson: found };
      }
    }
    return byLesson;
  }, [courseId, lessonId]);

  const lessonMotions = useMemo(
    () => (resolved ? collectLessonMotionRefs(resolved.lesson) : []),
    [resolved],
  );

  const [activeMotion, setActiveMotion] = useState<ActiveMotionSelection | null>(() => {
    const first = lessonMotions[0];
    return first ? { motionId: first.motionId, view: first.view, requestKey: 0 } : null;
  });

  // Mobile single-context WebGL state: either top drawer is open OR one inline block is open
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [activeMobileInlineBlockId, setActiveMobileInlineBlockId] = useState<string | null>(null);
  const [justCompleted, setJustCompleted] = useState(false);

  // Reset motion selection & scroll to top when switching lessons
  useEffect(() => {
    const first = lessonMotions[0];
    setActiveMotion(first ? { motionId: first.motionId, view: first.view, requestKey: 0 } : null);
    setMobileDrawerOpen(false);
    setActiveMobileInlineBlockId(null);
    setJustCompleted(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [lessonId, lessonMotions]);

  // Record lesson visit for Home continue-learning card
  useEffect(() => {
    if (resolved) {
      recordLessonVisit(resolved.course.id, resolved.lesson.id);
    }
  }, [resolved, recordLessonVisit]);

  if (!resolved) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          seal="课"
          title="未找到该课时"
          description={`未能加载课时「${lessonId}」，可能链接已变更，请返回课程目录继续学习。`}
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

  const { course, unit, lesson } = resolved;
  const flatLessons = getCourseLessonsFlat(course);
  const currentFlatIndex = flatLessons.findIndex((item) => item.lesson.id === lesson.id);
  const prevLessonItem = currentFlatIndex > 0 ? flatLessons[currentFlatIndex - 1] : undefined;
  const nextLessonItem =
    currentFlatIndex >= 0 && currentFlatIndex < flatLessons.length - 1
      ? flatLessons[currentFlatIndex + 1]
      : undefined;

  const isCompleted = isLessonCompleted(lesson.id);
  const hasMotions = lessonMotions.length > 0 && activeMotion !== null;
  const systemMeta = DANCE_SYSTEM_META[course.system];
  const practiceMotion = lesson.practice ? getMotion(lesson.practice.motionId) : undefined;

  const handleActivateMotion = (
    motionId: string,
    view?: 'front' | 'side' | 'back' | 'top',
    t?: number,
  ) => {
    setActiveMotion((prev) => ({
      motionId,
      view,
      t,
      requestKey: (prev?.requestKey ?? 0) + 1,
    }));

    // On mobile viewports (<1024px), open the collapsible 3D drawer & scroll smoothly into view
    if (window.innerWidth < 1024) {
      setActiveMobileInlineBlockId(null);
      setMobileDrawerOpen(true);
      window.requestAnimationFrame(() => {
        document.getElementById('mobile-motion-drawer')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      });
    }
  };

  const handleToggleMobileInline = (
    blockId: string,
    motionId: string,
    view?: 'front' | 'side' | 'back' | 'top',
  ) => {
    setActiveMotion((prev) => ({
      motionId,
      view,
      requestKey: (prev?.requestKey ?? 0) + 1,
    }));
    setMobileDrawerOpen(false);
    setActiveMobileInlineBlockId((prev) => (prev === blockId ? null : blockId));
  };

  const handleToggleMobileDrawer = () => {
    setMobileDrawerOpen((prev) => {
      const next = !prev;
      if (next) setActiveMobileInlineBlockId(null);
      return next;
    });
  };

  const handleMarkComplete = () => {
    markLessonComplete(lesson.id, lesson.durationMin);
    setJustCompleted(true);
  };

  return (
    <div
      className={cn(
        'mx-auto px-4 py-5 sm:px-6 lg:py-8',
        hasMotions ? 'max-w-7xl' : 'max-w-4xl',
      )}
    >
      {/* Breadcrumb Navigation */}
      <nav aria-label="课时路径" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
        <Link
          to="/learn"
          className="inline-flex min-h-11 items-center rounded-lg px-2 hover:bg-paper-subtle hover:text-ink"
        >
          课程学堂
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-ink-faint" />
        <Link
          to={`/learn/${encodeURIComponent(course.id)}`}
          className="inline-flex min-h-11 items-center rounded-lg px-2 hover:bg-paper-subtle hover:text-ink truncate max-w-[180px] sm:max-w-[260px]"
        >
          {course.title}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-ink-faint" />
        <span className="px-1.5 font-medium text-ink truncate max-w-[180px] sm:max-w-none">
          {unit.title}
        </span>
      </nav>

      {/* Main Responsive Two-Column (Desktop with 3D) or Single-Column Layout */}
      <div
        className={cn(
          hasMotions
            ? 'grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px] lg:items-start'
            : 'mx-auto max-w-3xl',
        )}
      >
        {/* Left / Main Reading Column */}
        <article className="min-w-0 space-y-6">
          {/* Lesson Header */}
          <header className="space-y-3 border-b border-border pb-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={systemMeta.badgeVariant}>{systemMeta.shortLabel}</Badge>
              <Badge variant="outline">
                <Clock className="h-3 w-3" />
                <span>{lesson.durationMin} 分钟</span>
              </Badge>
              <Badge variant="outline">难度 {lesson.difficulty}/5</Badge>
              {isCompleted && (
                <Badge variant="jade">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>已完成</span>
                </Badge>
              )}
            </div>

            <h1 className="font-serif text-2xl font-semibold leading-snug tracking-wide text-ink sm:text-3xl">
              {lesson.title}
            </h1>

            {lesson.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {lesson.tags.map((tag) => (
                  <Badge key={tag} variant="default" size="sm">
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}

            {/* Advisory Prerequisite Links */}
            {lesson.prerequisites && lesson.prerequisites.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-ink-muted">
                <span className="font-medium">建议先修：</span>
                {lesson.prerequisites.map((preId) => {
                  const pre = getLesson(preId);
                  const preDone = completedSet.has(preId);
                  if (!pre) {
                    return (
                      <Badge key={preId} variant="outline">
                        {preId}
                      </Badge>
                    );
                  }
                  return (
                    <Link
                      key={preId}
                      to={`/learn/${encodeURIComponent(pre.course.id)}/${encodeURIComponent(pre.lesson.id)}`}
                      className={cn(
                        'inline-flex min-h-11 items-center gap-1 rounded-lg border px-3 text-xs transition-colors',
                        preDone
                          ? 'border-jade/30 bg-jade-soft/45 text-jade'
                          : 'border-border bg-paper-elevated text-ink-muted hover:border-vermilion/40 hover:text-ink',
                      )}
                    >
                      {preDone && <CheckCircle2 className="h-3 w-3" />}
                      <span>{pre.lesson.title}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </header>

          {/* Mobile Collapsible 3D Drawer (<1024px) */}
          {hasMotions && activeMotion && (
            <MobileMotionDrawer
              motions={lessonMotions}
              active={activeMotion}
              open={mobileDrawerOpen}
              onToggleOpen={handleToggleMobileDrawer}
              onSelectMotion={(id, view) =>
                setActiveMotion((prev) => ({
                  motionId: id,
                  view,
                  requestKey: (prev?.requestKey ?? 0) + 1,
                }))
              }
              practice={lesson.practice}
            />
          )}

          {/* Learning Objectives Card */}
          {lesson.objectives.length > 0 && (
            <Card variant="subtle" padding="md">
              <div className="mb-2.5 flex items-center gap-2">
                <Target className="h-4 w-4 text-vermilion" />
                <h2 className="font-serif text-sm font-semibold tracking-wide text-ink">
                  本课学习目标
                </h2>
              </div>
              <ul className="space-y-1.5">
                {lesson.objectives.map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-ink/90">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-vermilion" />
                    <span className="leading-relaxed">{obj}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {/* All Lesson Content Blocks */}
          <div className="space-y-5">
            {lesson.blocks.map((block, index) => {
              const blockId = `${lesson.id}-block-${index}`;
              return (
                <BlockRenderer
                  key={blockId}
                  block={block}
                  blockId={blockId}
                  lessonId={lesson.id}
                  activeMotionId={activeMotion?.motionId}
                  activeMobileInlineBlockId={activeMobileInlineBlockId}
                  onActivateMotion={handleActivateMotion}
                  onToggleMobileInline={handleToggleMobileInline}
                />
              );
            })}
          </div>

          {/* PracticeSpec CTA Card -> AI 陪练 */}
          {lesson.practice && (
            <Card
              variant="elevated"
              padding="md"
              className="border-vermilion/35 bg-gradient-to-br from-vermilion-soft/50 via-paper-elevated to-gold-soft/40"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="vermilion" size="md">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>AI 镜面陪练</span>
                    </Badge>
                    <Badge variant="gold" size="md">
                      {PRACTICE_MODE_META[lesson.practice.mode].label}
                    </Badge>
                    <Badge variant="outline" size="md">
                      目标 {lesson.practice.targetScore} 分
                    </Badge>
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-ink">
                    实操检验：{practiceMotion?.name ?? lesson.practice.motionId}
                  </h3>
                  <p className="text-xs leading-relaxed text-ink-muted sm:text-sm">
                    {PRACTICE_MODE_META[lesson.practice.mode].description}（纯本地摄像头分析，影像不上传）
                  </p>
                </div>

                <Link
                  to={`/coach/session/${encodeURIComponent(lesson.practice.motionId)}?mode=${lesson.practice.mode}`}
                  className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-vermilion px-6 text-sm font-medium text-white shadow-sm transition-all hover:brightness-110"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>开始AI陪练</span>
                </Link>
              </div>
            </Card>
          )}

          {/* Lesson Completion CTA */}
          <Card variant="elevated" padding="md" className="border-jade/30">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                    isCompleted
                      ? 'bg-jade text-white'
                      : 'bg-paper-subtle text-ink-muted',
                  )}
                >
                  <CheckCircle2 className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-serif text-base font-semibold text-ink">
                    {isCompleted ? '本课学习已完成' : '完成本节课时学习'}
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {justCompleted
                      ? '太棒了！学习记录与经验值已同步更新。'
                      : isCompleted
                        ? '已计入课程完成进度，可随时回顾或前往下一节。'
                        : '读完要领并完成自测后，打卡记录本次习舞进展。'}
                  </p>
                </div>
              </div>

              <Button
                variant={isCompleted ? 'outline' : 'primary'}
                size="md"
                leftIcon={<CheckCircle2 className="h-4 w-4" />}
                onClick={handleMarkComplete}
                disabled={isCompleted}
                className="min-h-12 shrink-0 px-5"
              >
                {isCompleted ? '已完成本课' : '标记本课完成'}
              </Button>
            </div>
          </Card>

          {/* Prev / Next Lesson Navigation */}
          <nav
            aria-label="上下课时导航"
            className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2"
          >
            {prevLessonItem ? (
              <Link
                to={`/learn/${encodeURIComponent(course.id)}/${encodeURIComponent(prevLessonItem.lesson.id)}`}
                className="group flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-paper-elevated p-4 transition-colors hover:border-vermilion/35"
              >
                <ArrowLeft className="h-4.5 w-4.5 shrink-0 text-ink-faint transition-transform group-hover:-translate-x-0.5 group-hover:text-vermilion" />
                <div className="min-w-0">
                  <div className="text-[11px] text-ink-faint">上一课时</div>
                  <div className="mt-0.5 truncate font-serif text-sm font-semibold text-ink group-hover:text-vermilion">
                    {prevLessonItem.lesson.title}
                  </div>
                </div>
              </Link>
            ) : (
              <Link
                to={`/learn/${encodeURIComponent(course.id)}`}
                className="group flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-paper-elevated p-4 transition-colors hover:border-vermilion/35"
              >
                <BookOpen className="h-4.5 w-4.5 shrink-0 text-ink-faint group-hover:text-vermilion" />
                <div className="min-w-0">
                  <div className="text-[11px] text-ink-faint">课程总览</div>
                  <div className="mt-0.5 truncate font-serif text-sm font-semibold text-ink group-hover:text-vermilion">
                    返回《{course.title}》目录
                  </div>
                </div>
              </Link>
            )}

            {nextLessonItem ? (
              <Link
                to={`/learn/${encodeURIComponent(course.id)}/${encodeURIComponent(nextLessonItem.lesson.id)}`}
                className="group flex min-h-16 items-center justify-end gap-3 rounded-2xl border border-border bg-paper-elevated p-4 text-right transition-colors hover:border-vermilion/35"
              >
                <div className="min-w-0">
                  <div className="text-[11px] text-ink-faint">下一课时</div>
                  <div className="mt-0.5 truncate font-serif text-sm font-semibold text-ink group-hover:text-vermilion">
                    {nextLessonItem.lesson.title}
                  </div>
                </div>
                <ArrowRight className="h-4.5 w-4.5 shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-vermilion" />
              </Link>
            ) : (
              <Link
                to={`/learn/${encodeURIComponent(course.id)}`}
                className="group flex min-h-16 items-center justify-end gap-3 rounded-2xl border border-border bg-paper-elevated p-4 text-right transition-colors hover:border-jade/45"
              >
                <div className="min-w-0">
                  <div className="text-[11px] text-ink-faint">本课程末节</div>
                  <div className="mt-0.5 truncate font-serif text-sm font-semibold text-ink group-hover:text-jade">
                    返回课程详情查看全部进度
                  </div>
                </div>
                <ArrowRight className="h-4.5 w-4.5 shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-jade" />
              </Link>
            )}
          </nav>
        </article>

        {/* Right Sticky 3D MotionPlayer Panel (Desktop >=1024px) */}
        {hasMotions && activeMotion && (
          <DesktopMotionPanel
            motions={lessonMotions}
            active={activeMotion}
            onSelectMotion={(id, view) =>
              setActiveMotion((prev) => ({
                motionId: id,
                view,
                requestKey: (prev?.requestKey ?? 0) + 1,
              }))
            }
            practice={lesson.practice}
          />
        )}
      </div>
    </div>
  );
}
