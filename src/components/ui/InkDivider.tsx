import type { ReactElement } from 'react';
import { cn } from './cn';

export interface InkDividerProps {
  label?: string;
  className?: string;
}

export function InkDivider({ label, className }: InkDividerProps): ReactElement {
  return (
    <div className={cn('flex items-center gap-3 py-2', className)} aria-hidden={!label}>
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-ink/18 to-ink/10" />
      {label ? (
        <span className="font-serif text-xs tracking-[0.2em] text-ink-faint">{label}</span>
      ) : (
        <span className="h-1.5 w-1.5 rotate-45 rounded-[1px] bg-vermilion/60" />
      )}
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-ink/18 to-ink/10" />
    </div>
  );
}
