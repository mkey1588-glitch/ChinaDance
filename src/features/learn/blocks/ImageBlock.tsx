import { useState, type ReactElement } from 'react';
import { ImageOff } from 'lucide-react';
import type { Block } from '@/core/types';

type ImageBlockData = Extract<Block, { type: 'image' }>;

export function ImageBlock({ block }: { block: ImageBlockData }): ReactElement {
  const [failed, setFailed] = useState(false);

  return (
    <figure className="overflow-hidden rounded-2xl border border-border bg-paper-elevated">
      {failed ? (
        <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 bg-paper-subtle/60 px-4 py-10 text-center text-ink-muted">
          <ImageOff className="h-6 w-6 text-ink-faint" />
          <p className="text-sm">{block.alt || '配图暂未加载'}</p>
        </div>
      ) : (
        <img
          src={block.src}
          alt={block.alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className="max-h-[460px] w-full object-contain bg-paper-subtle/30"
        />
      )}
      {block.caption && (
        <figcaption className="border-t border-border bg-paper-subtle/35 px-4 py-2.5 text-center text-xs leading-relaxed text-ink-muted">
          {block.caption}
        </figcaption>
      )}
    </figure>
  );
}
