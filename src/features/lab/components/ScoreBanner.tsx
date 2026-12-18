import type { ReactElement } from 'react';
import { RotateCcw, Sparkles, Star, Trophy } from 'lucide-react';
import { Badge, Button, cn } from '@/components/ui';
import { scoreToStars } from '../types';

export interface ScoreMetric {
  label: string;
  value: string;
}

export interface ScoreBannerProps {
  score: number;
  xpEarned?: number;
  isNewBest?: boolean;
  feedback: string;
  metrics?: ScoreMetric[];
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

function getRankStamp(score: number): { label: string; colorClass: string } {
  if (score >= 92) return { label: '妙境', colorClass: 'border-vermilion text-vermilion bg-vermilion-soft/70' };
  if (score >= 80) return { label: '雅韵', colorClass: 'border-gold text-gold bg-gold-soft/70' };
  if (score >= 60) return { label: '初成', colorClass: 'border-jade text-jade bg-jade-soft/70' };
  return { label: '勤练', colorClass: 'border-indigo text-indigo bg-indigo-soft/70' };
}

export function ScoreBanner({
  score,
  xpEarned = 0,
  isNewBest = false,
  feedback,
  metrics = [],
  onRetry,
  retryLabel = '再来一轮',
  className,
}: ScoreBannerProps): ReactElement {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const stars = scoreToStars(clamped);
  const rank = getRankStamp(clamped);

  return (
    <div
      className={cn(
        'rounded-2xl border border-vermilion/25 bg-gradient-to-br from-vermilion-soft/45 via-paper-elevated to-gold-soft/40 p-4 sm:p-5',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className={cn(
              'flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border-2 font-serif shadow-xs',
              rank.colorClass,
            )}
          >
            <span className="text-lg leading-none font-bold">{rank.label}</span>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-serif text-3xl font-bold tracking-tight text-ink">
                {clamped}
              </span>
              <span className="text-xs text-ink-muted">/ 100 分</span>
              <div className="flex items-center gap-0.5" aria-label={`获得 ${stars} 颗星`}>
                {[1, 2, 3].map((idx) => (
                  <Star
                    key={idx}
                    className={cn(
                      'h-4 w-4 transition-transform',
                      idx <= stars
                        ? 'fill-gold text-gold scale-105'
                        : 'text-ink-faint/40',
                    )}
                  />
                ))}
              </div>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {xpEarned > 0 && (
                <Badge variant="vermilion" size="md">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />+{xpEarned} XP
                </Badge>
              )}
              {isNewBest && (
                <Badge variant="gold" size="md">
                  <Trophy className="h-3 w-3" aria-hidden="true" />
                  新纪录
                </Badge>
              )}
            </div>
          </div>
        </div>

        {onRetry && (
          <Button
            variant="primary"
            size="md"
            onClick={onRetry}
            leftIcon={<RotateCcw className="h-4 w-4" />}
          >
            {retryLabel}
          </Button>
        )}
      </div>

      <p className="mt-3 text-sm leading-relaxed text-ink">{feedback}</p>

      {metrics.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {metrics.map((m) => (
            <div
              key={m.label}
              className="rounded-xl border border-border/70 bg-paper-elevated/85 px-3 py-2 text-center"
            >
              <div className="text-[11px] text-ink-muted">{m.label}</div>
              <div className="mt-0.5 font-serif text-sm font-semibold text-ink">
                {m.value}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
