import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { Hand, Play, Square, Volume2, VolumeX, Wind } from 'lucide-react';
import { Badge, Button, cn } from '@/components/ui';
import { playToneCue } from '../audio/rhythmEngine';
import { ScoreBanner } from '../components/ScoreBanner';
import { WidgetShell } from '../components/WidgetShell';
import { useLabStore } from '../store';
import { scoreToStars, type WidgetRuntimeProps } from '../types';

type BreathPaceId = 'slow' | 'medium' | 'fast';
type BreathPhase = 'inhale' | 'hold' | 'exhale';

interface PaceSpec {
  id: BreathPaceId;
  label: string;
  cycleSec: number;
  desc: string;
}

const PACES: PaceSpec[] = [
  { id: 'slow', label: '慢板 · 8秒', cycleSec: 8, desc: '深沉绵长，适合古典身韵初学体悟' },
  { id: 'medium', label: '中板 · 6秒', cycleSec: 6, desc: '标准课堂提沉节拍（四拍提四拍沉）' },
  { id: 'fast', label: '行板 · 4.5秒', cycleSec: 4.5, desc: '轻快连贯，配合短句组合转换' },
];

const TOTAL_CYCLES = 4;

/**
 * Given normalized cycle progress u in [0, 1):
 * - [0.00, 0.44): 吸气 · 提 (rising smoothly 0 -> 1)
 * - [0.44, 0.56): 微悬 · 蓄势 (crest at 1)
 * - [0.56, 1.00): 呼气 · 沉 (falling smoothly 1 -> 0)
 */
function sampleBreathCurve(u: number): { height: number; phase: BreathPhase } {
  const x = ((u % 1) + 1) % 1;
  if (x < 0.44) {
    const t = x / 0.44;
    return {
      height: 0.5 - 0.5 * Math.cos(Math.PI * t),
      phase: 'inhale',
    };
  }
  if (x < 0.56) {
    return { height: 1, phase: 'hold' };
  }
  const t = (x - 0.56) / 0.44;
  return {
    height: 0.5 + 0.5 * Math.cos(Math.PI * t),
    phase: 'exhale',
  };
}

