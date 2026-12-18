import { Suspense, lazy, useEffect, useRef, useState, type ReactElement } from 'react';
import { AlertCircle, Box, Pause, Play, RotateCcw } from 'lucide-react';
import type { Motion } from '@/core/types';
import { PoseFigure } from '@/features/motion3d';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, cn } from '@/components/ui';
import type { SessionRecording } from '../types';
import { drawSkeleton2D, scoreToHeatColor } from '../vision/landmarkAdapter';

const LazyMotionPlayer = lazy(() =>
  import('@/features/motion3d').then((m) => ({ default: m.MotionPlayer })),
);

export interface ReplayCompareProps {
  recording: SessionRecording;
  motion?: Motion;
  className?: string;
}

export function ReplayCompare({
  recording,
  motion,
  className,
}: ReplayCompareProps): ReactElement {
  const frames = recording.frames;
  const [frameIndex, setFrameIndex] = useState<number>(recording.worstFrameIndex ?? 0);
  const [playing, setPlaying] = useState(false);
  const [slowMo, setSlowMo] = useState(false);
  const [use3DTeacher, setUse3DTeacher] = useState(false);
  const refCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const userCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const safeIndex = Math.max(0, Math.min(frames.length - 1, frameIndex));
  const current = frames[safeIndex];

  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const intervalMs = slowMo ? 170 : 85;
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1 >= frames.length ? 0 : prev + 1));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [playing, slowMo, frames.length]);

  useEffect(() => {
    if (!current) return;

    const drawBackdrop = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#F5F0E6';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(31, 31, 31, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.9, w * 0.34, h * 0.055, 0, 0, Math.PI * 2);
      ctx.stroke();
    };

    const refCanvas = refCanvasRef.current;
    if (refCanvas) {
      const ctx = refCanvas.getContext('2d');
      if (ctx) {
        drawBackdrop(ctx, refCanvas.width, refCanvas.height);
        drawSkeleton2D(ctx, current.reference2D, refCanvas.width, refCanvas.height, {
          strokeColorOverride: '#2E4C63',
          lineWidth: 4,
        });
      }
    }

    const userCanvas = userCanvasRef.current;
    if (userCanvas) {
      const ctx = userCanvas.getContext('2d');
      if (ctx) {
        drawBackdrop(ctx, userCanvas.width, userCanvas.height);
        drawSkeleton2D(ctx, current.detected2D, userCanvas.width, userCanvas.height, {
          jointScores: current.jointScores,
          ghostReference: current.reference2D,
          lineWidth: 4,
        });
      }
    }
  }, [current, use3DTeacher]);

  if (frames.length === 0 || !current) {
    return <></>;
  }

  return (
    <Card variant="elevated" className={className}>
      <CardHeader className="mb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">帧同步对照回放</CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant="indigo" size="sm">
              第 {current.beat.toFixed(1)} 拍
            </Badge>
            <Badge
              variant={
                current.score >= 85 ? 'jade' : current.score >= 68 ? 'gold' : 'vermilion'
              }
              size="sm"
            >
              该帧 {current.score} 分
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Side-by-side Canvases / Optional 3D Teacher Sync */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span className="font-medium text-ink">
                {use3DTeacher ? '3D 教师帧同步对比' : '标准示范骨架'}
              </span>
              {motion && (
                <button
                  type="button"
                  onClick={() => setUse3DTeacher((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-paper-subtle px-2 py-0.5 text-[11px] font-medium text-indigo hover:border-vermilion/40 cursor-pointer"
                >
                  <Box className="h-3 w-3" aria-hidden="true" />
                  {use3DTeacher ? '切回 2D 骨架' : '切换 3D 教师'}
                </button>
              )}
            </div>
            {use3DTeacher && motion ? (
              <Suspense
                fallback={
                  <div className="flex aspect-[16/17] w-full items-center justify-center rounded-xl border border-border bg-paper-subtle">
                    <PoseFigure motionId={motion.id} motion={motion} t={current.beat} size={180} />
                  </div>
                }
              >
                <LazyMotionPlayer
                  motionId={motion.id}
                  motion={motion}
                  compact
                  autoPlay={false}
                  controlledTime={current.beat}
                  showExpandLink={false}
                  className="min-h-[280px]"
                />
              </Suspense>
            ) : (
              <div className="overflow-hidden rounded-xl border border-border bg-paper-subtle">
                <canvas
                  ref={refCanvasRef}
                  width={320}
                  height={340}
                  className="aspect-[16/17] w-full"
                />
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span className="font-medium text-ink">您的录制姿态</span>
              <span>虚线为参考轮廓</span>
            </div>
            <div className="overflow-hidden rounded-xl border border-border bg-paper-subtle">
              <canvas
                ref={userCanvasRef}
                width={320}
                height={340}
                className="aspect-[16/17] w-full"
              />
            </div>
          </div>
        </div>

        {/* Score Sparkline & Scrubber */}
        <div className="space-y-2">
          <div className="flex h-10 items-end gap-0.5 overflow-hidden rounded-lg bg-paper-subtle/80 px-1.5 py-1">
            {frames.map((f, idx) => {
              const isCurr = idx === safeIndex;
              const isWorst = idx === recording.worstFrameIndex;
              return (
                <button
                  key={`${f.tSec}-${idx}`}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setFrameIndex(idx);
                  }}
                  aria-label={`跳至第 ${idx + 1} 帧，${f.score} 分`}
                  className="group flex h-full flex-1 items-end cursor-pointer"
                >
                  <span
                    className={cn(
                      'w-full rounded-t-xs transition-all',
                      isCurr && 'ring-2 ring-ink',
                      isWorst && 'opacity-100',
                    )}
                    style={{
                      height: `${Math.max(18, f.score)}%`,
                      backgroundColor: scoreToHeatColor(f.score),
                      opacity: isCurr ? 1 : 0.72,
                    }}
                  />
                </button>
              );
            })}
          </div>

          <input
            type="range"
            min={0}
            max={Math.max(0, frames.length - 1)}
            value={safeIndex}
            onChange={(e) => {
              setPlaying(false);
              setFrameIndex(Number(e.target.value));
            }}
            aria-label="回放时间轴"
            className="h-2 w-full cursor-pointer accent-vermilion"
          />
        </div>

        {/* Playback Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={() => setPlaying((p) => !p)}
              leftIcon={playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            >
              {playing ? '暂停' : '播放回放'}
            </Button>
            <Button
              size="sm"
              variant={slowMo ? 'secondary' : 'outline'}
              onClick={() => setSlowMo((s) => !s)}
            >
              {slowMo ? '0.5x 慢放中' : '1.0x 原速'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setPlaying(false);
                setFrameIndex(0);
              }}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              回到开头
            </Button>
          </div>

          <Button
            size="sm"
            variant="subtle"
            leftIcon={<AlertCircle className="h-3.5 w-3.5" />}
            onClick={() => {
              setPlaying(false);
              setFrameIndex(recording.worstFrameIndex);
            }}
          >
            跳转最需改进帧（{frames[recording.worstFrameIndex]?.score ?? 0} 分）
          </Button>
        </div>

        {/* Current frame cues */}
        {current.cues.length > 0 && (
          <div className="flex flex-wrap gap-2 rounded-xl bg-paper-subtle/70 p-3 text-xs">
            <span className="font-medium text-ink">该瞬间提示：</span>
            {current.cues.map((c) => (
              <span key={c.code} className="text-ink-muted">
                <strong className="text-ink">{c.label}</strong>（{c.detail}）
              </span>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
