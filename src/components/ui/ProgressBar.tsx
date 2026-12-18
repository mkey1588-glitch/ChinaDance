import type { ReactElement } from 'react';
import { cn } from './cn';

export interface ProgressBarProps {
  /** 0 to 100 */
  value: number;
  tone?: 'vermilion' | 'indigo' | 'gold' | 'jade';
  size?: 'sm' | 'md';
  showLabel?: boolean;
  className?: string;
}

const BAR_TONES: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  vermilion: 'bg-vermilion',
  indigo: 'bg-indigo',
  gold: 'bg-gold',
  jade: 'bg-jade',
};

export function ProgressBar({
  value,
  tone = 'vermilion',
  size = 'sm',
  showLabel = false,
  className,
}: ProgressBarProps): ReactElement {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn(
          'w-full overflow-hidden rounded-full bg-ink/10',
          size === 'sm' ? 'h-1.5' : 'h-2.5',
        )}
      >
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-500 ease-out',
            BAR_TONES[tone],
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && (
        <span className="shrink-0 text-xs font-medium tabular-nums text-ink-muted">
          {Math.round(clamped)}%
        </span>
      )}
    </div>
  );
}
