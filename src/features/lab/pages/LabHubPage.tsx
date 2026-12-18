import { useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Award, Flame, Sparkles, Star } from 'lucide-react';
import { useProgress } from '@/core/progress';
import {
  Badge,
  Card,
  ProgressRing,
  SectionHeader,
  cn,
} from '@/components/ui';
import { LAB_CATEGORIES, widgetList } from '../registry';
import { getLabSummary, useLabStore } from '../store';
import { scoreToStars, type LabCategory } from '../types';

const DIFFICULTY_LABELS: Record<1 | 2 | 3, string> = {
  1: '入门体验',
  2: '进阶精研',
  3: '综合挑战',
};

const ACCENT_RING: Record<'vermilion' | 'indigo' | 'gold' | 'jade', string> = {
  vermilion: 'border-vermilion/60 bg-vermilion-soft/70 text-vermilion',
  indigo: 'border-indigo/55 bg-indigo-soft/70 text-indigo',
  gold: 'border-gold/60 bg-gold-soft/70 text-gold',
  jade: 'border-jade/55 bg-jade-soft/70 text-jade',
};

export function LabHubPage(): ReactElement {
  const [category, setCategory] = useState<'all' | LabCategory>('all');
  const records = useLabStore((s) => s.records);
  const totalLabXP = useLabStore((s) => s.totalLabXP);
  const globalLabStats = useProgress((s) => s.labStats);

  const summary = getLabSummary(records);
  const filtered =
    category === 'all'
      ? widgetList
      : widgetList.filter((w) => w.category === category);

  const progressPct = Math.round((summary.completedCount / summary.totalCount) * 100);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      {/* Hero Banner */}
      <Card variant="ink" padding="lg" className="relative overflow-hidden">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="seal" size="md">
                格物工坊
              </Badge>
              <Badge variant="gold" size="md">
                <Sparkles className="h-3 w-3" aria-hidden="true" />8 项交互微实验
              </Badge>
            </div>
            <h1 className="font-serif text-2xl font-bold tracking-wide text-ink sm:text-3xl">
              中国舞互动实验室
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-ink-muted">
              将抽象的节拍切分、舞台八方位、身韵三圆、呼吸提沉与重心平衡化作触手可及的交互实验。边玩边练，解锁星级印章与段位经验。
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-border/80 bg-paper-elevated/85 px-4 py-3 backdrop-blur-xs">
            <ProgressRing
              value={progressPct}
              size={64}
              strokeWidth={6}
              label={`${summary.completedCount}/${summary.totalCount}`}
            />
            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-ink">
                <Star className="h-3.5 w-3.5 fill-gold text-gold" aria-hidden="true" />
                总星级：
                <span className="font-serif text-sm font-bold text-ink">
                  {summary.totalStars} / {summary.maxStars}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-ink-muted">
                <Flame className="h-3.5 w-3.5 text-vermilion" aria-hidden="true" />
                实验室累计 +{totalLabXP} XP
              </div>
              <div className="flex items-center gap-1.5 text-ink-muted">
                <Award className="h-3.5 w-3.5 text-jade" aria-hidden="true" />
                已通关 {summary.completedCount} 项
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Category Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SectionHeader
          title="专项实验台"
          subtitle="每项实验均支持触屏与键盘交互，也可在课程中直接嵌入练习"
        />
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {LAB_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={cn(
                'min-h-11 shrink-0 rounded-xl border px-3.5 text-xs font-medium transition-all cursor-pointer',
                category === cat.id
                  ? 'border-vermilion bg-vermilion text-white shadow-xs'
                  : 'border-border bg-paper-elevated text-ink-muted hover:border-ink/25 hover:text-ink',
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* 8 Lab Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4">
        {filtered.map((item) => {
          const rec = records[item.id];
          const globalStat = globalLabStats[item.id];
          const bestScore = Math.max(rec?.bestScore ?? 0, globalStat?.bestScore ?? 0);
          const stars = scoreToStars(bestScore);
          const played = (rec?.playCount ?? 0) > 0 || (globalStat?.completions ?? 0) > 0;

          return (
            <Link
              key={item.id}
              to={`/lab/${item.id}`}
              className="group block focus:outline-none"
            >
              <Card
                variant="interactive"
                padding="md"
                className="flex h-full flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Top Row: Seal + Category + XP */}
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={cn(
                        'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border font-serif text-xl font-bold transition-transform group-hover:scale-105',
                        ACCENT_RING[item.accent],
                      )}
                    >
                      {item.sealChar}
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <Badge variant="outline" size="sm">
                        {item.categoryLabel}
                      </Badge>
                      <Badge variant="vermilion" size="sm">
                        +{item.xpReward} XP
                      </Badge>
                    </div>
                  </div>

                  {/* Title & Desc */}
                  <div>
                    <h2 className="font-serif text-lg font-semibold text-ink transition-colors group-hover:text-vermilion">
                      {item.title}
                    </h2>
                    <p className="mt-0.5 text-xs font-medium text-ink-faint">
                      {item.subtitle}
                    </p>
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-ink-muted">
                      {item.description}
                    </p>
                  </div>
                </div>

                {/* Footer: Stars / Best Score + CTA */}
                <div className="space-y-2.5 border-t border-border/70 pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-0.5" aria-label={`最高 ${stars} 颗星`}>
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={cn(
                            'h-3.5 w-3.5',
                            s <= stars
                              ? 'fill-gold text-gold'
                              : 'text-ink-faint/35',
                          )}
                        />
                      ))}
                      <span className="ml-1.5 text-[11px] text-ink-muted">
                        {played ? `最佳 ${bestScore} 分` : DIFFICULTY_LABELS[item.difficulty]}
                      </span>
                    </div>

                    <span className="text-[11px] text-ink-faint">{item.durationLabel}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs font-medium text-vermilion">
                    <span>{played ? '再战刷新纪录' : '进入实验'}</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
