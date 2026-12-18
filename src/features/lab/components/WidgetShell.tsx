import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowUpRight, Star } from 'lucide-react';
import type { WidgetId } from '@/core/types';
import { Badge, Card, cn } from '@/components/ui';
import { widgets } from '../registry';
import { useLabStore } from '../store';

export interface WidgetShellProps {
  widgetId: WidgetId;
  inline?: boolean;
  headerRight?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function WidgetShell({
  widgetId,
  inline = false,
  headerRight,
  children,
  className,
}: WidgetShellProps): ReactElement {
  const meta = widgets[widgetId];
  const record = useLabStore((s) => s.records[widgetId]);

  if (!inline) {
    return (
      <Card
        variant="elevated"
        padding="none"
        className={cn('overflow-hidden', className)}
      >
        {headerRight && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-paper-subtle/50 px-4 py-2.5 sm:px-5">
            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <span className="wy-seal h-6 w-6 rounded-md text-xs font-semibold">
                {meta.sealChar}
              </span>
              <span className="font-medium text-ink">{meta.title}</span>
            </div>
            <div className="flex items-center gap-2">{headerRight}</div>
          </div>
        )}
        <div className="p-4 sm:p-6">{children}</div>
      </Card>
    );
  }

  return (
    <Card
      variant="elevated"
      padding="none"
      className={cn('overflow-hidden', className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-paper-subtle/55 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="wy-seal h-8 w-8 shrink-0 rounded-lg text-sm font-bold"
          >
            {meta.sealChar}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate font-serif text-base font-semibold text-ink">
                {meta.title}
              </h3>
              <Badge variant="seal" size="sm">
                互动实验
              </Badge>
            </div>
            <p className="truncate text-xs text-ink-muted">{meta.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {record && record.bestScore > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2.5 py-1 text-xs font-medium text-gold">
              <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              {record.bestScore}分
            </span>
          )}
          {headerRight}
          <Link
            to={`/lab/${widgetId}`}
            className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-border bg-paper-elevated px-3 text-xs font-medium text-ink-muted transition-colors hover:border-vermilion/40 hover:text-vermilion"
          >
            全屏体验
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="p-4 sm:p-5">{children}</div>
    </Card>
  );
}
