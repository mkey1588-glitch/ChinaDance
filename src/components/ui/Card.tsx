import type { HTMLAttributes, ReactElement } from 'react';
import { cn } from './cn';

export type CardVariant = 'default' | 'elevated' | 'subtle' | 'interactive' | 'ink';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default: 'border border-border bg-paper-elevated',
  elevated: 'border border-border bg-paper-elevated shadow-sm',
  subtle: 'border border-border/70 bg-paper-subtle/60',
  interactive:
    'border border-border bg-paper-elevated shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-vermilion/30 hover:shadow-md',
  ink: 'border border-indigo/25 bg-gradient-to-br from-indigo-soft via-paper-elevated to-gold-soft',
};

const PADDING_CLASSES: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-3.5',
  md: 'p-5',
  lg: 'p-6',
};

export function Card({
  variant = 'default',
  padding = 'md',
  className,
  ...props
}: CardProps): ReactElement {
  return (
    <div
      className={cn('rounded-2xl', VARIANT_CLASSES[variant], PADDING_CLASSES[padding], className)}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>): ReactElement {
  return <div className={cn('flex flex-col gap-1', className)} {...props} />;
}

export function CardTitle({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>): ReactElement {
  return (
    <h3
      className={cn('font-serif text-lg font-semibold leading-snug text-ink', className)}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>): ReactElement {
  return <p className={cn('text-sm leading-relaxed text-ink-muted', className)} {...props} />;
}

export function CardContent({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>): ReactElement {
  return <div className={cn('mt-3', className)} {...props} />;
}

export function CardFooter({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>): ReactElement {
  return (
    <div
      className={cn('mt-4 flex items-center justify-between gap-3 border-t border-border/70 pt-3', className)}
      {...props}
    />
  );
}
