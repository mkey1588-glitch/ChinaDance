import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { ExternalLink, FlaskConical } from 'lucide-react';
import type { Block } from '@/core/types';
import { Card } from '@/components/ui';
import { WIDGET_LABELS } from '../constants';
import { LazyInteractiveWidget } from '../components/LazyInteractiveWidget';

type InteractiveBlockData = Extract<Block, { type: 'interactive' }>;

export function InteractiveBlock({ block }: { block: InteractiveBlockData }): ReactElement {
  const meta = WIDGET_LABELS[block.widgetId];

  return (
    <Card variant="elevated" padding="none" className="overflow-hidden border-indigo/25">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-indigo-soft/45 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo/15 text-indigo">
            <FlaskConical className="h-4 w-4" />
          </span>
          <div>
            <div className="font-serif text-sm font-semibold text-ink">
              互动微实验 · {meta?.title ?? block.widgetId}
            </div>
            {meta?.description && (
              <p className="text-xs text-ink-muted line-clamp-1">{meta.description}</p>
            )}
          </div>
        </div>
        <Link
          to={`/lab/${encodeURIComponent(block.widgetId)}`}
          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl border border-border bg-paper-elevated px-3 text-xs font-medium text-ink transition-colors hover:border-indigo/40 hover:text-indigo"
        >
          <span>全屏实验室</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="p-3.5 sm:p-4">
        <LazyInteractiveWidget id={block.widgetId} props={block.props} inline />
      </div>
    </Card>
  );
}
