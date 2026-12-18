import { useEffect, type ReactElement, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from './cn';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  side?: 'bottom' | 'right' | 'center';
  className?: string;
  children: ReactNode;
}

export function Sheet({
  open,
  onClose,
  title,
  description,
  side = 'bottom',
  className,
  children,
}: SheetProps): ReactElement | null {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity"
      />

      {/* Panel */}
      <div
        className={cn(
          'relative z-10 flex max-h-[88dvh] w-full flex-col border border-border bg-paper-elevated shadow-xl',
          side === 'bottom' &&
            'rounded-t-3xl sm:max-w-lg sm:rounded-2xl pb-safe',
          side === 'center' &&
            'mx-4 my-auto max-w-lg rounded-2xl',
          side === 'right' &&
            'ml-auto h-dvh max-h-dvh max-w-md rounded-l-2xl',
          className,
        )}
      >
        {side === 'bottom' && (
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden" aria-hidden="true">
            <span className="h-1.5 w-10 rounded-full bg-ink/15" />
          </div>
        )}

        {(title || description) && (
          <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              {title && (
                <h2 className="font-serif text-lg font-semibold text-ink">{title}</h2>
              )}
              {description && (
                <p className="mt-0.5 text-xs text-ink-muted">{description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink-muted hover:bg-paper-subtle hover:text-ink cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export const BottomSheet = Sheet;
