import type { ReactElement } from 'react';
import { Columns2 } from 'lucide-react';
import type { Block } from '@/core/types';
import { Card } from '@/components/ui';
import { LessonMarkdown } from '../components/LessonMarkdown';

type CompareBlockData = Extract<Block, { type: 'compare' }>;

export function CompareBlock({ block }: { block: CompareBlockData }): ReactElement {
  return (
    <section aria-label="对比说明" className="space-y-2.5">
      <div className="flex items-center gap-2 text-xs font-medium tracking-wider text-ink-muted">
        <Columns2 className="h-4 w-4 text-indigo" />
        <span>对照辨析</span>
      </div>
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        <Card
          variant="elevated"
          padding="md"
          className="border-t-3 border-t-indigo bg-paper-elevated"
        >
          <h4 className="mb-2.5 font-serif text-base font-semibold text-indigo">
            {block.left.title}
          </h4>
          <LessonMarkdown content={block.left.md} compact />
        </Card>

        <Card
          variant="elevated"
          padding="md"
          className="border-t-3 border-t-vermilion bg-paper-elevated"
        >
          <h4 className="mb-2.5 font-serif text-base font-semibold text-vermilion">
            {block.right.title}
          </h4>
          <LessonMarkdown content={block.right.md} compact />
        </Card>
      </div>
    </section>
  );
}
