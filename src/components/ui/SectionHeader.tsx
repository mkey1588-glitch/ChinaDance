import type { ReactElement, ReactNode } from 'react';
import { cn } from './cn';

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  action?: ReactNode;
  className?: string;
}

export function SectionHeader({
  title,
  subtitle,
  eyebrow,
  action,
  className,
}: SectionHeaderProps): ReactElement {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-3', className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-[11px] font-medium tracking-[0.18em] text-vermilion uppercase">
            {eyebrow}
          </p>
        )}
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="h-5 w-1 shrink-0 rounded-full bg-vermilion"
          />
          <h2 className="font-serif text-xl font-semibold tracking-wide text-ink">
            {title}
          </h2>
        </div>
        {subtitle && (
          <p className="mt-1 pl-3.5 text-sm text-ink-muted">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
