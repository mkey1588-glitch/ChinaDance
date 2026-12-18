import type { HTMLAttributes, ReactElement } from 'react';
import { cn } from './cn';

export type BadgeVariant =
  | 'default'
  | 'vermilion'
  | 'indigo'
  | 'gold'
  | 'jade'
  | 'outline'
  | 'seal';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'bg-paper-subtle text-ink-muted',
  vermilion: 'bg-vermilion-soft text-vermilion',
  indigo: 'bg-indigo-soft text-indigo',
  gold: 'bg-gold-soft text-gold',
  jade: 'bg-jade-soft text-jade',
  outline: 'border border-border bg-transparent text-ink-muted',
  seal: 'border border-vermilion/80 bg-vermilion-soft/50 font-serif text-vermilion tracking-wider',
};

const SIZE_CLASSES: Record<NonNullable<BadgeProps['size']>, string> = {
  sm: 'px-2 py-0.5 text-[11px]',
  md: 'px-2.5 py-1 text-xs',
};

export function Badge({
  variant = 'default',
  size = 'sm',
  className,
  ...props
}: BadgeProps): ReactElement {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full font-medium leading-none whitespace-nowrap',
        variant === 'seal' && 'rounded-md',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    />
  );
}
