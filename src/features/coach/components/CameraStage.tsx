import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import {
  AlertTriangle,
  Camera,
  Flame,
  Loader2,
  Sliders,
  Sparkles,
  VideoOff,
} from 'lucide-react';
import { Badge, Button, cn } from '@/components/ui';
import type { PracticeMode } from '@/core/types';
import { DEMO_PRESETS } from '../demoSimulator';
import type {
  CoachingCue,
  FrameScoreResult,
  HitTier,
  Normalized2DLandmarks,
} from '../types';
import { drawSkeleton2D, scoreToHeatColor } from '../vision/landmarkAdapter';
import type { TrackerError, TrackerInitInfo } from '../vision/poseTracker';

export type InputSource = 'idle' | 'camera-loading' | 'camera' | 'demo';

export interface CameraStageProps {
  source: InputSource;
  mode: PracticeMode;
  mirror: boolean;
  videoRef: RefObject<HTMLVideoElement | null>;
  detected2D: Normalized2DLandmarks | null;
  reference2D: Normalized2DLandmarks | null;
  frameResult: FrameScoreResult | null;
  combo: number;
  hitFlash: { tier: HitTier; id: number } | null;
  countdown: number | null;
  isRecording: boolean;
  /** Hold mode progress 0..100 + stability 0..100 */
  holdProgress?: number;
  holdStability?: number;
  holdTargetSec?: number;
  /** Demo controls */
  demoNoise: number;
  onDemoNoiseChange: (v: number) => void;
  /** Camera error & source switching */
  cameraError: TrackerError | null;
  trackerInfo: TrackerInitInfo | null;
  onStartCamera: () => void;
  onStartDemo: () => void;
  className?: string;
}

const HIT_TIER_LABELS: Record<HitTier, { text: string; color: string }> = {
  perfect: { text: 'PERFECT · 绝妙', color: 'bg-gold text-white shadow-lg' },
  great: { text: 'GREAT · 准确', color: 'bg-jade text-white shadow-md' },
  good: { text: 'GOOD · 达标', color: 'bg-indigo text-white shadow-sm' },
  miss: { text: 'MISS · 偏拍', color: 'bg-vermilion/90 text-white' },
};