function buildWavePath(width: number, height: number): string {
  const padX = 16;
  const padY = 18;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;
  const pts: string[] = [];
  const samples = 96;
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const { height: h } = sampleBreathCurve(u);
    const x = padX + u * usableW;
    const y = padY + (1 - h) * usableH;
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

export function BreathTichenWidget({
  inline = false,
  config,
  onComplete,
}: WidgetRuntimeProps): ReactElement {
  const initialPace: BreathPaceId =
    config?.pace === 'slow' || config?.pace === 'fast' ? config.pace : 'medium';

  const [paceId, setPaceId] = useState<BreathPaceId>(initialPace);
  const [soundOn, setSoundOn] = useState(true);
  const [running, setRunning] = useState(false);
  const [holding, setHolding] = useState(false);

  const [cycleIndex, setCycleIndex] = useState(0);
  const [cycleU, setCycleU] = useState(0);
  const [breathHeight, setBreathHeight] = useState(0);
  const [phase, setPhase] = useState<BreathPhase>('exhale');
  const [liveSyncPct, setLiveSyncPct] = useState<number>(100);
  const [result, setResult] = useState<{
    score: number;
    inhaleSync: number;
    exhaleSync: number;
    xpEarned: number;
    isNewBest: boolean;
    feedback: string;
  } | null>(null);

  const holdingRef = useRef(false);
  const soundOnRef = useRef(soundOn);
  const prevPhaseRef = useRef<BreathPhase | null>(null);
  const rafRef = useRef<number | null>(null);
  const startMsRef = useRef<number>(0);
  const statsRef = useRef({
    inhaleTotal: 0,
    inhaleGood: 0,
    exhaleTotal: 0,
    exhaleGood: 0,
  });

  const recordResult = useLabStore((s) => s.recordResult);
  const pace = PACES.find((p) => p.id === paceId) ?? PACES[1];

  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);

  const stopSession = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setRunning(false);
    setHolding(false);
    holdingRef.current = false;
    prevPhaseRef.current = null;
  }, []);

  useEffect(() => stopSession, [stopSession]);

  const finishSession = useCallback(() => {
    stopSession();
    const st = statsRef.current;
    const inhaleSync = st.inhaleTotal > 0 ? Math.round((st.inhaleGood / st.inhaleTotal) * 100) : 0;
    const exhaleSync = st.exhaleTotal > 0 ? Math.round((st.exhaleGood / st.exhaleTotal) * 100) : 0;
    const score = Math.max(0, Math.min(100, Math.round(inhaleSync * 0.52 + exhaleSync * 0.48)));

    let feedback = '呼吸绵长沉稳，已较好掌握“吸气提、呼气沉”的身韵节律！';
    if (score < 60) {
      feedback = '记得在波形上升（「吸气·提」）时按住互动区，波形下降（「呼气·沉」）时松手放松，再练一次会顺很多！';
    } else if (inhaleSync + 15 < exhaleSync) {
      feedback = '呼气下沉很及时，吸气上提稍慢半拍；在波谷底部即可提前由丹田吸气引带。';
    } else if (exhaleSync + 15 < inhaleSync) {
      feedback = '提气饱满到位，呼气松沉略微偏晚；到达波峰微悬后顺势吐气，双肩彻底松沉。';
    } else if (score >= 90) {
      feedback = '提气如丝、沉气归丹田！你的气息转换极其均匀流畅，已有身韵之美。';
    }

    const { xpEarned, isNewBest } = recordResult('breath-tichen', score);
    if (soundOnRef.current) playToneCue('complete', 0.45);

    setResult({ score, inhaleSync, exhaleSync, xpEarned, isNewBest, feedback });
    onComplete?.({
      widgetId: 'breath-tichen',
      score,
      stars: scoreToStars(score),
      summary: `呼吸提沉同步率 ${score}%`,
    });
  }, [onComplete, recordResult, stopSession]);

  const startSession = useCallback(() => {
    stopSession();
    statsRef.current = { inhaleTotal: 0, inhaleGood: 0, exhaleTotal: 0, exhaleGood: 0 };
    startMsRef.current = performance.now();
    prevPhaseRef.current = null;
    setResult(null);
    setCycleIndex(0);
    setCycleU(0);
    setBreathHeight(0);
    setPhase('inhale');
    setLiveSyncPct(100);
    setRunning(true);

    const cycleMs = pace.cycleSec * 1000;
    const totalMs = cycleMs * TOTAL_CYCLES;

    const tick = (now: number) => {
      const elapsed = now - startMsRef.current;
      if (elapsed >= totalMs) {
        finishSession();
        return;
      }

      const curCycle = Math.floor(elapsed / cycleMs);
      const u = (elapsed % cycleMs) / cycleMs;
      const sample = sampleBreathCurve(u);

      if (sample.phase !== prevPhaseRef.current) {
        prevPhaseRef.current = sample.phase;
        if (soundOnRef.current) {
          playToneCue(sample.phase, 0.38);
        }
      }

      // Evaluate hold alignment with graceful 8% transition margin at turnarounds
      const isHold = holdingRef.current;
      if (sample.phase === 'inhale' && u > 0.05) {
        statsRef.current.inhaleTotal++;
        if (isHold) statsRef.current.inhaleGood++;
      } else if (sample.phase === 'exhale' && u > 0.62 && u < 0.96) {
        statsRef.current.exhaleTotal++;
        if (!isHold) statsRef.current.exhaleGood++;
      }

      const totalSamples = statsRef.current.inhaleTotal + statsRef.current.exhaleTotal;
      const goodSamples = statsRef.current.inhaleGood + statsRef.current.exhaleGood;
      if (totalSamples > 10) {
        setLiveSyncPct(Math.round((goodSamples / totalSamples) * 100));
      }

      setCycleIndex(curCycle);
      setCycleU(u);
      setBreathHeight(sample.height);
      setPhase(sample.phase);

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [finishSession, pace.cycleSec, stopSession]);

  const setPressState = useCallback((pressed: boolean) => {
    holdingRef.current = pressed;
    setHolding(pressed);
  }, []);

  // Keyboard Space hold support
  useEffect(() => {
    if (!running) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        setPressState(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setPressState(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [running, setPressState]);

  const wavePath = buildWavePath(360, 150);
  const dotX = 16 + cycleU * (360 - 32);
  const dotY = 18 + (1 - breathHeight) * (150 - 36);

  // Side-profile spine interpolation (0 = 沉 grounded curved, 1 = 提 elongated uplifted)
  const h = running ? breathHeight : holding ? 1 : 0.25;
  const pelvisY = 166 + (1 - h) * 6;
  const chestX = 88 + (1 - h) * 7;
  const chestY = 104 + (1 - h) * 13;
  const headX = 92 + (1 - h) * 8;
  const headY = 58 + (1 - h) * 17;
  const qiOrbY = 152 - h * 46;

  const isSyncedNow =
    !running ||
    phase === 'hold' ||
    (phase === 'inhale' && holding) ||
    (phase === 'exhale' && !holding);

  return (
    <WidgetShell
      widgetId="breath-tichen"
      inline={inline}
      headerRight={
        <button
          type="button"
          onClick={() => setSoundOn((s) => !s)}
          aria-label={soundOn ? '关闭编钟音律提示' : '开启编钟音律提示'}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-paper-elevated text-ink-muted hover:text-ink cursor-pointer"
        >
          {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      }
    >
      <div className="space-y-4">
        {/* Pace selector */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl bg-paper-subtle p-1">
            {PACES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  stopSession();
                  setPaceId(p.id);
                  setResult(null);
                }}
                className={cn(
                  'min-h-11 rounded-lg px-3 text-xs font-medium transition-all cursor-pointer',
                  paceId === p.id
                    ? 'bg-paper-elevated text-vermilion shadow-xs'
                    : 'text-ink-muted hover:text-ink',
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-ink-muted">{pace.desc}</span>
        </div>

        {/* Dual Visualizer: Side-profile Spine Silhouette + Breathing Wave */}
        <div className="grid gap-3 rounded-2xl border border-border bg-paper p-4 sm:grid-cols-[180px_1fr] sm:items-center">
          {/* Side-profile Dancer Spine Silhouette */}
          <div className="flex flex-col items-center">
            <svg
              viewBox="0 0 180 205"
              className="h-48 w-44 select-none"
              role="img"
              aria-label="古典身韵提沉侧面脊柱动律示意图"
            >
              {/* Soft ink aura */}
              <ellipse
                cx="90"
                cy="184"
                rx="46"
                ry="8"
                className="fill-ink/8"
              />
              {/* Seated cross-legged base (盘坐提沉) */}
              <path
                d={`M54 180 Q90 ${pelvisY + 14} 126 180 Q114 166 90 ${pelvisY} Q66 166 54 180 Z`}
                className="fill-indigo/20 stroke-indigo"
                strokeWidth="2"
              />
              {/* Spine curve: Pelvis -> Lumbar -> Chest -> Neck */}
              <path
                d={`M84 ${pelvisY} Q${74 + h * 10} ${(pelvisY + chestY) / 2} ${chestX} ${chestY} L${headX - 2} ${headY + 15}`}
                fill="none"
                className="stroke-ink"
                strokeWidth="5"
                strokeLinecap="round"
              />
              {/* Subtle shoulder / arm drape resting on knees */}
              <path
                d={`M${chestX + 2} ${chestY + 6} Q${chestX + 24} ${chestY + 34} 118 172`}
                fill="none"
                className="stroke-ink-muted"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              {/* Head & Gaze vector */}
              <circle
                cx={headX}
                cy={headY}
                r="14"
                className="fill-paper-elevated stroke-ink"
                strokeWidth="2.5"
              />
              {/* Gaze line: tilts gently down on 沉, slightly up on 提 */}
              <line
                x1={headX + 14}
                y1={headY}
                x2={headX + 46}
                y2={headY + (1 - h) * 18 - 8}
                className="stroke-gold"
                strokeWidth="1.6"
                strokeDasharray="3 3"
              />
              {/* Rising/Sinking Qi Energy Orb */}
              <circle
                cx={chestX - 2}
                cy={qiOrbY}
                r={7 + h * 3}
                className={cn(
                  'transition-colors',
                  phase === 'inhale'
                    ? 'fill-vermilion/30 stroke-vermilion'
                    : phase === 'hold'
                      ? 'fill-gold/35 stroke-gold'
                      : 'fill-indigo/30 stroke-indigo',
                )}
                strokeWidth="2"
              />
              <circle
                cx={chestX - 2}
                cy={qiOrbY}
                r="3.2"
                className={
                  phase === 'inhale'
                    ? 'fill-vermilion'
                    : phase === 'hold'
                      ? 'fill-gold'
                      : 'fill-indigo'
                }
              />

              {/* Labels */}
              <text x="18" y="64" className="fill-vermilion font-serif text-[11px] font-semibold">
                提 · 吸气
              </text>
              <text x="18" y="164" className="fill-indigo font-serif text-[11px] font-semibold">
                沉 · 呼气
              </text>
            </svg>

            <Badge
              variant={phase === 'inhale' ? 'vermilion' : phase === 'hold' ? 'gold' : 'indigo'}
              size="md"
            >
              {running
                ? phase === 'inhale'
                  ? '吸气 · 提（由丹田提至胸腔）'
                  : phase === 'hold'
                    ? '微悬 · 蓄势（头顶虚领）'
                    : '呼气 · 沉（松肩归丹田）'
                : '盘坐预备 · 松肩沉气'}
            </Badge>
          </div>

          {/* Continuous Breathing Wave */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <Wind className="h-4 w-4 text-jade" aria-hidden="true" />
                <span className="font-medium text-ink">
                  {running ? `第 ${cycleIndex + 1} / ${TOTAL_CYCLES} 轮呼吸` : '4 轮完整提沉呼吸'}
                </span>
              </div>
              {running && (
                <Badge variant={isSyncedNow ? 'jade' : 'vermilion'} size="md">
                  同步率 {liveSyncPct}%
                </Badge>
              )}
            </div>

            <div className="rounded-xl border border-border/80 bg-paper-subtle/60 p-2">
              <svg viewBox="0 0 360 150" className="h-36 w-full select-none">
                {/* Phase background zones */}
                <rect x="16" y="12" width="144" height="126" rx="8" className="fill-vermilion/6" />
                <rect x="160" y="12" width="40" height="126" rx="4" className="fill-gold/8" />
                <rect x="200" y="12" width="144" height="126" rx="8" className="fill-indigo/6" />

                <text x="88" y="132" textAnchor="middle" className="fill-vermilion text-[10px] font-medium">
                  按住 · 吸气提
                </text>
                <text x="180" y="132" textAnchor="middle" className="fill-gold text-[10px] font-medium">
                  微悬
                </text>
                <text x="272" y="132" textAnchor="middle" className="fill-indigo text-[10px] font-medium">
                  松开 · 呼气沉
                </text>

                {/* Breath curve */}
                <path
                  d={wavePath}
                  fill="none"
                  className="stroke-ink/45"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                {/* Moving breath cursor */}
                {running && (
                  <>
                    <circle
                      cx={dotX}
                      cy={dotY}
                      r="12"
                      className={cn(
                        isSyncedNow ? 'fill-jade/25' : 'fill-vermilion/25',
                      )}
                    />
                    <circle
                      cx={dotX}
                      cy={dotY}
                      r="6"
                      className={cn(
                        'stroke-paper-elevated',
                        isSyncedNow ? 'fill-jade' : 'fill-vermilion',
                      )}
                      strokeWidth="2"
                    />
                  </>
                )}
              </svg>
            </div>

            <p className="text-xs leading-relaxed text-ink-muted">
              要领：<strong>“提”</strong>不是耸肩抬头，而是吸气时从腰椎底节逐节向上舒展；<strong>“沉”</strong>不是驼背泄气，而是呼气时将气息安稳沉落至下腹丹田。
            </p>
          </div>
        </div>

        {/* Start + Hold-to-Follow Touch Pad */}
        <div className="grid gap-3 sm:grid-cols-[1fr_1.6fr]">
          <Button
            variant={running ? 'outline' : 'primary'}
            size="lg"
            fullWidth
            onClick={running ? stopSession : startSession}
            leftIcon={running ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          >
            {running ? '结束本次呼吸引导' : '开始 4 轮提沉跟练'}
          </Button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              setPressState(true);
            }}
            onPointerUp={() => setPressState(false)}
            onPointerCancel={() => setPressState(false)}
            onLostPointerCapture={() => setPressState(false)}
            style={{ touchAction: 'none' }}
            className={cn(
              'flex min-h-[88px] w-full flex-col items-center justify-center rounded-2xl border-2 px-4 py-3 transition-all select-none cursor-pointer',
              holding
                ? 'scale-[0.99] border-vermilion bg-vermilion text-white shadow-md'
                : 'border-border bg-paper-subtle/75 text-ink hover:border-vermilion/45',
            )}
          >
            <Hand className={cn('h-5 w-5', holding ? 'text-white' : 'text-vermilion')} aria-hidden="true" />
            <span className="mt-1 font-serif text-base font-semibold">
              {holding ? '正在吸气 · 提（保持按住）' : '按住同步「吸气·提」 / 松开「呼气·沉」'}
            </span>
            <span className={cn('mt-0.5 text-[11px]', holding ? 'text-white/85' : 'text-ink-muted')}>
              支持触屏长按或电脑按住空格键 Space
            </span>
          </button>
        </div>

        {result && (
          <ScoreBanner
            score={result.score}
            xpEarned={result.xpEarned}
            isNewBest={result.isNewBest}
            feedback={result.feedback}
            onRetry={startSession}
            metrics={[
              { label: '综合同步率', value: `${result.score}%` },
              { label: '吸气提气', value: `${result.inhaleSync}%` },
              { label: '呼气松沉', value: `${result.exhaleSync}%` },
              { label: '呼吸节律', value: pace.label },
            ]}
          />
        )}
      </div>
    </WidgetShell>
  );
}
