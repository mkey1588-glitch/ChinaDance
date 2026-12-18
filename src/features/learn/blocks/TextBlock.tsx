import type { ReactElement } from 'react';
import type { Block } from '@/core/types';
import { LessonMarkdown } from '../components/LessonMarkdown';

type TextBlockData = Extract<Block, { type: 'text' }>;

export function TextBlock({ block }: { block: TextBlockData }): ReactElement {
  return (
    <section className="py-1">
      <LessonMarkdown content={block.md} />
    </section>
  );
}