export function CameraStage({
  source,
  mode,
  mirror,
  videoRef,
  detected2D,
  reference2D,
  frameResult,
  combo,
  hitFlash,
  countdown,
  isRecording,
  holdProgress = 0,
  holdStability = 100,
  holdTargetSec = 5,
  demoNoise,
  onDemoNoiseChange,
  cameraError,
  trackerInfo,
  onStartCamera,
  onStartDemo,
  className,
}: CameraStageProps): ReactElement {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // In Demo Mode draw a serene ink-wash studio floor grid on the canvas
    if (source === 'demo') {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(247, 243, 235, 0.96)');
      grad.addColorStop(0.75, 'rgba(239, 233, 221, 0.96)');
      grad.addColorStop(1, 'rgba(226, 217, 200, 0.96)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle concentric studio compass arcs
      ctx.save();
      ctx.strokeStyle = 'rgba(31, 31, 31, 0.08)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.9, w * 0.34, h * 0.055, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.06);
      ctx.lineTo(w * 0.5, h * 0.94);
      ctx.setLineDash([4, 6]);
      ctx.stroke();
      ctx.restore();
    }

    if (detected2D) {
      drawSkeleton2D(ctx, detected2D, w, h, {
        jointScores: frameResult?.jointScores,
        // Both detected2D & reference2D are already normalized to visual screen space
        mirrorX: false,
        ghostReference: reference2D ?? undefined,
        lineWidth: 4,
      });
    } else if (reference2D && source === 'camera') {
      drawSkeleton2D(ctx, reference2D, w, h, {
        mirrorX: false,
        strokeColorOverride: '#3B5870',
        opacity: 0.32,
        lineWidth: 2.5,
      });
    }
  }, [source, detected2D, reference2D, frameResult, mirror]);

  const liveScore = frameResult?.score ?? 0;
  const topCues: CoachingCue[] = (frameResult?.cues ?? []).slice(0, 2);

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {/* Viewport container */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border bg-paper-subtle shadow-sm sm:aspect-[16/11]">
        {/* Live Camera Video */}
        <video
          ref={videoRef}
          playsInline
          muted
          className={cn(
            'h-full w-full object-cover transition-opacity duration-300',
            source === 'camera' ? 'opacity-100' : 'pointer-events-none opacity-0',
            mirror && 'scale-x-[-1]',
          )}
        />

        {/* 2D Skeleton Overlay Canvas */}
        <canvas
          ref={canvasRef}
          width={640}
          height={480}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />

        {/* Top-left Status Badge */}
        <div className="absolute left-3 top-3 z-10 flex flex-wrap items-center gap-1.5">
          {source === 'demo' && (
            <Badge
              variant="indigo"
              size="md"
              className="border border-indigo/30 bg-paper-elevated/95 shadow-sm backdrop-blur-xs"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              模拟演示模式
            </Badge>
          )}
          {source === 'camera' && (
            <Badge
              variant="jade"
              size="md"
              className="border border-jade/35 bg-paper-elevated/95 shadow-sm backdrop-blur-xs"
            >
              <Camera className="h-3 w-3" aria-hidden="true" />
              本地摄像头{trackerInfo ? ` · ${trackerInfo.delegate}` : ''}
            </Badge>
          )}
          {isRecording && (
            <Badge
              variant="vermilion"
              size="md"
              className="animate-pulse border border-vermilion/40 bg-paper-elevated/95 shadow-sm"
            >
              <span className="h-2 w-2 rounded-full bg-vermilion" />
              诊断录制中
            </Badge>
          )}
          <Badge variant="outline" size="sm" className="bg-paper-elevated/95 text-ink shadow-xs backdrop-blur-xs">
            {mirror ? '镜面模式' : '同侧模式'}
          </Badge>
        </div>

        {/* Top-right Live Score + Combo HUD */}
        {(source === 'camera' || source === 'demo') && (
          <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
            {combo >= 2 && (
              <div className="flex items-center gap-1 rounded-xl bg-gold/95 px-2.5 py-1.5 text-white shadow-sm">
                <Flame className="h-4 w-4" aria-hidden="true" />
                <span className="font-serif text-sm font-bold">{combo} 连击</span>
              </div>
            )}
            <div
              className="flex min-w-[68px] flex-col items-center rounded-xl border border-white/30 bg-paper-elevated/92 px-3 py-1.5 shadow-sm backdrop-blur-xs"
              data-testid="live-score-badge"
            >
              <span
                className="font-serif text-xl font-bold leading-none"
                style={{ color: scoreToHeatColor(liveScore) }}
              >
                {frameResult?.lowVisibility ? '—' : liveScore}
              </span>
              <span className="mt-0.5 text-[10px] text-ink-muted">
                {frameResult ? `${frameResult.grade} 级` : '准备中'}
              </span>
            </div>
          </div>
        )}

        {/* Mode-specific Center Overlay: Countdown */}
        {countdown !== null && countdown > 0 && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-ink/35 backdrop-blur-[2px]">
            <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-paper bg-vermilion text-white shadow-xl">
              <span className="font-serif text-5xl font-bold">{countdown}</span>
            </div>
            <p className="mt-3 rounded-full bg-paper-elevated/90 px-4 py-1 text-xs font-medium text-ink">
              请摆好预备姿态，即将开始录制
            </p>
          </div>
        )}

        {/* Mode-specific Overlay: Rhythm Hit Judgment Flash */}
        {mode === 'rhythm' && hitFlash && (
          <div
            key={hitFlash.id}
            className="pointer-events-none absolute inset-x-0 top-14 z-20 flex justify-center"
          >
            <div
              className={cn(
                'animate-bounce rounded-full px-5 py-1.5 font-serif text-sm font-bold tracking-wider',
                HIT_TIER_LABELS[hitFlash.tier].color,
              )}
            >
              {HIT_TIER_LABELS[hitFlash.tier].text}
            </div>
          </div>
        )}

        {/* Mode-specific Overlay: Hold Stability & Countdown Ring */}
        {mode === 'hold' && (source === 'camera' || source === 'demo') && (
          <div className="pointer-events-none absolute left-3 bottom-14 z-10 flex items-center gap-3 rounded-xl border border-border/80 bg-paper-elevated/92 px-3 py-2 shadow-sm backdrop-blur-xs">
            <div className="relative h-12 w-12">
              <svg viewBox="0 0 48 48" className="h-12 w-12 -rotate-90">
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  className="text-ink/10"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 20}
                  strokeDashoffset={2 * Math.PI * 20 * (1 - holdProgress / 100)}
                  className="stroke-vermilion transition-[stroke-dashoffset] duration-150"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center font-serif text-xs font-bold text-ink">
                {((holdProgress / 100) * holdTargetSec).toFixed(1)}s
              </span>
            </div>
            <div className="text-xs">
              <div className="font-medium text-ink">
                定格稳定度：<span className="text-jade font-semibold">{holdStability}%</span>
              </div>
              <div className="text-[11px] text-ink-muted">
                保持得分 ≥70 满 {holdTargetSec} 秒即达标
              </div>
            </div>
          </div>
        )}

        {/* Bottom Coaching Cue Banner */}
        {(source === 'camera' || source === 'demo') && topCues.length > 0 && (
          <div className="absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-center gap-2">
            {topCues.map((cue) => (
              <div
                key={cue.code}
                className={cn(
                  'flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium shadow-sm backdrop-blur-xs',
                  cue.severity === 'positive'
                    ? 'bg-jade/92 text-white'
                    : cue.severity === 'high'
                      ? 'bg-vermilion/92 text-white'
                      : 'bg-paper-elevated/95 text-ink border border-gold/50',
                )}
              >
                <span className="font-serif font-bold">{cue.label}</span>
                <span className="hidden opacity-90 sm:inline">· {cue.detail}</span>
              </div>
            ))}
          </div>
        )}

        {/* Idle / Camera Loading / Error Overlay */}
        {source === 'camera-loading' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-paper/92 p-6 text-center backdrop-blur-xs">
            <Loader2 className="h-9 w-9 animate-spin text-vermilion" aria-hidden="true" />
            <div className="font-serif text-base font-semibold text-ink">
              正在本地初始化 MediaPipe 姿态引擎…
            </div>
            <p className="max-w-xs text-xs text-ink-muted">
              首次启动需载入本地 WASM 与轻量化模型，视频画面全程不离开您的设备。
            </p>
            <Button variant="outline" size="sm" onClick={onStartDemo}>
              先用模拟演示模式体验
            </Button>
          </div>
        )}

        {source === 'idle' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3.5 bg-paper/95 p-5 text-center">
            {cameraError ? (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-vermilion-soft text-vermilion">
                  {cameraError.code === 'permission-denied' ? (
                    <VideoOff className="h-6 w-6" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-6 w-6" aria-hidden="true" />
                  )}
                </div>
                <div className="max-w-sm space-y-1">
                  <h3 className="font-serif text-base font-semibold text-ink">
                    {cameraError.code === 'permission-denied'
                      ? '摄像头权限未开启'
                      : '暂未连接摄像头'}
                  </h3>
                  <p className="text-xs leading-relaxed text-ink-muted">
                    {cameraError.message}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <Button
                    variant="primary"
                    onClick={onStartDemo}
                    leftIcon={<Sparkles className="h-4 w-4" />}
                  >
                    立即进入模拟演示模式
                  </Button>
                  <Button
                    variant="outline"
                    onClick={onStartCamera}
                    leftIcon={<Camera className="h-4 w-4" />}
                  >
                    重试摄像头
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-vermilion-soft text-vermilion">
                  <Camera className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="max-w-sm space-y-1">
                  <h3 className="font-serif text-base font-semibold text-ink">
                    选择您的 AI 陪练方式
                  </h3>
                  <p className="text-xs leading-relaxed text-ink-muted">
                    本地摄像头实时追踪全身姿态（隐私不离设备），或无需摄像头一键开启「模拟演示模式」。
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <Button
                    variant="primary"
                    onClick={onStartCamera}
                    leftIcon={<Camera className="h-4 w-4" />}
                  >
                    开启本地摄像头
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={onStartDemo}
                    leftIcon={<Sparkles className="h-4 w-4" />}
                  >
                    模拟演示模式
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Demo Mode Perturbation Slider & Presets */}
      {source === 'demo' && (
        <div className="rounded-2xl border border-indigo/25 bg-indigo-soft/45 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo">
              <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
              模拟姿态偏差控制（无需摄像头即可测试高低分与纠偏）
            </div>
            <Badge variant="indigo" size="sm">
              偏差度 {demoNoise}%
            </Badge>
          </div>

          <div className="mt-2.5 flex items-center gap-3">
            <span className="text-[11px] text-ink-muted shrink-0">标准</span>
            <input
              type="range"
              min={0}
              max={100}
              step={2}
              value={demoNoise}
              onChange={(e) => onDemoNoiseChange(Number(e.target.value))}
              aria-label="模拟姿态偏差度"
              className="h-2 w-full cursor-pointer accent-vermilion"
            />
            <span className="text-[11px] text-ink-muted shrink-0">大偏差</span>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-2">
            {DEMO_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onDemoNoiseChange(preset.noise)}
                className={cn(
                  'min-h-11 rounded-xl border px-3 py-1.5 text-left text-xs transition-colors cursor-pointer',
                  Math.abs(demoNoise - preset.noise) <= 5
                    ? 'border-vermilion bg-vermilion text-white'
                    : 'border-border bg-paper-elevated text-ink hover:border-vermilion/40',
                )}
              >
                <span className="font-medium">{preset.label}</span>
                <span className="ml-1.5 text-[10px] opacity-80">{preset.hint}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
