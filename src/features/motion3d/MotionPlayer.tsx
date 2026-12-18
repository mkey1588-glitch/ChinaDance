import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { Link } from 'react-router';
import {
  Compass,
  FlipHorizontal2,
  Maximize2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import type { Motion } from '@/core/types';
import { getMotion } from '@/content/motions';
import { useTheme } from '@/app/theme';
import { Badge, cn } from '@/components/ui';
import {
  HAND_SHAPE_LABELS,
  getActiveCue,
  samplePose,
} from './kinematics';
import { getBeatsPerBar } from './audio/metronome';
import { PoseFigure } from './PoseFigure';
import type { CameraViewPreset } from './scene/AvatarCanvas';

// Strictly isolate Three.js / React Three Fiber in a lazy-loaded async chunk
const LazyAvatarCanvas = lazy(() => import('./scene/AvatarCanvas'));

export type { CameraViewPreset };

export interface MotionPlayerProps {
  motionId: string;
  /** Optional inline Motion data (e.g., MotionStudio live preview). Overrides registry lookup. */
  motion?: Motion;
  initialView?: CameraViewPreset;
  compact?: boolean;
  autoPlay?: boolean;
  mirror?: boolean;
  onMirrorChange?: (mirror: boolean) => void;
  /** Externally controlled beat time (pauses internal clock advancement). */
  controlledTime?: number;
  /** Imperative seek signal (updates beat once without locking playback). */
  seekTo?: { beat: number; seq: number };
  initialTime?: number;
  playing?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  showCompass?: boolean;
  showRibbons?: boolean;
  showExpandLink?: boolean;
  className?: string;
  onBeatChange?: (beat: number) => void;
}

const SPEED_OPTIONS = [0.25, 0.5, 0.75, 1, 1.25, 1.5] as const;

const VIEW_LABELS: Array<{ id: CameraViewPreset; label: string; short: string }> = [
  { id: 'front', label: '正面', short: '正' },
  { id: 'side', label: '侧面', short: '侧' },
  { id: 'back', label: '背面', short: '背' },
  { id: 'top', label: '俯视', short: '俯' },
];

const RIBBON_DEFAULT_CATEGORIES = new Set<Motion['category']>([
  'shenyun',
  'hantang',
  'dunhuang',
]);

export function MotionPlayer({
  motionId,
  motion: motionProp,
  initialView = 'front',
  compact = false,
  autoPlay = true,
  mirror: mirrorProp,
  onMirrorChange,
  controlledTime,
  seekTo,
  initialTime = 0,
  playing: playingProp,
  onPlayingChange,
  showCompass: initialCompass,
  showRibbons: initialRibbons,
  showExpandLink = false,
  className,
  onBeatChange,
}: MotionPlayerProps): ReactElement {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const motion = motionProp ?? getMotion(motionId);

  const [internalPlaying, setInternalPlaying] = useState(autoPlay);
  const playing = playingProp !== undefined ? playingProp : internalPlaying;

  const setPlaying = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const resolved = typeof next === 'function' ? next(playing) : next;
      if (playingProp === undefined) {
        setInternalPlaying(resolved);
      }
      onPlayingChange?.(resolved);
    },
    [playing, playingProp, onPlayingChange],
  );

  const [internalMirror, setInternalMirror] = useState(mirrorProp ?? false);
  const mirror = mirrorProp !== undefined ? mirrorProp : internalMirror;
  const toggleMirror = useCallback(() => {
    const next = !mirror;
    if (mirrorProp === undefined) setInternalMirror(next);
    onMirrorChange?.(next);
  }, [mirror, mirrorProp, onMirrorChange]);

  const [speed, setSpeed] = useState<number>(1);
  const [viewPreset, setViewPreset] = useState<CameraViewPreset>(initialView);
  const [presetVersion, setPresetVersion] = useState(0);
  const [showCompass, setShowCompass] = useState<boolean>(
    initialCompass ?? !compact,
  );
  const [showRibbons, setShowRibbons] = useState<boolean>(
    initialRibbons ?? (motion ? RIBBON_DEFAULT_CATEGORIES.has(motion.category) : false),
  );
  const [metronome, setMetronome] = useState(false);

  // A-B loop state
  const [loopA, setLoopA] = useState<number | null>(null);
  const [loopB, setLoopB] = useState<number | null>(null);

  const timeRef = useRef<number>(controlledTime ?? initialTime);
  const [displayBeat, setDisplayBeat] = useState<number>(controlledTime ?? initialTime);

  // Reset playback state when switching to a different motionId
  useEffect(() => {
    if (controlledTime === undefined) {
      timeRef.current = initialTime;
      setDisplayBeat(initialTime);
    }
    setLoopA(null);
    setLoopB(null);
  }, [motionId, initialTime, controlledTime]);

  useEffect(() => {
    if (controlledTime !== undefined) {
      timeRef.current = controlledTime;
      setDisplayBeat(controlledTime);
    }
  }, [controlledTime]);

  useEffect(() => {
    if (seekTo !== undefined) {
      timeRef.current = seekTo.beat;
      setDisplayBeat(seekTo.beat);
    }
  }, [seekTo]);

  useEffect(() => {
    setViewPreset(initialView);
    setPresetVersion((v) => v + 1);
  }, [initialView]);

  const handleTimeReport = useCallback(
    (tBeats: number) => {
      setDisplayBeat(tBeats);
      onBeatChange?.(tBeats);
    },
    [onBeatChange],
  );

  const handleFinishedOnce = useCallback(() => {
    setPlaying(false);
  }, [setPlaying]);

  const handleSeek = useCallback(
    (nextBeat: number) => {
      timeRef.current = nextBeat;
      setDisplayBeat(nextBeat);
      onBeatChange?.(nextBeat);
    },
    [onBeatChange],
  );

  const handleCycleAB = useCallback(() => {
    const cur = Number(timeRef.current.toFixed(2));
    if (loopA === null) {
      setLoopA(cur);
      setLoopB(null);
    } else if (loopB === null) {
      if (cur > loopA + 0.15) {
        setLoopB(cur);
      } else if (cur < loopA - 0.15) {
        setLoopB(loopA);
        setLoopA(cur);
      } else {
        setLoopA(null);
        setLoopB(null);
      }
    } else {
      setLoopA(null);
      setLoopB(null);
    }
  }, [loopA, loopB]);

  const handleCycleSpeed = useCallback(() => {
    setSpeed((prev) => {
      const idx = SPEED_OPTIONS.indexOf(prev as (typeof SPEED_OPTIONS)[number]);
      return SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    });
  }, []);

  const handleSelectView = useCallback((next: CameraViewPreset) => {
    setViewPreset(next);
    setPresetVersion((v) => v + 1);
  }, []);

  const activeCue = useMemo(
    () => (motion ? getActiveCue(motion, displayBeat) : undefined),
    [motion, displayBeat],
  );

  const currentHands = useMemo(() => {
    if (!motion) return null;
    const s = samplePose(motion, displayBeat);
    return mirror ? { l: s.hands.r, r: s.hands.l } : s.hands;
  }, [motion, displayBeat, mirror]);

  if (!motion) {
    return (
      <div
        className={cn(
          'flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-paper-elevated p-6 text-center',
          className,
        )}
      >
        <div className="wy-seal h-10 w-10 rounded-xl text-sm font-bold">舞</div>
        <div>
          <p className="font-serif text-base font-semibold text-ink">暂未找到动作数据</p>
          <p className="mt-1 text-xs text-ink-muted">
            动作编号 <code className="rounded bg-paper-subtle px-1.5 py-0.5">{motionId}</code> 尚未收录或正在同步。
          </p>
        </div>
      </div>
    );
  }

  const totalBeats = Math.max(motion.beats, 1);
  const beatsPerBar = getBeatsPerBar(motion.meter);
  const currentBeatIndex = Math.floor(Math.max(0, displayBeat)) % beatsPerBar;
  const abActive = loopA !== null && loopB !== null && loopB > loopA;
  const hasNonNaturalHand =
    currentHands && (currentHands.l !== 'natural' || currentHands.r !== 'natural');

  const svgFallback = (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-paper-subtle/60 p-4 text-center">
      <PoseFigure
        motionId={motion.id}
        motion={motion}
        t={displayBeat}
        mirror={mirror}
        view={viewPreset === 'top' ? 'three-quarter' : viewPreset}
        size={compact ? 140 : 185}
      />
      <p className="text-[11px] text-ink-muted">2D 姿态降级视图（WebGL 不可用）</p>
    </div>
  );

  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-border bg-paper-elevated shadow-xs',
        className,
      )}
    >
      {/* 3D Viewport Container */}
      <div
        className={cn(
          'relative w-full select-none bg-paper-subtle',
          compact ? 'h-[260px] sm:h-[300px]' : 'h-[340px] sm:h-[420px] lg:h-[460px]',
        )}
      >
        <Suspense
          fallback={
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink-muted">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-vermilion/25 border-t-vermilion" />
              <span className="font-serif text-xs tracking-wider">3D 舞者载入中…</span>
            </div>
          }
        >
          <LazyAvatarCanvas
            motion={motion}
            playing={playing}
            speed={speed}
            mirror={mirror}
            viewPreset={viewPreset}
            presetVersion={presetVersion}
            showCompass={showCompass}
            showRibbons={showRibbons}
            loopA={loopA}
            loopB={loopB}
            metronome={metronome}
            controlledTime={controlledTime}
            timeRef={timeRef}
            isDark={isDark}
            onTimeReport={handleTimeReport}
            onFinishedOnce={handleFinishedOnce}
            fallback={svgFallback}
          />
        </Suspense>

        {/* Top-Left Status Badges */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex max-w-[55%] flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-paper-elevated/88 px-2.5 py-1 font-serif text-xs font-semibold text-ink shadow-xs backdrop-blur-xs border border-border">
            {motion.name}
          </span>
          {mirror && (
            <Badge variant="vermilion" size="sm" className="backdrop-blur-xs">
              镜面
            </Badge>
          )}
          {!compact && hasNonNaturalHand && currentHands && (
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-paper-elevated/85 px-2 py-0.5 text-[11px] text-ink-muted border border-border backdrop-blur-xs">
              左:{HAND_SHAPE_LABELS[currentHands.l]} · 右:{HAND_SHAPE_LABELS[currentHands.r]}
            </span>
          )}
        </div>

        {/* Top-Right Camera Presets + Expand Link */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
          <div
            role="group"
            aria-label="镜头视角预设"
            className="flex items-center rounded-xl border border-border bg-paper-elevated/88 p-0.5 shadow-xs backdrop-blur-xs"
          >
            {VIEW_LABELS.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => handleSelectView(v.id)}
                className={cn(
                  'min-h-8 min-w-8 rounded-lg px-2 text-[11px] font-medium transition-colors cursor-pointer',
                  viewPreset === v.id
                    ? 'bg-vermilion text-white'
                    : 'text-ink-muted hover:text-ink hover:bg-paper-subtle/70',
                )}
              >
                <span className="sm:hidden">{v.short}</span>
                <span className="hidden sm:inline">{v.label}</span>
              </button>
            ))}
          </div>

          {showExpandLink && (
            <Link
              to={`/motion/${motion.id}`}
              aria-label={`全屏查看 ${motion.name}`}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-paper-elevated/88 text-ink-muted hover:text-ink shadow-xs backdrop-blur-xs"
            >
              <Maximize2 className="h-4 w-4" />
            </Link>
          )}
        </div>

        {/* Bottom Overlay: Synchronized 口令 / Cue Caption + Beat Dots */}
        <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex items-end justify-between gap-2">
          {activeCue ? (
            <div className="max-w-[78%] rounded-xl border border-border bg-paper-elevated/90 px-3 py-1.5 shadow-xs backdrop-blur-xs">
              <p className="text-xs sm:text-sm font-medium text-ink leading-snug">
                <span className="mr-1.5 font-serif text-vermilion">口令</span>
                {activeCue.text}
              </p>
            </div>
          ) : (
            <div />
          )}

          {/* Rhythm bar beat pulse indicator */}
          <div className="flex items-center gap-1 rounded-full border border-border bg-paper-elevated/90 px-2.5 py-1.5 shadow-xs backdrop-blur-xs">
            {Array.from({ length: beatsPerBar }, (_, i) => (
              <span
                key={i}
                className={cn(
                  'h-2 w-2 rounded-full transition-transform duration-150',
                  i === currentBeatIndex
                    ? i === 0
                      ? 'scale-125 bg-vermilion'
                      : 'scale-110 bg-indigo'
                    : 'bg-ink/20',
                )}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Control Dock */}
      <div className={cn('border-t border-border bg-paper-elevated', compact ? 'p-2.5' : 'p-3.5')}>
        {/* Timeline Scrubber with Keyframe Markers & A-B Loop Range */}
        <div className="mb-2.5 flex items-center gap-2.5">
          <span className="min-w-[68px] font-mono text-[11px] text-ink-muted tabular-nums">
            {displayBeat.toFixed(1)} / {totalBeats} 拍
          </span>

          <div className="relative flex flex-1 items-center py-1.5">
            {/* Base track */}
            <div className="pointer-events-none relative h-1.5 w-full rounded-full bg-paper-subtle">
              {/* Progress fill */}
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-vermilion/80"
                style={{ width: `${Math.min(100, Math.max(0, (displayBeat / totalBeats) * 100))}%` }}
              />
              {/* A-B Loop band */}
              {abActive && loopA !== null && loopB !== null && (
                <div
                  className="absolute -inset-y-0.5 rounded-full bg-gold/45 border border-gold"
                  style={{
                    left: `${(loopA / totalBeats) * 100}%`,
                    width: `${((loopB - loopA) / totalBeats) * 100}%`,
                  }}
                />
              )}
              {/* Keyframe tick dots */}
              {motion.keys.map((k, idx) => (
                <span
                  key={`${k.t}-${idx}`}
                  className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[1px] bg-indigo/75"
                  style={{ left: `${Math.min(100, (k.t / totalBeats) * 100)}%` }}
                />
              ))}
            </div>

            <input
              type="range"
              aria-label="动作节拍进度"
              min={0}
              max={totalBeats}
              step={0.05}
              value={Math.min(totalBeats, Math.max(0, displayBeat))}
              onChange={(e) => handleSeek(parseFloat(e.target.value))}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>

          <span className="hidden sm:inline-block font-mono text-[11px] text-ink-faint tabular-nums">
            {motion.meter} · {Math.round(motion.bpm * speed)} BPM
          </span>
        </div>

        {/* Transport & Tool Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          {/* Left: Play/Pause, Reset, Speed */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (!playing && !motion.loop && displayBeat >= totalBeats - 0.05) {
                  handleSeek(0);
                }
                setPlaying((p) => !p);
              }}
              aria-label={playing ? '暂停播放' : '开始播放'}
              className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-xl bg-vermilion px-3 text-xs font-medium text-white shadow-xs transition-all hover:brightness-110 active:brightness-95 cursor-pointer"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {!compact && <span>{playing ? '暂停' : '播放'}</span>}
            </button>

            <button
              type="button"
              onClick={() => handleSeek(abActive && loopA !== null ? loopA : 0)}
              aria-label="回到起始拍"
              title="回到起始拍"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-paper-elevated text-ink-muted hover:bg-paper-subtle hover:text-ink cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleCycleSpeed}
              aria-label="切换播放速度"
              title="切换倍速 (0.25x–1.5x)"
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-border bg-paper-elevated px-2.5 font-mono text-xs font-medium text-ink hover:bg-paper-subtle cursor-pointer tabular-nums"
            >
              {speed}x
            </button>
          </div>

          {/* Right: A-B Loop, Mirror, Metronome, 8-Point Compass, Water Sleeves */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleCycleAB}
              aria-label="A-B 片段循环"
              title={
                abActive
                  ? `循环 ${loopA?.toFixed(1)}–${loopB?.toFixed(1)} 拍（点击清除）`
                  : loopA !== null
                    ? `已设起点 A=${loopA.toFixed(1)}，再点设终点 B`
                    : '点击设置 A-B 循环起点'
              }
              className={cn(
                'inline-flex min-h-10 items-center gap-1 rounded-xl border px-2.5 text-xs font-medium transition-colors cursor-pointer',
                abActive
                  ? 'border-gold bg-gold-soft text-gold'
                  : loopA !== null
                    ? 'border-vermilion/60 bg-vermilion-soft text-vermilion'
                    : 'border-border bg-paper-elevated text-ink-muted hover:bg-paper-subtle hover:text-ink',
              )}
            >
              <Repeat className="h-3.5 w-3.5" />
              <span>
                {abActive
                  ? `${loopA?.toFixed(0)}–${loopB?.toFixed(0)}`
                  : loopA !== null
                    ? `A:${loopA.toFixed(0)}`
                    : 'A-B'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleMirror}
              aria-label="镜面翻转"
              aria-pressed={mirror}
              title="镜面示范（面对屏幕跟练）"
              className={cn(
                'inline-flex min-h-10 items-center gap-1 rounded-xl border px-2.5 text-xs font-medium transition-colors cursor-pointer',
                mirror
                  ? 'border-vermilion/60 bg-vermilion-soft text-vermilion'
                  : 'border-border bg-paper-elevated text-ink-muted hover:bg-paper-subtle hover:text-ink',
              )}
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
              <span>镜面</span>
            </button>

            <button
              type="button"
              onClick={() => setMetronome((m) => !m)}
              aria-label="节拍器开关"
              aria-pressed={metronome}
              title="节拍器提示音"
              className={cn(
                'inline-flex min-h-10 items-center gap-1 rounded-xl border px-2.5 text-xs font-medium transition-colors cursor-pointer',
                metronome
                  ? 'border-indigo/60 bg-indigo-soft text-indigo'
                  : 'border-border bg-paper-elevated text-ink-muted hover:bg-paper-subtle hover:text-ink',
              )}
            >
              {metronome ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              {!compact && <span>节拍</span>}
            </button>

            <button
              type="button"
              onClick={() => setShowCompass((c) => !c)}
              aria-label="八方位点地面开关"
              aria-pressed={showCompass}
              title="显示/隐藏中国舞 8 方位点（1点–8点）"
              className={cn(
                'inline-flex min-h-10 items-center gap-1 rounded-xl border px-2.5 text-xs font-medium transition-colors cursor-pointer',
                showCompass
                  ? 'border-indigo/60 bg-indigo-soft text-indigo'
                  : 'border-border bg-paper-elevated text-ink-muted hover:bg-paper-subtle hover:text-ink',
              )}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>方位</span>
            </button>

            {!compact && (
              <button
                type="button"
                onClick={() => setShowRibbons((r) => !r)}
                aria-label="水袖飘带开关"
                aria-pressed={showRibbons}
                title="显示/隐藏水袖动势轨迹"
                className={cn(
                  'inline-flex min-h-10 items-center gap-1 rounded-xl border px-2.5 text-xs font-medium transition-colors cursor-pointer',
                  showRibbons
                    ? 'border-gold bg-gold-soft text-gold'
                    : 'border-border bg-paper-elevated text-ink-muted hover:bg-paper-subtle hover:text-ink',
                )}
              >
                <Wind className="h-3.5 w-3.5" />
                <span>水袖</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
