import { useMemo, type ReactElement } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Compass,
  Flame,
  Play,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { learningPaths } from '@/content';
import {
  createEmptyDailyActivity,
  getDailyChallengeStatus,
  getEffectiveStreak,
  getRankProgress,
  getRecentDateKeys,
  getWeeklyChallengeStatus,
  toLocalDateKey,
  useProgress,
  type ChallengeStatus,
} from '@/core/progress';
import { PoseFigure } from '@/features/motion3d';
import {
  Badge,
  Button,
  Card,
  ProgressBar,
  ProgressRing,
  SectionHeader,
  cn,
} from '@/components/ui';
import { GhostRaceWidget } from './components/GhostRaceWidget';
import { NotificationBanner } from './components/NotificationBanner';
import { RankSeal } from './components/RankSeal';
import {
  SYSTEM_LABELS,
  generateDailyPlan,
  getContinueLearningTarget,
  getMotionSubtitle,
  getPathProgressStats,
  getRecommendedCoachMotion,
  getTimeGreeting,
  resolveActivePath,
} from './plan';

function ChallengeCard({
  challenge,
  onClaim,
}: {
  challenge: ChallengeStatus;
  onClaim: () => void;
}): ReactElement {
  const pct =
    challenge.target > 0 ? Math.min(100, Math.round((challenge.current / challenge.target) * 100)) : 0;
  const isDaily = challenge.period === 'daily';

  return (
    <Card
      variant="elevated"
      padding="md"
      className={cn(
        'flex flex-col justify-between transition-colors',
        challenge.completed && !challenge.claimed && 'border-vermilion/40 bg-vermilion-soft/20',
      )}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge variant={isDaily ? 'vermilion' : 'indigo'} size="sm">
              {isDaily ? '今日赏格' : '本周雅集'}
            </Badge>
            <Badge variant="gold" size="sm">
              +{challenge.xpReward} XP
            </Badge>
          </div>
          {challenge.claimed ? (
            <Badge variant="seal" size="sm">
              已领赏
            </Badge>
          ) : challenge.completed ? (
            <Badge variant="jade" size="sm">
              可领取
            </Badge>
          ) : null}
        </div>

        <h3 className="mt-3 font-serif text-base font-semibold text-ink">{challenge.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">{challenge.description}</p>
      </div>

      <div className="mt-4 space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-muted">当前进度</span>
            <span className="font-medium tabular-nums text-ink">
              {challenge.current} / {challenge.target} {challenge.unit}
            </span>
          </div>
          <ProgressBar
            value={pct}
            tone={challenge.claimed ? 'jade' : isDaily ? 'vermilion' : 'indigo'}
            size="sm"
          />
        </div>

        {challenge.completed && !challenge.claimed ? (
          <Button
            variant="primary"
            size="md"
            fullWidth
            leftIcon={<Sparkles className="h-4 w-4" />}
            onClick={onClaim}
          >
            领取 +{challenge.xpReward} XP 赏格
          </Button>
        ) : challenge.claimed ? (
          <div className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-jade-soft text-xs font-medium text-jade">
            <CheckCircle2 className="h-4 w-4" />
            赏格已入账，继续精进
          </div>
        ) : (
          <Link to={challenge.ctaTo} className="block">
            <Button
              variant="outline"
              size="md"
              fullWidth
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              {challenge.ctaLabel}
            </Button>
          </Link>
        )}
      </div>
    </Card>
  );
}

export function HomePage(): ReactElement {
  const progress = useProgress();
  const {
    xp,
    dailyGoalMin,
    dailyActivity,
    completedLessons,
    activePathId,
    achievements,
    setActivePath,
    claimChallenge,
  } = progress;

  const todayKey = toLocalDateKey();
  const todayAct = dailyActivity[todayKey] ?? createEmptyDailyActivity(todayKey);
  const effectiveStreak = getEffectiveStreak(progress);
  const rankProgress = getRankProgress(xp);
  const greeting = getTimeGreeting();

  const dailyChallenge = useMemo(() => getDailyChallengeStatus(progress), [progress]);
  const weeklyChallenge = useMemo(() => getWeeklyChallengeStatus(progress), [progress]);

  const activePath = useMemo(() => resolveActivePath(activePathId), [activePathId]);
  const activePathStats = useMemo(
    () => (activePath ? getPathProgressStats(activePath, completedLessons) : null),
    [activePath, completedLessons],
  );

  const continueTarget = useMemo(() => getContinueLearningTarget(progress), [progress]);
  const dailyPlan = useMemo(
    () => generateDailyPlan(progress, continueTarget),
    [progress, continueTarget],
  );
  const recommendedCoach = useMemo(
    () => getRecommendedCoachMotion(progress, continueTarget),
    [progress, continueTarget],
  );

  const goalPercent =
    dailyGoalMin > 0 ? Math.min(100, Math.round((todayAct.minutes / dailyGoalMin) * 100)) : 0;

  const streakWeek = useMemo(() => {
    const keys = getRecentDateKeys(7);
    const shortLabels = ['日', '一', '二', '三', '四', '五', '六'];
    return keys.map((key) => {
      const [y, m, d] = key.split('-').map(Number);
      const dt = new Date(y, (m || 1) - 1, d || 1);
      const act = dailyActivity[key];
      const active = Boolean(
        act &&
          (act.minutes > 0 ||
            act.lessonsCompleted > 0 ||
            act.practiceCount > 0 ||
            act.labsCompleted > 0),
      );
      return {
        key,
        label: key === todayKey ? '今' : shortLabels[dt.getDay()],
        active,
        isToday: key === todayKey,
      };
    });
  }, [dailyActivity, todayKey]);

  const planDoneCount = dailyPlan.filter((i) => i.done).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <NotificationBanner />

      {/* Hero: Poetic Greeting + Rank + Streak + Daily Goal Ring */}
      <Card variant="ink" padding="lg" className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-vermilion/8 blur-2xl"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Rank seal + greeting + XP progress */}
          <div className="min-w-0 flex-1 space-y-4">
            <div className="flex items-start gap-3.5">
              <Link to="/me" className="shrink-0" aria-label="前往我的段位页面">
                <RankSeal rank={rankProgress.current} size="md" active />
              </Link>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium tracking-[0.18em] text-vermilion">
                    舞韵 · 今日功课
                  </span>
                  <Badge variant="seal" size="sm">
                    {rankProgress.current.name}
                  </Badge>
                </div>
                <h1 className="mt-1 font-serif text-2xl font-semibold tracking-wide text-ink sm:text-3xl">
                  {greeting.salutation}
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-sm">
                  {greeting.poeticHint}
                </p>
              </div>
            </div>

            {/* XP progress bar */}
            <div className="max-w-lg space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-ink">
                  累计 <span className="tabular-nums font-semibold">{xp}</span> XP
                </span>
                <span className="text-ink-muted">
                  {rankProgress.next
                    ? `距「${rankProgress.next.name}」还差 ${rankProgress.remainingXp} XP`
                    : '已登大成宗师之境'}
                </span>
              </div>
              <ProgressBar value={rankProgress.percent} tone="vermilion" size="md" />
            </div>

            {/* Compact Streak Tracker */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-paper-elevated/90 px-3 py-2">
                <Flame
                  className={cn(
                    'h-4 w-4',
                    effectiveStreak > 0 ? 'fill-vermilion text-vermilion' : 'text-ink-faint',
                  )}
                />
                <span className="text-xs font-medium text-ink">
                  连续 <strong className="tabular-nums">{effectiveStreak}</strong> 天
                </span>
              </div>

              <div className="flex items-center gap-1.5" aria-label="近七日打卡记录">
                {streakWeek.map((day) => (
                  <div
                    key={day.key}
                    title={day.active ? `${day.key} 已打卡` : `${day.key} 未打卡`}
                    className={cn(
                      'flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-medium transition-colors',
                      day.active
                        ? 'bg-vermilion text-white shadow-xs'
                        : 'border border-border bg-paper-elevated/70 text-ink-faint',
                      day.isToday && !day.active && 'border-vermilion/60 text-vermilion',
                    )}
                  >
                    {day.label}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Daily Goal Progress Ring */}
          <div className="flex items-center justify-between gap-5 rounded-2xl border border-border/80 bg-paper-elevated/85 p-4 sm:px-5 lg:w-[320px] lg:shrink-0">
            <ProgressRing
              value={goalPercent}
              size={92}
              strokeWidth={8}
              tone={goalPercent >= 100 ? 'jade' : 'vermilion'}
              label={
                <span className="font-serif text-lg font-bold tabular-nums text-ink">
                  {todayAct.minutes}
                  <span className="text-[11px] font-normal text-ink-muted">/{dailyGoalMin}</span>
                </span>
              }
              sublabel="今日分钟"
            />

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-serif text-sm font-semibold text-ink">
                  {goalPercent >= 100 ? '今日目标已达成' : '今日习舞目标'}
                </span>
                <Link
                  to="/me/settings"
                  className="inline-flex min-h-11 items-center px-1.5 text-xs text-ink-muted underline-offset-2 hover:text-vermilion hover:underline"
                >
                  调整
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <div className="rounded-lg bg-paper-subtle/75 px-2.5 py-1.5">
                  <p className="text-[10px] text-ink-faint">今日 XP</p>
                  <p className="font-semibold tabular-nums text-ink">+{todayAct.xpEarned}</p>
                </div>
                <div className="rounded-lg bg-paper-subtle/75 px-2.5 py-1.5">
                  <p className="text-[10px] text-ink-faint">已得成就</p>
                  <p className="font-semibold tabular-nums text-ink">{achievements.length}</p>
                </div>
              </div>
              <Link
                to="/me"
                className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-vermilion hover:underline"
              >
                查看舞者志与统计
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </Card>

      {/* Primary Action Row: Continue Learning + Recommended AI Coach */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Continue Learning Card */}
        <Card variant="elevated" padding="md" className="flex flex-col justify-between lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-vermilion-soft text-vermilion">
                  <BookOpen className="h-4 w-4" />
                </span>
                <span className="font-serif text-base font-semibold text-ink">继续学习</span>
              </div>
              {continueTarget && (
                <Badge variant="indigo" size="sm">
                  {SYSTEM_LABELS[continueTarget.course.system]}
                </Badge>
              )}
            </div>

            {continueTarget ? (
              <div className="mt-4 space-y-3">
                <div>
                  <p className="text-xs text-ink-muted">
                    {continueTarget.course.title} · {continueTarget.unit.title}
                  </p>
                  <h2 className="mt-1 font-serif text-xl font-semibold text-ink">
                    {continueTarget.lesson.title}
                  </h2>
                  {continueTarget.pathNote && (
                    <p className="mt-1 text-xs text-vermilion">{continueTarget.pathNote}</p>
                  )}
                </div>

                {continueTarget.lesson.objectives.length > 0 && (
                  <ul className="space-y-1 text-xs text-ink-muted">
                    {continueTarget.lesson.objectives.slice(0, 2).map((obj, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-vermilion/70" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-ink-muted">
                  <Badge variant="outline" size="sm">
                    约 {continueTarget.lesson.durationMin} 分钟
                  </Badge>
                  <Badge variant="outline" size="sm">
                    难度 {'★'.repeat(continueTarget.lesson.difficulty)}
                  </Badge>
                  {activePath && activePathStats && (
                    <span className="ml-auto text-[11px] tabular-nums text-ink-faint">
                      路径进度 {activePathStats.completed}/{activePathStats.total} 课
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-border bg-paper-subtle/40 p-4">
                <p className="font-serif text-base font-semibold text-ink">
                  开启你的成人中国舞体系之旅
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  参照北京舞蹈学院基训、身韵与民族民间舞体系，零基础循序入门，保护成人关节与柔韧安全。
                </p>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
            <Link
              to="/learn"
              className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
            >
              全部课程目录
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to={
                continueTarget
                  ? `/learn/${continueTarget.course.id}/${continueTarget.lesson.id}`
                  : '/learn'
              }
            >
              <Button variant="primary" size="md" rightIcon={<ArrowRight className="h-4 w-4" />}>
                {continueTarget ? '进入本节学习' : '浏览课程'}
              </Button>
            </Link>
          </div>
        </Card>

        {/* Recommended AI 陪练 Card */}
        <Card variant="elevated" padding="md" className="flex flex-col justify-between lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-jade-soft text-jade">
                  <Target className="h-4 w-4" />
                </span>
                <span className="font-serif text-base font-semibold text-ink">推荐 AI 陪练</span>
              </div>
              {recommendedCoach.bestGrade ? (
                <Badge variant="seal" size="sm">
                  最佳 {recommendedCoach.bestGrade} · {recommendedCoach.bestScore}分
                </Badge>
              ) : (
                <Badge variant="jade" size="sm">
                  本地隐私识别
                </Badge>
              )}
            </div>

            <div className="mt-4 flex items-center gap-4">
              <div className="shrink-0 rounded-2xl border border-border bg-paper-subtle/60 p-1.5">
                <PoseFigure motionId={recommendedCoach.motionId} size={86} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-serif text-lg font-semibold text-ink">
                  {recommendedCoach.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  {recommendedCoach.reason}
                </p>
                <p className="mt-1.5 line-clamp-2 text-[11px] text-ink-faint">
                  {getMotionSubtitle(recommendedCoach.motionId)}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2.5 border-t border-border/70 pt-3.5">
            <div className="grid grid-cols-3 gap-2">
              <Link
                to={`/coach/session/${recommendedCoach.motionId}?mode=follow`}
                className="flex min-h-11 items-center justify-center gap-1 rounded-xl bg-vermilion px-2.5 text-xs font-medium text-white shadow-xs transition hover:brightness-110"
              >
                <Play className="h-3.5 w-3.5" />
                跟练
              </Link>
              <Link
                to={`/coach/session/${recommendedCoach.motionId}?mode=hold`}
                className="flex min-h-11 items-center justify-center rounded-xl border border-border bg-paper-subtle/60 px-2.5 text-xs font-medium text-ink hover:border-vermilion/40"
              >
                定点
              </Link>
              <Link
                to={`/coach/session/${recommendedCoach.motionId}?mode=rhythm`}
                className="flex min-h-11 items-center justify-center rounded-xl border border-border bg-paper-subtle/60 px-2.5 text-xs font-medium text-ink hover:border-vermilion/40"
              >
                节奏
              </Link>
            </div>
          </div>
        </Card>
      </div>

      {/* Daily Plan Section (from learningPaths + progress) */}
      <section aria-labelledby="daily-plan-heading" className="space-y-3.5">
        <SectionHeader
          eyebrow="DAILY RITUAL"
          title="今日习舞计划"
          subtitle={
            activePath
              ? `当前修习路径：${activePath.title}（${activePath.weeks} 周规划 · 已完成 ${planDoneCount}/${dailyPlan.length} 项）`
              : `循序热身、主修与巩固三步法（已完成 ${planDoneCount}/${dailyPlan.length} 项）`
          }
          action={
            <Link
              to="/learn"
              className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-vermilion hover:underline"
            >
              <Compass className="h-3.5 w-3.5" />
              探索全部体系
            </Link>
          }
        />

        {/* Learning path switcher pills when learningPaths are loaded */}
        {learningPaths.length > 1 && (
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {learningPaths.map((path) => {
              const selected = activePath?.id === path.id;
              return (
                <button
                  key={path.id}
                  type="button"
                  onClick={() => setActivePath(path.id)}
                  className={cn(
                    'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer',
                    selected
                      ? 'border-ink bg-ink text-paper'
                      : 'border-border bg-paper-elevated text-ink-muted hover:border-ink/30 hover:text-ink',
                  )}
                >
                  <span>{path.title}</span>
                  <span className="text-[10px] opacity-75">{path.weeks}周</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {dailyPlan.map((item) => (
            <Link key={item.id} to={item.to} className="group block">
              <Card
                variant="interactive"
                padding="md"
                className={cn(
                  'flex h-full flex-col justify-between',
                  item.done && 'border-jade/35 bg-jade-soft/20',
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'inline-flex h-8 w-8 items-center justify-center rounded-lg font-serif text-sm font-bold',
                        item.done
                          ? 'bg-jade text-white'
                          : 'bg-paper-subtle text-ink',
                      )}
                    >
                      {item.stepNo}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-ink-faint">{item.durationLabel}</span>
                      {item.done && (
                        <CheckCircle2 className="h-4 w-4 text-jade" aria-label="今日已完成" />
                      )}
                    </div>
                  </div>
                  <h3 className="mt-3 font-serif text-base font-semibold text-ink group-hover:text-vermilion">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">{item.subtitle}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-xs font-medium">
                  <span className={item.done ? 'text-jade' : 'text-vermilion'}>
                    {item.done ? '今日已练 · 可复习' : item.ctaLabel}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-vermilion" />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Daily & Weekly Challenges */}
      <section aria-labelledby="challenges-heading" className="space-y-3.5">
        <SectionHeader
          eyebrow="CHALLENGES"
          title="每日赏格与本周雅集"
          subtitle="完成周期小目标即可领取额外经验值，加速晋升段位"
          action={
            <Link
              to="/me/achievements"
              className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-ink-muted hover:text-vermilion"
            >
              <Trophy className="h-3.5 w-3.5" />
              全部成就墙
            </Link>
          }
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <ChallengeCard
            challenge={dailyChallenge}
            onClaim={() => claimChallenge('daily')}
          />
          <ChallengeCard
            challenge={weeklyChallenge}
            onClaim={() => claimChallenge('weekly')}
          />
        </div>
      </section>

      {/* Local Ghost Race Widget */}
      <section aria-label="往日残影自我竞速" className="space-y-3.5">
        <SectionHeader
          eyebrow="SELF RACE"
          title="练功残影对决"
          subtitle="无需联网排名，只与过去的自己切磋较量"
          action={
            <Link
              to="/coach"
              className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-ink-muted hover:text-vermilion"
            >
              <CalendarDays className="h-3.5 w-3.5" />
              陪练大厅
            </Link>
          }
        />
        <GhostRaceWidget />
      </section>
    </div>
  );
}
