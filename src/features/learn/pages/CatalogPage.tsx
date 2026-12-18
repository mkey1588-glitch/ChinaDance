import { useMemo, useState, type FormEvent, type ReactElement } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Filter,
  RotateCcw,
  Search,
} from 'lucide-react';
import type { DanceSystem } from '@/core/types';
import { courses, getLesson, glossary, learningPaths } from '@/content';
import {
  Badge,
  Button,
  Card,
  CourseCover,
  EmptyState,
  SectionHeader,
  cn,
} from '@/components/ui';
import {
  DANCE_SYSTEM_META,
  DANCE_SYSTEM_ORDER,
  LEVEL_META,
  LEVEL_ORDER,
} from '../constants';
import { useLearnProgress } from '../hooks/useLearnProgress';
import { getCourseStats } from '../utils/motionRefs';

type SystemFilter = 'all' | DanceSystem;
type LevelFilter = 'all' | 1 | 2 | 3 | 4;

export function LearnCatalogPage(): ReactElement {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { completedLessons } = useLearnProgress();
  const completedSet = useMemo(() => new Set(completedLessons), [completedLessons]);

  const rawSystem = searchParams.get('system');
  const selectedSystem: SystemFilter =
    rawSystem && DANCE_SYSTEM_ORDER.includes(rawSystem as DanceSystem)
      ? (rawSystem as DanceSystem)
      : 'all';

  const selectedEthnicity = searchParams.get('ethnicity') ?? 'all';

  const rawLevel = Number(searchParams.get('level'));
  const selectedLevel: LevelFilter =
    rawLevel === 1 || rawLevel === 2 || rawLevel === 3 || rawLevel === 4
      ? rawLevel
      : 'all';

  const [quickQuery, setQuickQuery] = useState('');

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (!v || v === 'all') {
        next.delete(k);
      } else {
        next.set(k, v);
      }
    }
    setSearchParams(next, { replace: true });
  };

  const handleSystemChange = (sys: SystemFilter) => {
    updateParams({
      system: sys === 'all' ? null : sys,
      ethnicity: sys === 'folk' ? selectedEthnicity : null,
    });
  };

  const handleLevelChange = (lvl: LevelFilter) => {
    updateParams({ level: lvl === 'all' ? null : String(lvl) });
  };

  const handleEthnicityChange = (eth: string) => {
    updateParams({ ethnicity: eth === 'all' ? null : eth });
  };

  const resetFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    if (trimmed) {
      navigate(`/library/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/library/search');
    }
  };

  // Counts per system
  const systemCounts = useMemo(() => {
    const map: Record<string, number> = { all: courses.length };
    for (const sys of DANCE_SYSTEM_ORDER) map[sys] = 0;
    for (const c of courses) {
      map[c.system] = (map[c.system] ?? 0) + 1;
    }
    return map;
  }, []);

  // Available ethnicities for folk courses
  const folkEthnicities = useMemo(() => {
    const set = new Set<string>();
    for (const c of courses) {
      if (c.system === 'folk' && c.ethnicity) {
        set.add(c.ethnicity);
      }
    }
    return Array.from(set);
  }, []);

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      if (selectedSystem !== 'all' && course.system !== selectedSystem) return false;
      if (
        selectedSystem === 'folk' &&
        selectedEthnicity !== 'all' &&
        course.ethnicity !== selectedEthnicity
      ) {
        return false;
      }
      if (selectedLevel !== 'all' && course.level !== selectedLevel) return false;
      return true;
    });
  }, [selectedSystem, selectedEthnicity, selectedLevel]);

  const hasActiveFilter =
    selectedSystem !== 'all' || selectedEthnicity !== 'all' || selectedLevel !== 'all';

  const totalLessonsAll = useMemo(
    () =>
      courses.reduce(
        (sum, c) => sum + c.units.reduce((uSum, u) => uSum + u.lessons.length, 0),
        0,
      ),
    [],
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8 space-y-7">
      {/* Page Hero + Quick Search & Glossary Entry */}
      <section className="rounded-3xl border border-border bg-gradient-to-br from-paper-elevated via-paper-elevated to-indigo-soft/40 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Badge variant="seal" size="md">
                北舞体系
              </Badge>
              <span className="text-xs text-ink-faint">
                共 {courses.length} 门课程 · {totalLessonsAll} 课时 · {glossary.length} 条术语
              </span>
            </div>
            <h1 className="mt-2.5 font-serif text-2xl font-semibold tracking-wide text-ink sm:text-3xl">
              课程学堂
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-muted">
              参照北京舞蹈学院教学结构，面向成人科学改编的古典舞、民族民间舞与基本功系统课程。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/library/glossary"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-paper px-4 text-sm font-medium text-ink transition-colors hover:border-vermilion/35 hover:text-vermilion"
            >
              <BookMarked className="h-4 w-4 text-vermilion" />
              <span>专业术语辞典</span>
              {glossary.length > 0 && (
                <Badge variant="default" size="sm">
                  {glossary.length}
                </Badge>
              )}
            </Link>
            <Link
              to="/library/search"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-paper px-4 text-sm font-medium text-ink transition-colors hover:border-indigo/40 hover:text-indigo"
            >
              <Search className="h-4 w-4 text-indigo" />
              <span>全站检索</span>
            </Link>
          </div>
        </div>

        {/* Quick Search Bar */}
        <form onSubmit={handleQuickSearch} className="mt-5 flex gap-2">
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4.5 w-4.5 -translate-y-1/2 text-ink-faint"
            />
            <input
              type="text"
              inputMode="search"
              role="searchbox"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="搜索课程、动作或专业术语（如：提沉、兰花掌、东北秧歌、热身）…"
              aria-label="快速搜索课程、课时与术语"
              className="min-h-12 w-full rounded-xl border border-border bg-paper pr-4 pl-10 text-sm text-ink placeholder:text-ink-faint transition-colors focus:border-vermilion/60 focus:outline-none"
            />
          </div>
          <Button type="submit" variant="primary" size="md" className="min-h-12 shrink-0 px-5">
            搜索
          </Button>
        </form>
      </section>

      {/* Multi-Dimensional Filter Controls */}
      <section aria-label="课程筛选" className="space-y-3.5">
        {/* DanceSystem Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar" role="tablist" aria-label="舞种体系筛选">
          <button
            type="button"
            role="tab"
            aria-selected={selectedSystem === 'all'}
            onClick={() => handleSystemChange('all')}
            className={cn(
              'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium transition-all cursor-pointer',
              selectedSystem === 'all'
                ? 'border-vermilion bg-vermilion text-white shadow-xs'
                : 'border-border bg-paper-elevated text-ink-muted hover:border-ink/25 hover:text-ink',
            )}
          >
            <span>全部体系</span>
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[11px]',
                selectedSystem === 'all' ? 'bg-white/20 text-white' : 'bg-paper-subtle text-ink-faint',
              )}
            >
              {systemCounts.all}
            </span>
          </button>

          {DANCE_SYSTEM_ORDER.map((sys) => {
            const meta = DANCE_SYSTEM_META[sys];
            const active = selectedSystem === sys;
            const count = systemCounts[sys] ?? 0;
            return (
              <button
                key={sys}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSystemChange(sys)}
                className={cn(
                  'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium transition-all cursor-pointer',
                  active
                    ? 'border-vermilion bg-vermilion text-white shadow-xs'
                    : 'border-border bg-paper-elevated text-ink-muted hover:border-ink/25 hover:text-ink',
                )}
              >
                <span>{meta.shortLabel}</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[11px]',
                    active ? 'bg-white/20 text-white' : 'bg-paper-subtle text-ink-faint',
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Conditional Ethnicity Sub-Filter for Folk */}
        {selectedSystem === 'folk' && folkEthnicities.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-paper-elevated/80 px-3.5 py-2.5">
            <span className="text-xs font-medium text-ink-muted">民族与风格：</span>
            <button
              type="button"
              onClick={() => handleEthnicityChange('all')}
              className={cn(
                'min-h-11 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer',
                selectedEthnicity === 'all'
                  ? 'bg-indigo text-white'
                  : 'bg-paper-subtle text-ink-muted hover:text-ink',
              )}
            >
              全部民族
            </button>
            {folkEthnicities.map((eth) => {
              const active = selectedEthnicity === eth;
              return (
                <button
                  key={eth}
                  type="button"
                  onClick={() => handleEthnicityChange(eth)}
                  className={cn(
                    'min-h-11 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-indigo text-white'
                      : 'bg-paper-subtle text-ink-muted hover:text-ink',
                  )}
                >
                  {eth}
                </button>
              );
            })}
          </div>
        )}

        {/* Level Filter & Results Summary */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
              <Filter className="h-3.5 w-3.5" />
              <span>难度：</span>
            </span>
            <button
              type="button"
              onClick={() => handleLevelChange('all')}
              className={cn(
                'min-h-11 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer',
                selectedLevel === 'all'
                  ? 'border-ink bg-ink text-paper'
                  : 'border-border bg-paper-elevated text-ink-muted hover:text-ink',
              )}
            >
              全部
            </button>
            {LEVEL_ORDER.map((lvl) => {
              const active = selectedLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => handleLevelChange(lvl)}
                  className={cn(
                    'min-h-11 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer',
                    active
                      ? 'border-ink bg-ink text-paper'
                      : 'border-border bg-paper-elevated text-ink-muted hover:text-ink',
                  )}
                >
                  {LEVEL_META[lvl].label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5 text-xs text-ink-muted">
            <span>共找到 {filteredCourses.length} 门课程</span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-vermilion hover:bg-vermilion-soft cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>重置</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Course Grid */}
      <section aria-label="课程列表">
        {filteredCourses.length === 0 ? (
          <EmptyState
            seal="课"
            title={courses.length === 0 ? '课程目录正在载入' : '暂无符合筛选条件的课程'}
            description={
              courses.length === 0
                ? '北舞体系古典舞、民族民间舞与成人基础课程内容即将呈现。'
                : '试试切换其他舞种体系、民族分支或难度级别。'
            }
            action={
              hasActiveFilter ? (
                <Button variant="outline" onClick={resetFilters} leftIcon={<RotateCcw className="h-4 w-4" />}>
                  查看全部课程
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredCourses.map((course) => {
              const stats = getCourseStats(course, completedSet);
              const isFinished = stats.totalLessons > 0 && stats.completedCount === stats.totalLessons;
              const isStarted = stats.completedCount > 0 && !isFinished;

              return (
                <Link
                  key={course.id}
                  to={`/learn/${encodeURIComponent(course.id)}`}
                  className="group block focus-visible:rounded-2xl"
                >
                  <Card
                    variant="interactive"
                    padding="none"
                    className="flex h-full flex-col overflow-hidden"
                  >
                    <div className="p-3 pb-0">
                      <CourseCover
                        title={course.title}
                        subtitle={course.subtitle}
                        system={course.system}
                        coverStyle={course.coverStyle}
                        ethnicity={course.ethnicity}
                        level={course.level}
                        aspect="card"
                        className="transition-transform duration-300 group-hover:scale-[1.01]"
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4 pt-3.5">
                      <div>
                        <p className="text-sm leading-relaxed text-ink-muted line-clamp-2">
                          {course.description}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink-faint">
                          <span className="inline-flex items-center gap-1">
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>
                              {course.units.length} 单元 · {stats.totalLessons} 课时
                            </span>
                          </span>
                          {stats.totalMinutes > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" />
                              <span>约 {stats.totalMinutes} 分钟</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Progress Bar & Status */}
                      <div className="mt-4 border-t border-border/70 pt-3 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-ink-muted">
                            学习进度 {stats.completedCount}/{stats.totalLessons}
                          </span>
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 font-medium',
                              isFinished
                                ? 'text-jade'
                                : isStarted
                                  ? 'text-vermilion'
                                  : 'text-ink-muted group-hover:text-vermilion',
                            )}
                          >
                            {isFinished ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>已修完</span>
                              </>
                            ) : isStarted ? (
                              <>
                                <span>继续学习 ({stats.percent}%)</span>
                                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                              </>
                            ) : (
                              <>
                                <span>开始学习</span>
                                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                              </>
                            )}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-paper-subtle">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all duration-300',
                              isFinished ? 'bg-jade' : 'bg-vermilion',
                            )}
                            style={{ width: `${stats.percent}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Curated Learning Paths Strip (when populated) */}
      {learningPaths.length > 0 && (
        <section aria-label="推荐学习路径" className="space-y-3 pt-2">
          <SectionHeader
            eyebrow="LEARNING PATHS"
            title="推荐进阶路线"
            subtitle="按目标与基础串联课时，循序渐进养成习舞习惯"
          />
          <div className="flex gap-3.5 overflow-x-auto pb-2 no-scrollbar">
            {learningPaths.map((path) => {
              const totalSteps = path.steps.length;
              const doneSteps = path.steps.filter((s) => completedSet.has(s.lessonId)).length;
              const nextStep =
                path.steps.find((s) => !completedSet.has(s.lessonId)) ?? path.steps[0];
              const nextResolved = nextStep ? getLesson(nextStep.lessonId) : undefined;
              const pct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;

              return (
                <Card
                  key={path.id}
                  variant="interactive"
                  padding="md"
                  className="flex w-[280px] sm:w-[310px] shrink-0 flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="indigo">
                        <Compass className="h-3 w-3" />
                        <span>{path.weeks} 周路线</span>
                      </Badge>
                      <span className="text-xs text-ink-faint">
                        {doneSteps}/{totalSteps} 课
                      </span>
                    </div>
                    <h3 className="mt-2.5 font-serif text-base font-semibold text-ink">
                      {path.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted line-clamp-2">
                      {path.description}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-paper-subtle">
                      <div
                        className="h-full rounded-full bg-vermilion transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {nextResolved ? (
                      <Link
                        to={`/learn/${encodeURIComponent(nextResolved.course.id)}/${encodeURIComponent(nextResolved.lesson.id)}`}
                        className="inline-flex min-h-11 w-full items-center justify-between rounded-lg bg-paper-subtle/75 px-3 text-xs font-medium text-ink transition-colors hover:bg-vermilion-soft hover:text-vermilion"
                      >
                        <span className="truncate">
                          {doneSteps === 0 ? '从第 1 课开始：' : '继续：'}
                          {nextResolved.lesson.title}
                        </span>
                        <ArrowRight className="ml-2 h-3.5 w-3.5 shrink-0" />
                      </Link>
                    ) : (
                      <div className="text-xs text-ink-faint">共 {totalSteps} 节精选课时</div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
