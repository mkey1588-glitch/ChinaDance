import type { ReactElement } from 'react';
import { BookmarkCheck } from 'lucide-react';
import type { Block } from '@/core/types';
import { Card } from '@/components/ui';

type KeypointsBlockData = Extract<Block, { type: 'keypoints' }>;

export function KeypointsBlock({ block }: { block: KeypointsBlockData }): ReactElement {
  return (
    <Card
      variant="ink"
      padding="md"
      className="border-l-4 border-l-vermilion"
    >
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-vermilion-soft text-vermilion">
          <BookmarkCheck className="h-4 w-4" />
        </span>
        <h3 className="font-serif text-base font-semibold tracking-wide text-ink">
          {block.title ?? '本节核心要点'}
        </h3>
      </div>
      <ul className="space-y-2.5">
        {block.items.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink/90">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-vermilion-soft font-serif text-[11px] font-semibold text-vermilion">
              {idx + 1}
            </span>
            <span className="flex-1">{item}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
