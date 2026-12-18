import type { ReactElement } from 'react';
import { AlertTriangle, Lightbulb } from 'lucide-react';
import type { Block } from '@/core/types';
import { cn } from '@/components/ui';
import { LessonMarkdown } from '../components/LessonMarkdown';

type CalloutBlockData = Extract<Block, { type: 'tip' | 'warning' }>;

export function CalloutBlock({ block }: { block: CalloutBlockData }): ReactElement {
  const isWarning = block.type === 'warning';

  return (
    <aside
      role={isWarning ? 'alert' : 'note'}
      className={cn(
        'rounded-2xl border p-4 sm:p-5',
        isWarning
          ? 'border-vermilion/30 bg-vermilion-soft/55'
          : 'border-jade/30 bg-jade-soft/55',
      )}
    >
      <div className="mb-2 flex items-center gap-2">
        <span
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
            isWarning
              ? 'bg-vermilion/15 text-vermilion'
              : 'bg-jade/15 text-jade',
          )}
        >
          {isWarning ? (
            <AlertTriangle className="h-4 w-4" />
          ) : (
            <Lightbulb className="h-4 w-4" />
          )}
        </span>
        <span
          className={cn(
            'font-serif text-sm font-semibold tracking-wide',
            isWarning ? 'text-vermilion' : 'text-jade',
          )}
        >
          {isWarning ? '成人安全与护伤提示' : '习舞小贴士'}
        </span>
      </div>
      <LessonMarkdown content={block.md} compact className="pl-0 sm:pl-9" />
    </aside>
  );
}
