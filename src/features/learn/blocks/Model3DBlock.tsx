import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { Box, ChevronDown, ChevronUp, ExternalLink, Play } from 'lucide-react';
import type { Block } from '@/core/types';
import { getMotion } from '@/content/motions';
import { PoseFigure } from '@/features/motion3d';
import { Badge, Button, Card, cn } from '@/components/ui';
import { CAMERA_VIEW_LABELS } from '../constants';
import { LazyMotionPlayer } from '../components/LazyMotionPlayer';

type Model3DBlockData = Extract<Block, { type: 'model3d' }>;

export interface Model3DBlockProps {
  block: Model3DBlockData;
  blockId: string;
  isActiveMotion: boolean;
  isInlineOpenOnMobile: boolean;
  onSelectDesktopMotion: (motionId: string, view?: 'front' | 'side' | 'back' | 'top') => void;
  onToggleMobileInline: (blockId: string, motionId: string, view?: 'front' | 'side' | 'back' | 'top') => void;
}

export function Model3DBlock({
  block,
  blockId,
  isActiveMotion,
  isInlineOpenOnMobile,
  onSelectDesktopMotion,
  onToggleMobileInline,
}: Model3DBlockProps): ReactElement {
  const motion = getMotion(block.motionId);
  const title = motion?.name ?? block.motionId;
  const view = block.view ?? 'front';

  return (
    <Card
      variant="elevated"
      padding="none"
      className={cn(
        'overflow-hidden transition-all',
        isActiveMotion && 'border-vermilion/45 ring-1 ring-vermilion/20',
      )}
    >
      {/* Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-paper-subtle/45 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-vermilion-soft text-vermilion">
            <Box className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-serif text-sm font-semibold text-ink">{title}</span>
              <Badge variant="outline">{CAMERA_VIEW_LABELS[view]}</Badge>
              {motion && (
                <Badge variant="indigo">
                  {motion.meter} · {motion.bpm} BPM
                </Badge>
              )}
            </div>
            {block.caption && (
              <p className="mt-0.5 text-xs text-ink-muted">{block.caption}</p>
            )}
          </div>
        </div>

        <Link
          to={`/motion/${encodeURIComponent(block.motionId)}`}
          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl border border-border bg-paper-elevated px-3 text-xs font-medium text-ink transition-colors hover:border-vermilion/40 hover:text-vermilion"
        >
          <span>打开 3D 详情</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Desktop View: syncs with sticky right-hand 3D panel (keeps single WebGL canvas) */}
      <div className="hidden lg:flex items-center gap-4 p-4">
        <div className="shrink-0 rounded-xl border border-border bg-paper-subtle/50 p-2">
          <PoseFigure motionId={block.motionId} size={96} />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-sm text-ink-muted leading-relaxed">
            {motion?.description ?? '支持 360° 旋转、倍速慢放、镜面翻转与节拍口令同步。'}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant={isActiveMotion ? 'subtle' : 'primary'}
              size="sm"
              leftIcon={<Play className="h-3.5 w-3.5" />}
              onClick={() => onSelectDesktopMotion(block.motionId, block.view)}
              className="min-h-11 px-4"
            >
              {isActiveMotion ? '右侧 3D 面板正在演示' : '在右侧 3D 面板播放'}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile View: collapsible single-context inline 3D player */}
      <div className="p-3.5 lg:hidden">
        {isInlineOpenOnMobile ? (
          <div className="space-y-2.5">
            <LazyMotionPlayer
              motionId={block.motionId}
              initialView={view}
              showExpandLink={false}
              compact
              className="min-h-[260px]"
            />
            <Button
              variant="outline"
              size="sm"
              fullWidth
              rightIcon={<ChevronUp className="h-4 w-4" />}
              onClick={() => onToggleMobileInline(blockId, block.motionId, block.view)}
              className="min-h-11"
            >
              收起 3D 示范
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-3.5">
            <div className="shrink-0 rounded-xl border border-border bg-paper-subtle/60 p-2">
              <PoseFigure motionId={block.motionId} size={84} />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-xs leading-relaxed text-ink-muted line-clamp-2">
                {motion?.description ?? '交互式 3D 舞姿示范，支持慢放与多视角观察。'}
              </p>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Play className="h-3.5 w-3.5" />}
                rightIcon={<ChevronDown className="h-3.5 w-3.5" />}
                onClick={() => onToggleMobileInline(blockId, block.motionId, block.view)}
                className="min-h-11 px-3.5"
              >
                展开 3D 示范
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
