import type { ReactElement, ReactNode } from 'react';
import { cn } from './cn';

export interface EmptyStateProps {
  seal?: string;
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  seal = '韵',
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps): ReactElement {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-paper-elevated/60 px-6 py-12 text-center',
        className,
      )}
    >
      {icon ? (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-paper-subtle text-ink-muted">
          {icon}
        </div>
      ) : (
        <div className="wy-seal mb-3 h-12 w-12 rounded-xl text-lg font-bold">
          {seal}
        </div>
      )}
      <h3 className="font-serif text-lg font-semibold text-ink">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-muted">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
