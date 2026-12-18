import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { Box, ChevronDown, ChevronUp, ExternalLink, Film, Play, VideoOff } from 'lucide-react';
import type { Block } from '@/core/types';
import { getMotion } from '@/content/motions';
import { PoseFigure } from '@/features/motion3d';
import { Badge, Button, Card, cn } from '@/components/ui';
import { LazyMotionPlayer } from '../components/LazyMotionPlayer';

type VideoBlockData = Extract<Block, { type: 'video' }>;

export interface VideoBlockProps {
  block: VideoBlockData;
  blockId: string;
  isActiveMotion: boolean;
  isInlineOpenOnMobile: boolean;
  onSelectDesktopMotion: (motionId: string) => void;
  onToggleMobileInline: (blockId: string, motionId: string) => void;
}

export function VideoBlock({
  block,
  blockId,
  isActiveMotion,
  isInlineOpenOnMobile,
  onSelectDesktopMotion,
  onToggleMobileInline,
}: VideoBlockProps): ReactElement {
  const hasVideoSrc = Boolean(block.src && block.src.trim().length > 0);

  if (hasVideoSrc) {
    return (
      <figure className="overflow-hidden rounded-2xl border border-border bg-paper-elevated">
        <div className="flex items-center gap-2 border-b border-border bg-paper-subtle/45 px-4 py-2.5 text-xs font-medium text-ink-muted">
          <Film className="h-4 w-4 text-vermilion" />
          <span>实拍教学示范</span>
        </div>
        <video
          src={block.src}
          poster={block.poster}
          controls
          playsInline
          preload="metadata"
          className="aspect-video w-full bg-black"
        />
        <figcaption className="border-t border-border bg-paper-subtle/35 px-4 py-2.5 text-xs leading-relaxed text-ink-muted">
          {block.caption}
        </figcaption>
      </figure>
    );
  }

  // Fallback when real video is not yet recorded
  const fallbackId = block.fallbackMotionId;
  const motion = fallbackId ? getMotion(fallbackId) : undefined;

  return (
    <Card
      variant="elevated"
      padding="none"
      className={cn(
        'overflow-hidden',
        fallbackId && isActiveMotion && 'border-vermilion/45 ring-1 ring-vermilion/20',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-gold-soft/45 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="gold" size="md">
            <Film className="h-3.5 w-3.5" />
            <span>{fallbackId ? '示范视频待录制 · 已启用3D示范' : '示范视频待录制'}</span>
          </Badge>
          {motion && (
            <Badge variant="outline">
              {motion.name} · {motion.meter}
            </Badge>
          )}
        </div>
        {fallbackId && (
          <Link
            to={`/motion/${encodeURIComponent(fallbackId)}`}
            className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-border bg-paper-elevated px-3 text-xs font-medium text-ink transition-colors hover:border-vermilion/40 hover:text-vermilion"
          >
            <span>全屏 3D 示范</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {fallbackId ? (
        <>
          {/* Desktop: syncs to sticky 3D panel */}
          <div className="hidden lg:flex items-center gap-4 p-4">
            <div className="shrink-0 rounded-xl border border-border bg-paper-subtle/60 p-2">
              <PoseFigure motionId={fallbackId} size={96} />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <p className="font-serif text-sm font-semibold text-ink">
                {block.caption}
              </p>
              <p className="text-xs leading-relaxed text-ink-muted">
                真人示范视频正在排期录制中，当前已自动为您衔接标准 3D 动作示范，可自由调节倍速与多角度观察。
              </p>
              <Button
                variant={isActiveMotion ? 'subtle' : 'primary'}
                size="sm"
                leftIcon={<Box className="h-3.5 w-3.5" />}
                onClick={() => onSelectDesktopMotion(fallbackId)}
                className="min-h-11 px-4"
              >
                {isActiveMotion ? '右侧 3D 面板正在演示' : '在右侧 3D 面板观看替代示范'}
              </Button>
            </div>
          </div>

          {/* Mobile: inline collapsible 3D fallback player */}
          <div className="p-3.5 lg:hidden">
            <p className="mb-3 font-serif text-sm font-medium text-ink">{block.caption}</p>
            {isInlineOpenOnMobile ? (
              <div className="space-y-2.5">
                <LazyMotionPlayer
                  motionId={fallbackId}
                  showExpandLink={false}
                  compact
                  className="min-h-[260px]"
                />
                <Button
                  variant="outline"
                  size="sm"
                  fullWidth
                  rightIcon={<ChevronUp className="h-4 w-4" />}
                  onClick={() => onToggleMobileInline(blockId, fallbackId)}
                  className="min-h-11"
                >
                  收起 3D 替代示范
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-3.5">
                <div className="shrink-0 rounded-xl border border-border bg-paper-subtle/60 p-2">
                  <PoseFigure motionId={fallbackId} size={84} />
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-xs leading-relaxed text-ink-muted">
                    真人示范待录制，点击立即加载 3D 交互示范。
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Play className="h-3.5 w-3.5" />}
                    rightIcon={<ChevronDown className="h-3.5 w-3.5" />}
                    onClick={() => onToggleMobileInline(blockId, fallbackId)}
                    className="min-h-11 px-3.5"
                  >
                    启用 3D 示范播放
                  </Button>
                </div>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 px-5 py-8 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-paper-subtle text-ink-faint">
            <VideoOff className="h-5 w-5" />
          </span>
          <p className="font-serif text-sm font-medium text-ink">{block.caption}</p>
          <p className="max-w-md text-xs text-ink-muted">
            本节实拍示范视频已登记至录制清单，请先结合文字拆解与动作口令循序练习。
          </p>
        </div>
      )}
    </Card>
  );
}
