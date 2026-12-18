import type { ReactElement } from 'react';
import { CheckCircle2, ShieldAlert, XCircle } from 'lucide-react';
import type { Block } from '@/core/types';
import { Card } from '@/components/ui';
import { InlineRichText } from '../components/InlineRichText';

type CommonErrorsBlockData = Extract<Block, { type: 'common-errors' }>;

export function CommonErrorsBlock({ block }: { block: CommonErrorsBlockData }): ReactElement {
  return (
    <Card variant="elevated" padding="md">
      <div className="mb-3.5 flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-vermilion-soft text-vermilion">
          <ShieldAlert className="h-4 w-4" />
        </span>
        <h3 className="font-serif text-base font-semibold tracking-wide text-ink">
          易错动作与纠正要领
        </h3>
      </div>

      <div className="space-y-3">
        {block.items.map((item, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 overflow-hidden rounded-xl border border-border md:grid-cols-2"
          >
            <div className="flex items-start gap-2.5 bg-vermilion-soft/35 p-3.5 md:border-r md:border-border">
              <XCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-vermilion" />
              <div className="min-w-0">
                <div className="text-xs font-semibold tracking-wider text-vermilion">
                  常见错误 {block.items.length > 1 ? `#${idx + 1}` : ''}
                </div>
                <p className="mt-1 text-sm leading-relaxed text-ink/90">
                  <InlineRichText text={item.error} />
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 border-t border-border bg-jade-soft/35 p-3.5 md:border-t-0">
              <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-jade" />
              <div className="min-w-0">
                <div className="text-xs font-semibold tracking-wider text-jade">
                  纠正要领
                </div>
                <p className="mt-1 text-sm leading-relaxed text-ink/90">
                  <InlineRichText text={item.fix} />
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
