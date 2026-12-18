import type { ReactElement, ReactNode } from 'react';
import { cn } from './cn';

export interface ProgressRingProps {
  /** 0 to 100 */
  value: number;
  size?: number;
  strokeWidth?: number;
  tone?: 'vermilion' | 'indigo' | 'gold' | 'jade';
  label?: ReactNode;
  sublabel?: string;
  className?: string;
}

const TONE_STROKE: Record<NonNullable<ProgressRingProps['tone']>, string> = {
  vermilion: 'stroke-vermilion',
  indigo: 'stroke-indigo',
  gold: 'stroke-gold',
  jade: 'stroke-jade',
};

export function ProgressRing({
  value,
  size = 84,
  strokeWidth = 7,
  tone = 'vermilion',
  label,
  sublabel,
  className,
}: ProgressRingProps): ReactElement {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);

  return (
    <div
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-ink/10"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={cn('transition-[stroke-dashoffset] duration-500 ease-out', TONE_STROKE[tone])}
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
        {label !== undefined ? (
          label
        ) : (
          <span className="font-serif text-base font-semibold text-ink">
            {Math.round(clamped)}%
          </span>
        )}
        {sublabel && <span className="mt-0.5 text-[10px] text-ink-faint">{sublabel}</span>}
      </div>
    </div>
  );
}
