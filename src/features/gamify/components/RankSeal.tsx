import type { ReactElement } from 'react';
import type { DanceRank } from '@/core/progress';
import { cn } from '@/components/ui';

export interface RankSealProps {
  rank: DanceRank;
  size?: 'sm' | 'md' | 'lg';
  locked?: boolean;
  active?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<RankSealProps['size']>, string> = {
  sm: 'h-10 w-10 text-xs rounded-lg',
  md: 'h-14 w-14 text-sm rounded-xl',
  lg: 'h-16 w-16 text-base rounded-2xl',
};

const TONE_CLASSES: Record<DanceRank['tone'], string> = {
  indigo: 'border-indigo/80 bg-indigo-soft text-indigo',
  jade: 'border-jade/80 bg-jade-soft text-jade',
  gold: 'border-gold/85 bg-gold-soft text-gold',
  vermilion: 'border-vermilion/85 bg-vermilion-soft text-vermilion',
};

export function RankSeal({
  rank,
  size = 'md',
  locked = false,
  active = false,
  className,
}: RankSealProps): ReactElement {
  return (
    <div
      className={cn(
        'relative inline-flex shrink-0 flex-col items-center justify-center border-2 font-serif font-bold tracking-widest select-none transition-all',
        SIZE_CLASSES[size],
        locked
          ? 'border-dashed border-border bg-paper-subtle/60 text-ink-faint'
          : TONE_CLASSES[rank.tone],
        active && 'ring-2 ring-vermilion/35 ring-offset-2 ring-offset-paper',
        className,
      )}
      aria-label={`段位印章 ${rank.name}`}
    >
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-[3px] rounded-[inherit] border',
          locked ? 'border-border/50' : 'border-current/30',
        )}
      />
      <span className="leading-none">{rank.shortSeal}</span>
      <span className="mt-0.5 font-sans text-[9px] font-medium tracking-normal opacity-75">
        Lv.{rank.level}
      </span>
    </div>
  );
}
