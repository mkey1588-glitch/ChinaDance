import { useMemo, useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, CheckCircle2, Lock, Sparkles, Trophy } from 'lucide-react';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_CATEGORY_META,
  ACHIEVEMENT_RARITY_META,
  buildAchievementEvalSnapshot,
  formatShortDate,
  useProgress,
  type AchievementCategory,
  type AchievementRarity,
} from '@/core/progress';
import { Badge, Card, ProgressBar, cn } from '@/components/ui';

type CategoryFilter = 'all' | AchievementCategory;
type StatusFilter = 'all' | 'unlocked' | 'in-progress';

const CATEGORY_ORDER: AchievementCategory[] = [
  'learn',
  'quiz',
  'lab',
  'coach',
  'streak',
  'collection',
];

const RARITY_ORDER: AchievementRarity[] = ['bronze', 'silver', 'gold', 'jade'];

export function AchievementsPage(): ReactElement {
  const progress = useProgress();
  const { achievements, achievementUnlockedAt } = progress;

  const [category, setCategory] = useState<CategoryFilter>('all');
  const [status, setStatus] = useState<StatusFilter>('all');

  const unlockedSet = useMemo(() => new Set(achievements), [achievements]);
  const snapshot = useMemo(() => buildAchievementEvalSnapshot(progress), [progress]);

  const stats = useMemo(() => {
    let earnedXp = 0;
    const byRarity: Record<AchievementRarity, { unlocked: number; total: number }> = {
      bronze: { unlocked: 0, total: 0 },
      silver: { unlocked: 0, total: 0 },
      gold: { unlocked: 0, total: 0 },
      jade: { unlocked: 0, total: 0 },
    };

    for (const a of ACHIEVEMENTS) {
      byRarity[a.rarity].total += 1;
      if (unlockedSet.has(a.id)) {
        byRarity[a.rarity].unlocked += 1;
        earnedXp += a.xpReward;
      }
    }

    const unlockedCount = ACHIEVEMENTS.filter((a) => unlockedSet.has(a.id)).length;
    const percent = Math.round((unlockedCount / ACHIEVEMENTS.length) * 100);
    return { unlockedCount, earnedXp, byRarity, percent };
  }, [unlockedSet]);

  const filtered = useMemo(() => {
    return ACHIEVEMENTS.filter((a) => {
      if (category !== 'all' && a.category !== category) return false;
      const isDone = unlockedSet.has(a.id);
      if (status === 'unlocked' && !isDone) return false;
      if (status === 'in-progress' && isDone) return false;
      return true;
    });
  }, [category, status, unlockedSet]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      {/* Back navigation */}
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/me"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-medium text-ink-muted hover:bg-paper-subtle hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          返回我的习舞志
        </Link>
        <Badge variant="gold" size="md">
          <Sparkles className="h-3.5 w-3.5" />
          成就总赏格 +{stats.earnedXp} XP
        </Badge>
      </div>

      {/* Summary Hero */}
      <Card variant="ink" padding="lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-gold/60 bg-gold-soft text-gold">
              <Trophy className="h-7 w-7" />
            </span>
            <div>
              <p className="text-xs font-medium tracking-[0.18em] text-vermilion">
                ACHIEVEMENT WALL
              </p>
              <h1 className="mt-0.5 font-serif text-2xl font-semibold text-ink sm:text-3xl">
                舞韵成就墙
              </h1>
              <p className="mt-1 text-xs text-ink-muted sm:text-sm">
                横跨课程、测验、互动实验、AI 陪练与持之以恒六大门类，共 {ACHIEVEMENTS.length} 枚荣誉印章
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="font-serif text-3xl font-bold tabular-nums text-ink">
              {stats.unlockedCount}
              <span className="text-base font-normal text-ink-faint"> / {ACHIEVEMENTS.length}</span>
            </p>
            <p className="text-xs text-ink-muted">已点亮 {stats.percent}% 成就</p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <ProgressBar value={stats.percent} tone="gold" size="md" />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {RARITY_ORDER.map((r) => {
              const meta = ACHIEVEMENT_RARITY_META[r];
              const counts = stats.byRarity[r];
              return (
                <div
                  key={r}
                  className="flex items-center justify-between rounded-xl border border-border/70 bg-paper-elevated/85 px-3 py-2"
                >
                  <Badge variant={meta.badgeVariant} size="sm">
                    {meta.label}
                  </Badge>
                  <span className="text-xs font-semibold tabular-nums text-ink">
                    {counts.unlocked} / {counts.total}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Filters */}
      <div className="space-y-3">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={cn(
              'min-h-11 shrink-0 rounded-full border px-4 text-xs font-medium transition-colors cursor-pointer',
              category === 'all'
                ? 'border-vermilion bg-vermilion text-white'
                : 'border-border bg-paper-elevated text-ink-muted hover:text-ink',
            )}
          >
            全部门类 ({ACHIEVEMENTS.length})
          </button>
          {CATEGORY_ORDER.map((cat) => {
            const count = ACHIEVEMENTS.filter((a) => a.category === cat).length;
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  'min-h-11 shrink-0 rounded-full border px-4 text-xs font-medium transition-colors cursor-pointer',
                  active
                    ? 'border-vermilion bg-vermilion text-white'
                    : 'border-border bg-paper-elevated text-ink-muted hover:text-ink',
                )}
              >
                {ACHIEVEMENT_CATEGORY_META[cat].label} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: '全部' },
                { id: 'unlocked', label: '已达成' },
                { id: 'in-progress', label: '进行中' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatus(s.id)}
                className={cn(
                  'min-h-11 rounded-xl px-3.5 text-xs font-medium transition-colors cursor-pointer',
                  status === s.id
                    ? 'bg-ink text-paper'
                    : 'bg-paper-subtle text-ink-muted hover:text-ink',
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-ink-faint">共 {filtered.length} 项</span>
        </div>
      </div>

      {/* Achievements Grid */}
      {filtered.length === 0 ? (
        <Card variant="subtle" padding="lg" className="text-center">
          <p className="font-serif text-base text-ink">当前筛选下暂无成就</p>
          <p className="mt-1 text-xs text-ink-muted">切换筛选条件或继续学习与陪练以点亮更多荣誉印章。</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((def) => {
            const isUnlocked = unlockedSet.has(def.id);
            const rawCurrent = def.getProgress(snapshot);
            const current = isUnlocked ? def.target : Math.min(def.target, Math.max(0, rawCurrent));
            const pct = def.target > 0 ? Math.min(100, Math.round((current / def.target) * 100)) : 0;
            const rarityMeta = ACHIEVEMENT_RARITY_META[def.rarity];
            const unlockedAt = achievementUnlockedAt[def.id];

            return (
              <Card
                key={def.id}
                variant={isUnlocked ? 'elevated' : 'subtle'}
                padding="md"
                className={cn(
                  'flex flex-col justify-between transition-all',
                  isUnlocked && 'border-vermilion/25',
                )}
              >
                <div className="flex items-start gap-3.5">
                  {/* Ink Seal Stamp */}
                  <div
                    className={cn(
                      'relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 font-serif text-sm font-bold tracking-widest select-none',
                      isUnlocked
                        ? def.rarity === 'jade'
                          ? 'border-jade bg-jade-soft text-jade'
                          : def.rarity === 'gold'
                            ? 'border-gold bg-gold-soft text-gold'
                            : def.rarity === 'silver'
                              ? 'border-indigo bg-indigo-soft text-indigo'
                              : 'border-vermilion bg-vermilion-soft text-vermilion'
                        : 'border-dashed border-border bg-paper text-ink-faint',
                    )}
                  >
                    {def.seal}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <h3 className="font-serif text-base font-semibold text-ink">{def.title}</h3>
                      <Badge variant={rarityMeta.badgeVariant} size="sm">
                        {rarityMeta.label}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      {def.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-border/60 pt-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1 text-ink-muted">
                      {isUnlocked ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-jade" />
                          {unlockedAt ? `达成于 ${formatShortDate(unlockedAt)}` : '已达成'}
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3 text-ink-faint" />
                          进度 {current} / {def.target}
                        </>
                      )}
                    </span>
                    <Badge variant="gold" size="sm">
                      +{def.xpReward} XP
                    </Badge>
                  </div>

                  <ProgressBar
                    value={pct}
                    tone={isUnlocked ? 'jade' : 'vermilion'}
                    size="sm"
                  />
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
