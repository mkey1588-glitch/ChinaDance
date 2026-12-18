import { useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  ChevronRight,
  Flame,
  History,
  Settings,
  Star,
  Trophy,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  DANCE_CARDS,
  DANCE_RANKS,
  formatShortDate,
  getEffectiveStreak,
  getRankProgress,
  useProgress,
  type DanceRank,
} from '@/core/progress';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ProgressBar,
  SectionHeader,
  cn,
} from '@/components/ui';
import { DanceCardGallery } from './components/DanceCardGallery';
import { NotificationBanner } from './components/NotificationBanner';
import { RankSeal } from './components/RankSeal';
import { StatsCharts } from './components/StatsCharts';
import { MODE_LABELS, getMotionDisplayName } from './plan';

export function MePage(): ReactElement {
  const progress = useProgress();
  const {
    xp,
    longestStreak,
    completedLessons,
    practiceSessions,
    achievements,
    unlockedCards,
  } = progress;

  const effectiveStreak = getEffectiveStreak(progress);
  const rankProgress = getRankProgress(xp);
  const [inspectedRank, setInspectedRank] = useState<DanceRank>(rankProgress.current);

  const recentPractices = practiceSessions.slice(0, 10);

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-4 py-6 sm:px-6 lg:py-8">
      <NotificationBanner />

      {/* Profile & Current Rank Hero */}
      <Card variant="ink" padding="lg" className="relative overflow-hidden">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <RankSeal rank={rankProgress.current} size="lg" active />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium tracking-[0.18em] text-vermilion">
                  我的习舞志
                </span>
                <Badge variant="seal" size="sm">
                  第 {rankProgress.current.level} 重境界
                </Badge>
              </div>
              <h1 className="mt-1 font-serif text-2xl font-semibold text-ink sm:text-3xl">
                {rankProgress.current.name}
              </h1>
              <p className="mt-1 font-serif text-sm text-ink-muted">
                「{rankProgress.current.motto}」
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/me/achievements">
              <Button variant="outline" size="md" leftIcon={<Trophy className="h-4 w-4" />}>
                成就墙 ({achievements.length}/{ACHIEVEMENTS.length})
              </Button>
            </Link>
            <Link to="/me/settings">
              <Button variant="secondary" size="md" leftIcon={<Settings className="h-4 w-4" />}>
                偏好与设置
              </Button>
            </Link>
          </div>
        </div>

        {/* XP Curve Bar */}
        <div className="mt-5 space-y-2 rounded-2xl border border-border/70 bg-paper-elevated/85 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-ink">
              当前经验值 <strong className="text-base tabular-nums text-vermilion">{xp}</strong> XP
            </span>
            <span className="text-ink-muted">
              {rankProgress.next
                ? `下一境界「${rankProgress.next.name}」需 ${rankProgress.next.minXp} XP（还差 ${rankProgress.remainingXp} XP）`
                : '恭喜登顶七重境界 · 大成宗师'}
            </span>
          </div>
          <ProgressBar value={rankProgress.percent} tone="vermilion" size="md" showLabel />

          {/* Summary KPI Grid */}
          <div className="mt-3 grid grid-cols-2 gap-2.5 pt-2 sm:grid-cols-4">
            <div className="rounded-xl bg-paper-subtle/75 px-3 py-2.5">
              <p className="text-[11px] text-ink-faint">已修课时</p>
              <p className="mt-0.5 font-serif text-xl font-bold tabular-nums text-ink">
                {completedLessons.length}
              </p>
            </div>
            <div className="rounded-xl bg-paper-subtle/75 px-3 py-2.5">
              <p className="text-[11px] text-ink-faint">AI 陪练</p>
              <p className="mt-0.5 font-serif text-xl font-bold tabular-nums text-ink">
                {practiceSessions.length}
              </p>
            </div>
            <div className="rounded-xl bg-paper-subtle/75 px-3 py-2.5">
              <p className="text-[11px] text-ink-faint">舞谱收藏</p>
              <p className="mt-0.5 font-serif text-xl font-bold tabular-nums text-ink">
                {unlockedCards.length}
                <span className="text-xs font-normal text-ink-faint">/{DANCE_CARDS.length}</span>
              </p>
            </div>
            <div className="rounded-xl bg-paper-subtle/75 px-3 py-2.5">
              <p className="flex items-center gap-1 text-[11px] text-ink-faint">
                <Flame className="h-3 w-3 text-vermilion" />
                连签 / 最长
              </p>
              <p className="mt-0.5 font-serif text-xl font-bold tabular-nums text-ink">
                {effectiveStreak}
                <span className="text-xs font-normal text-ink-faint"> / {longestStreak}天</span>
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Poetic 段位 Ladder (7 tiers) */}
      <section aria-label="段位境界阶梯" className="space-y-3.5">
        <SectionHeader
          eyebrow="RANK LADDER"
          title="七重境界 · 段位阶梯"
          subtitle="初入舞门至大成宗师，每一步积累皆有迹可循"
        />

        <Card variant="elevated" padding="md">
          <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-2 lg:grid lg:grid-cols-7 lg:overflow-visible">
            {DANCE_RANKS.map((rank) => {
              const unlocked = xp >= rank.minXp;
              const isCurrent = rank.level === rankProgress.current.level;
              const isInspected = inspectedRank.level === rank.level;
              return (
                <button
                  key={rank.level}
                  type="button"
                  onClick={() => setInspectedRank(rank)}
                  className={cn(
                    'flex min-w-[116px] flex-col items-center rounded-2xl border p-3 text-center transition-all cursor-pointer lg:min-w-0',
                    isInspected
                      ? 'border-vermilion/60 bg-vermilion-soft/30 shadow-xs'
                      : unlocked
                        ? 'border-border bg-paper-subtle/50 hover:border-ink/25'
                        : 'border-dashed border-border/80 bg-paper-subtle/25 opacity-75 hover:opacity-100',
                  )}
                >
                  <RankSeal rank={rank} size="sm" locked={!unlocked} active={isCurrent} />
                  <p className="mt-2 font-serif text-xs font-semibold text-ink">{rank.name}</p>
                  <p className="mt-0.5 text-[10px] tabular-nums text-ink-faint">
                    {rank.minXp === 0 ? '起点' : `${rank.minXp} XP`}
                  </p>
                  {isCurrent && (
                    <Badge variant="vermilion" size="sm" className="mt-1.5">
                      当前
                    </Badge>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-col justify-between gap-2 rounded-xl bg-paper-subtle/60 px-4 py-3 sm:flex-row sm:items-center">
            <div>
              <p className="font-serif text-sm font-semibold text-ink">
                Lv.{inspectedRank.level} {inspectedRank.name} · 「{inspectedRank.motto}」
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">{inspectedRank.description}</p>
            </div>
            <Badge
              variant={xp >= inspectedRank.minXp ? 'jade' : 'outline'}
              size="md"
              className="self-start sm:self-center"
            >
              {xp >= inspectedRank.minXp
                ? '已达此境'
                : `需 ${inspectedRank.minXp} XP`}
            </Badge>
          </div>
        </Card>
      </section>

      {/* Practice & Study Stats Charts */}
      <section aria-label="练功统计图表" className="space-y-3.5">
        <SectionHeader
          eyebrow="INSIGHTS"
          title="练功统计与成长印记"
          subtitle="所有统计均由本机练习记录实时生成"
        />
        <StatsCharts />
      </section>

      {/* Practice History linking to /coach/report/:id */}
      <section aria-label="AI 陪练记录" className="space-y-3.5">
        <SectionHeader
          eyebrow="PRACTICE LOG"
          title="近期 AI 陪练记录"
          subtitle="点击任意记录即可复盘关节评分热力图与改进建议"
          action={
            <Link
              to="/coach"
              className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-vermilion hover:underline"
            >
              <History className="h-3.5 w-3.5" />
              开始新陪练
            </Link>
          }
        />

        {recentPractices.length > 0 ? (
          <Card variant="elevated" padding="none" className="divide-y divide-border overflow-hidden">
            {recentPractices.map((session) => (
              <Link
                key={session.id}
                to={`/coach/report/${session.id}`}
                className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-paper-subtle/60 sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div
                    className={cn(
                      'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border font-serif text-lg font-bold',
                      session.grade === 'S'
                        ? 'border-gold/70 bg-gold-soft text-gold'
                        : session.grade === 'A'
                          ? 'border-vermilion/60 bg-vermilion-soft text-vermilion'
                          : session.grade === 'B'
                            ? 'border-indigo/50 bg-indigo-soft text-indigo'
                            : 'border-border bg-paper-subtle text-ink-muted',
                    )}
                  >
                    {session.grade}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-serif text-sm font-semibold text-ink sm:text-base">
                        {getMotionDisplayName(session.motionId)}
                      </p>
                      <Badge variant="outline" size="sm">
                        {MODE_LABELS[session.mode]}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {formatShortDate(session.startedAt)} · {Math.max(1, Math.round(session.durationSec))} 秒 ·
                      最高连击 {session.maxCombo}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <div className="text-right">
                    <p className="font-serif text-lg font-bold tabular-nums text-ink">
                      {session.score}
                      <span className="ml-0.5 text-xs font-normal text-ink-muted">分</span>
                    </p>
                    <div className="flex items-center justify-end gap-0.5 text-gold">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={cn(
                            'h-3 w-3',
                            n <= session.stars ? 'fill-current' : 'opacity-25',
                          )}
                        />
                      ))}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-ink-faint" />
                </div>
              </Link>
            ))}
          </Card>
        ) : (
          <EmptyState
            icon={<Award className="h-6 w-6" />}
            title="暂无 AI 陪练记录"
            description="前往 AI 陪练完成首次动作跟练或无摄像头模拟演示，你的练习评分与关节诊断报告将保存在这里。"
            action={
              <Link to="/coach">
                <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  前往 AI 陪练
                </Button>
              </Link>
            }
          />
        )}
      </section>

      {/* 舞谱卡 Collection */}
      <section aria-label="舞谱卡收藏" className="space-y-3.5">
        <SectionHeader
          eyebrow="COLLECTION"
          title="舞谱雅藏"
          subtitle={`已点亮 ${unlockedCards.length} / ${DANCE_CARDS.length} 张中国舞经典动作舞谱`}
          action={
            <Badge variant="gold" size="md">
              <BookOpenCheck className="h-3.5 w-3.5" />
              收藏度 {Math.round((unlockedCards.length / DANCE_CARDS.length) * 100)}%
            </Badge>
          }
        />
        <DanceCardGallery />
      </section>

      {/* Quick Footer Nav Cards to Achievements & Settings */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link to="/me/achievements" className="block">
          <Card variant="interactive" padding="md" className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-soft text-gold">
                <Trophy className="h-5 w-5" />
              </span>
              <div>
                <p className="font-serif text-base font-semibold text-ink">成就墙</p>
                <p className="text-xs text-ink-muted">
                  已解锁 {achievements.length} / {ACHIEVEMENTS.length} 项荣誉印章
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-ink-faint" />
          </Card>
        </Link>

        <Link to="/me/settings" className="block">
          <Card variant="interactive" padding="md" className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-soft text-indigo">
                <Settings className="h-5 w-5" />
              </span>
              <div>
                <p className="font-serif text-base font-semibold text-ink">偏好与数据设置</p>
                <p className="text-xs text-ink-muted">
                  浅深主题、每日目标、AI 陪练大模型配置与 JSON 备份
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-ink-faint" />
          </Card>
        </Link>
      </div>
    </div>
  );
}
