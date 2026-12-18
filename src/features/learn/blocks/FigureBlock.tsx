import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { Box, ExternalLink } from 'lucide-react';
import type { Block } from '@/core/types';
import { getMotion } from '@/content/motions';
import { PoseFigure } from '@/features/motion3d';
import { Badge, Button, Card, cn } from '@/components/ui';

type FigureBlockData = Extract<Block, { type: 'figure' }>;

export interface FigureBlockProps {
  block: FigureBlockData;
  isActiveMotion: boolean;
  onActivateMotion: (motionId: string, t?: number) => void;
}

export function FigureBlock({
  block,
  isActiveMotion,
  onActivateMotion,
}: FigureBlockProps): ReactElement {
  const motion = getMotion(block.motionId);
  const title = motion?.name ?? block.motionId;

  return (
    <Card
      variant="elevated"
      padding="md"
      className={cn(
        'transition-colors',
        isActiveMotion && 'border-vermilion/45 ring-1 ring-vermilion/20',
      )}
    >
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
        <div className="relative flex shrink-0 items-center justify-center rounded-2xl border border-border bg-paper-subtle/60 p-3">
          <PoseFigure motionId={block.motionId} t={block.t} size={144} />
          {typeof block.t === 'number' && (
            <Badge
              variant="gold"
              size="sm"
              className="absolute right-2 bottom-2"
            >
              第 {block.t} 拍
            </Badge>
          )}
        </div>

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <Badge variant="indigo">姿态图示</Badge>
            {motion && (
              <Badge variant="outline">
                {motion.meter} · {motion.bpm} BPM
              </Badge>
            )}
          </div>
          <h4 className="mt-2 font-serif text-base font-semibold text-ink">{title}</h4>
          {block.caption && (
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">{block.caption}</p>
          )}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <Button
              variant={isActiveMotion ? 'subtle' : 'outline'}
              size="sm"
              leftIcon={<Box className="h-3.5 w-3.5" />}
              onClick={() => onActivateMotion(block.motionId, block.t)}
              className="min-h-11 px-3.5"
            >
              {isActiveMotion ? '当前 3D 示范中' : '在 3D 视图查看'}
            </Button>
            <Link
              to={`/motion/${encodeURIComponent(block.motionId)}`}
              className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-xs font-medium text-ink-muted transition-colors hover:bg-paper-subtle hover:text-ink"
            >
              <span>动作精研</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}
