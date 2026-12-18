import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { Drum, Play, RotateCcw, Square, Volume2, VolumeX } from 'lucide-react';
import { Badge, Button, cn } from '@/components/ui';
import {
  DANCE_RHYTHM_PATTERNS,
  RhythmEngine,
  createMeterSteps,
  evaluateTapTiming,
  findNearestStepDeltaMs,
  getBeatsPerBar,
  getPatternById,
  playToneCue,
  type BeatAccent,
  type BeatEvent,
  type Meter,
  type PercussionVoice,
  type RhythmPattern,
  type TapJudgment,
} from '../audio/rhythmEngine';
import { ScoreBanner } from '../components/ScoreBanner';
import { WidgetShell } from '../components/WidgetShell';
import { useLabStore } from '../store';
import { scoreToStars, type WidgetRuntimeProps } from '../types';

type LabMode = 'challenge' | 'practice';

interface ScheduledMarker {
  id: number;
  timeMs: number;
  accent: BeatAccent;
  label: string;
  isCountIn: boolean;
  hit?: 'perfect' | 'great' | 'good' | 'miss';
}

interface ChallengeSummary {
  score: number;
  accuracyPct: number;
  maxCombo: number;
  perfectCount: number;
  avgDeltaMs: number;
  xpEarned: number;
  isNewBest: boolean;
  feedback: string;
}

const VOICE_OPTIONS: { id: PercussionVoice; label: string }[] = [
  { id: 'woodblock', label: '梆子' },
  { id: 'drum', label: '堂鼓' },
  { id: 'handdrum', label: '手鼓' },
  { id: 'chime', label: '编钟' },
];

const METER_OPTIONS: Meter[] = ['2/4', '3/4', '4/4', '6/8', '12/8'];
const CHALLENGE_BARS = 4; // 4 scored bars after 1 count-in bar
const HIGHWAY_WINDOW_MS = 2200; // visible lookahead on visual beat highway

export function RhythmTapWidget({
  inline = false,
  config,
  onComplete,
}: WidgetRuntimeProps): ReactElement {
  const initialPattern = useMemo(
    () => getPatternById(typeof config?.patternId === 'string' ? config.patternId : undefined),
    [config?.patternId],
  );

  const [mode, setMode] = useState<LabMode>(
    config?.mode === 'practice' ? 'practice' : 'challenge',
  );
  const [selectedPattern, setSelectedPattern] = useState<RhythmPattern>(initialPattern);
  const [meter, setMeter] = useState<Meter>(
    config?.meter === '2/4' ||
      config?.meter === '3/4' ||
      config?.meter === '4/4' ||
      config?.meter === '6/8' ||
      config?.meter === '12/8'
      ? config.meter
      : initialPattern.meter,
  );
  const [bpm, setBpm] = useState<number>(
    typeof config?.bpm === 'number' ? config.bpm : initialPattern.defaultBpm,
  );
  const [voice, setVoice] = useState<PercussionVoice>(initialPattern.voice);
  const [muted, setMuted] = useState(false);
  const [running, setRunning] = useState(false);

  const [currentBeatInBar, setCurrentBeatInBar] = useState<number>(0);
  const [countInRemaining, setCountInRemaining] = useState<number>(0);
  const [scoredProgress, setScoredProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  });
  const [combo, setCombo] = useState(0);
  const [lastJudgment, setLastJudgment] = useState<TapJudgment | null>(null);
  const [ripples, setRipples] = useState<number[]>([]);
  const [summary, setSummary] = useState<ChallengeSummary | null>(null);
  const [renderMarkers, setRenderMarkers] = useState<
    { id: number; pct: number; accent: BeatAccent; label: string; isCountIn: boolean; hit?: string }[]
  >([]);

  const engineRef = useRef<RhythmEngine | null>(null);
  const markersRef = useRef<ScheduledMarker[]>([]);
  const usedMarkerIdsRef = useRef<Set<number>>(new Set());
  const tapResultsRef = useRef<TapJudgment[]>([]);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const totalTargetStepsRef = useRef(0);
  const challengeEndMsRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const recordResult = useLabStore((s) => s.recordResult);

  // Initialize RhythmEngine once
  useEffect(() => {
    const engine = new RhythmEngine({
      meter: initialPattern.meter,
      bpm: initialPattern.defaultBpm,
      voice: initialPattern.voice,
      steps: initialPattern.steps,
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [initialPattern]);

  const stopSession = useCallback(() => {
    engineRef.current?.stop();
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setRunning(false);
    setCountInRemaining(0);
    setCurrentBeatInBar(0);
    setRenderMarkers([]);
  }, []);

  const finishChallenge = useCallback(() => {
    stopSession();
    const targets = Math.max(1, totalTargetStepsRef.current);
    const results = tapResultsRef.current;
    const hitPoints = results.reduce((sum, r) => sum + r.score, 0);
    const rawAccuracy = Math.min(100, Math.round(hitPoints / targets));
    const perfectCount = results.filter((r) => r.rating === 'perfect').length;
    const comboBonus = Math.min(10, Math.round((maxComboRef.current / targets) * 10));
    const finalScore = Math.min(100, Math.round(rawAccuracy * 0.92 + comboBonus));

    const validDeltas = results.filter((r) => r.rating !== 'miss').map((r) => r.deltaMs);
    const avgDeltaMs =
      validDeltas.length > 0
        ? Math.round(validDeltas.reduce((a, b) => a + b, 0) / validDeltas.length)
        : 0;

    let feedback = '整体节拍感很好！可以尝试提高 10 BPM 或切换到切分舞种挑战。';
    if (finalScore < 60) {
      feedback = '别急，先切到「自由听拍」模式用脚尖轻点正拍，熟悉强弱规律后再来闯关。';
    } else if (Math.abs(avgDeltaMs) > 45) {
      feedback =
        avgDeltaMs < 0
          ? `你整体略偏赶拍（平均早约 ${Math.abs(avgDeltaMs)}ms），试着听清重音落稳后再击打。`
          : `你整体略偏拖拍（平均晚约 ${avgDeltaMs}ms），提前半拍呼吸起势能更贴合鼓点。`;
    } else if (finalScore >= 90) {
      feedback = '鼓点咬合极为精准，强弱切分收放自如，已具备出色的舞台律动感！';
    }

    const { xpEarned, isNewBest } = recordResult('rhythm-tap', finalScore, {
      detailKey: selectedPattern.id,
    });
    playToneCue('complete', muted ? 0 : 0.45);

    const nextSummary: ChallengeSummary = {
      score: finalScore,
      accuracyPct: rawAccuracy,
      maxCombo: maxComboRef.current,
      perfectCount,
      avgDeltaMs,
      xpEarned,
      isNewBest,
      feedback,
    };
    setSummary(nextSummary);

    onComplete?.({
      widgetId: 'rhythm-tap',
      score: finalScore,
      stars: scoreToStars(finalScore),
      summary: feedback,
      detailKey: selectedPattern.id,
    });
  }, [muted, onComplete, recordResult, selectedPattern.id, stopSession]);

  const startSession = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    stopSession();

    markersRef.current = [];
    usedMarkerIdsRef.current = new Set();
    tapResultsRef.current = [];
    comboRef.current = 0;
    maxComboRef.current = 0;
    challengeEndMsRef.current = null;

    const stepsPerBar = engine.getSteps().length;
    totalTargetStepsRef.current = stepsPerBar * CHALLENGE_BARS;

    setSummary(null);
    setCombo(0);
    setLastJudgment(null);
    setScoredProgress({ done: 0, total: stepsPerBar * CHALLENGE_BARS });
    setCountInRemaining(mode === 'challenge' ? getBeatsPerBar(meter) : 0);

    engine.setBpm(bpm);
    engine.setVoice(voice);
    engine.setMuted(muted);

    const unsub = engine.onBeat((ev: BeatEvent) => {
      setCurrentBeatInBar(ev.beatInBar);
      const isCountIn = mode === 'challenge' && ev.barIndex === 0;

      if (mode === 'challenge') {
        if (isCountIn) {
          setCountInRemaining(Math.max(1, getBeatsPerBar(meter) - Math.floor(ev.offsetBeat)));
        } else {
          setCountInRemaining(0);
        }

        // Stop scheduling new targets after 1 count-in bar + CHALLENGE_BARS scored bars
        if (ev.barIndex >= 1 + CHALLENGE_BARS) {
          if (challengeEndMsRef.current === null) {
            challengeEndMsRef.current = ev.timeMs + 280;
          }
          return;
        }
      }

      markersRef.current.push({
        id: ev.stepCount,
        timeMs: ev.timeMs,
        accent: ev.accent,
        label: ev.label ?? String(ev.beatInBar),
        isCountIn,
      });

      if (markersRef.current.length > 48) {
        markersRef.current = markersRef.current.slice(-36);
      }
    });

    setRunning(true);
    engine.start();

    const tick = () => {
      if (!engineRef.current?.isRunning()) {
        unsub();
        return;
      }
      const nowMs = performance.now();

      // Auto-mark missed notes past window in challenge mode
      if (mode === 'challenge') {
        let completedSteps = 0;
        for (const m of markersRef.current) {
          if (m.isCountIn) continue;
          if (!m.hit && nowMs - m.timeMs > 235) {
            m.hit = 'miss';
            usedMarkerIdsRef.current.add(m.id);
            comboRef.current = 0;
            setCombo(0);
            tapResultsRef.current.push({
              rating: 'miss',
              score: 0,
              label: '漏拍',
              direction: 'late',
              deltaMs: 240,
            });
          }
          if (m.hit) completedSteps++;
        }
        setScoredProgress({
          done: Math.min(totalTargetStepsRef.current, completedSteps),
          total: totalTargetStepsRef.current,
        });

        if (challengeEndMsRef.current !== null && nowMs >= challengeEndMsRef.current) {
          unsub();
          finishChallenge();
          return;
        }
      }

      // Compute visible positions for Beat Highway (strike line at 20% from left)
      const visible = markersRef.current
        .filter((m) => m.timeMs - nowMs > -380 && m.timeMs - nowMs < HIGHWAY_WINDOW_MS)
        .map((m) => {
          const dt = m.timeMs - nowMs;
          const pct = 20 + (dt / HIGHWAY_WINDOW_MS) * 78;
          return {
            id: m.id,
            pct,
            accent: m.accent,
            label: m.label,
            isCountIn: m.isCountIn,
            hit: m.hit,
          };
        });
      setRenderMarkers(visible);

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [bpm, finishChallenge, meter, mode, muted, stopSession, voice]);

  const handleSelectPattern = (pattern: RhythmPattern) => {
    stopSession();
    setSelectedPattern(pattern);
    setMeter(pattern.meter);
    setBpm(pattern.defaultBpm);
    setVoice(pattern.voice);
    setSummary(null);
    engineRef.current?.setPattern(pattern);
  };

  const handleSelectMeter = (nextMeter: Meter) => {
    stopSession();
    setMeter(nextMeter);
    setSummary(null);
    engineRef.current?.setMeter(nextMeter, true);
    engineRef.current?.setSteps(createMeterSteps(nextMeter));
  };

  const handleBpmChange = (nextBpm: number) => {
    setBpm(nextBpm);
    engineRef.current?.setBpm(nextBpm);
  };

  const handleVoiceChange = (nextVoice: PercussionVoice) => {
    setVoice(nextVoice);
    engineRef.current?.setVoice(nextVoice);
    engineRef.current?.playOneShot(nextVoice, 'strong');
  };

  const handleMuteToggle = () => {
    const next = !muted;
    setMuted(next);
    engineRef.current?.setMuted(next);
  };

  const handleTap = useCallback(() => {
    const nowMs = performance.now();
    const rippleId = Math.round(nowMs * 10) + Math.floor(Math.random() * 100);
    setRipples((prev) => [...prev.slice(-4), rippleId]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((id) => id !== rippleId));
    }, 450);

    if (!running) {
      engineRef.current?.playOneShot(voice, 'strong');
      return;
    }

    const candidates = markersRef.current.filter((m) => !m.isCountIn);
    const times = candidates.map((m) => m.timeMs);
    const usedIdx = new Set<number>();
    candidates.forEach((m, i) => {
      if (usedMarkerIdsRef.current.has(m.id)) usedIdx.add(i);
    });

    const nearest = findNearestStepDeltaMs(nowMs, times, usedIdx);
    if (!nearest || Math.abs(nearest.deltaMs) > 360) {
      // Outside any beat window (e.g., during count-in or stray tap)
      engineRef.current?.playOneShot(voice, 'weak');
      return;
    }

    const targetMarker = candidates[nearest.index];
    const judgment = evaluateTapTiming(nearest.deltaMs);
    usedMarkerIdsRef.current.add(targetMarker.id);
    targetMarker.hit = judgment.rating;

    if (judgment.rating !== 'miss') {
      comboRef.current += 1;
      maxComboRef.current = Math.max(maxComboRef.current, comboRef.current);
      setCombo(comboRef.current);
      engineRef.current?.playOneShot(voice, targetMarker.accent);
    } else {
      comboRef.current = 0;
      setCombo(0);
      playToneCue('miss', muted ? 0 : 0.3);
    }

    if (mode === 'challenge') {
      tapResultsRef.current.push(judgment);
    }
    setLastJudgment(judgment);
  }, [mode, muted, running, voice]);

  // Keyboard support: Space / Enter to tap while running
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Space' && running) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        handleTap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTap, running]);

  const beatsPerBar = getBeatsPerBar(meter);

  return (
    <WidgetShell
      widgetId="rhythm-tap"
      inline={inline}
      headerRight={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleMuteToggle}
            aria-label={muted ? '开启音效' : '静音'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-paper-elevated text-ink-muted transition-colors hover:text-ink cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Mode & Pattern selector */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl bg-paper-subtle p-1">
            {(
              [
                { id: 'challenge', label: '跟打闯关' },
                { id: 'practice', label: '自由听拍' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  stopSession();
                  setSummary(null);
                  setMode(tab.id);
                }}
                className={cn(
                  'min-h-11 rounded-lg px-3.5 text-xs font-medium transition-all cursor-pointer',
                  mode === tab.id
                    ? 'bg-paper-elevated text-vermilion shadow-xs'
                    : 'text-ink-muted hover:text-ink',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {METER_OPTIONS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleSelectMeter(m)}
                className={cn(
                  'min-h-11 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer',
                  meter === m
                    ? 'border-vermilion bg-vermilion-soft text-vermilion'
                    : 'border-border bg-paper-elevated text-ink-muted hover:text-ink',
                )}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Chinese Dance Rhythm Presets */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {DANCE_RHYTHM_PATTERNS.map((pattern) => {
            const active = selectedPattern.id === pattern.id;
            return (
              <button
                key={pattern.id}
                type="button"
                onClick={() => handleSelectPattern(pattern)}
                className={cn(
                  'shrink-0 rounded-xl border px-3 py-2 text-left transition-all cursor-pointer',
                  active
                    ? 'border-vermilion bg-vermilion-soft/75 text-ink shadow-xs'
                    : 'border-border bg-paper-subtle/50 text-ink-muted hover:border-ink/25 hover:text-ink',
                )}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-ink">{pattern.name}</span>
                  <span className="rounded bg-paper-elevated px-1.5 py-0.5 text-[10px] text-ink-muted">
                    {pattern.meter}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-ink-muted">{pattern.countHint}</div>
              </button>
            );
          })}
        </div>

        {/* Pattern info + BPM + Voice */}
        <div className="grid gap-3 rounded-xl border border-border/70 bg-paper-subtle/45 p-3 sm:grid-cols-2">
          <div className="flex flex-col justify-between gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-ink">
                速度 <span className="font-serif text-base font-bold text-vermilion">{bpm}</span> BPM
              </span>
              <div className="flex items-center gap-1.5">
                {[0.8, 1, 1.2].map((mult) => {
                  const target = Math.round(selectedPattern.defaultBpm * mult);
                  const isActive = bpm === target;
                  return (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => handleBpmChange(target)}
                      className={cn(
                        'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer',
                        isActive
                          ? 'border-vermilion bg-vermilion-soft text-vermilion'
                          : 'border-border bg-paper-elevated text-ink-muted hover:text-vermilion',
                      )}
                    >
                      {mult}x
                    </button>
                  );
                })}
              </div>
            </div>
            <input
              type="range"
              min={48}
              max={156}
              value={bpm}
              onChange={(e) => handleBpmChange(Number(e.target.value))}
              aria-label="节拍速度 BPM"
              className="h-2 w-full accent-vermilion cursor-pointer"
            />
          </div>

          <div className="flex flex-col justify-between gap-2">
            <span className="text-xs font-medium text-ink">打击乐音色（实时 WebAudio 合成）</span>
            <div className="grid grid-cols-4 gap-1.5">
              {VOICE_OPTIONS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => handleVoiceChange(v.id)}
                  className={cn(
                    'min-h-11 rounded-lg border text-xs font-medium transition-colors cursor-pointer',
                    voice === v.id
                      ? 'border-indigo bg-indigo text-white'
                      : 'border-border bg-paper-elevated text-ink-muted hover:text-ink',
                  )}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Beat Indicator Dots + Highway */}
        <div className="rounded-2xl border border-border bg-paper p-3.5 sm:p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {Array.from({ length: beatsPerBar }, (_, i) => i + 1).map((b) => {
                const isActive = running && currentBeatInBar === b;
                const isStrong = b === 1;
                return (
                  <div
                    key={b}
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-full border text-xs font-serif font-bold transition-all duration-100',
                      isActive
                        ? isStrong
                          ? 'scale-115 border-vermilion bg-vermilion text-white shadow-sm'
                          : 'scale-110 border-indigo bg-indigo text-white'
                        : isStrong
                          ? 'border-vermilion/40 bg-vermilion-soft/40 text-vermilion'
                          : 'border-border bg-paper-elevated text-ink-muted',
                    )}
                  >
                    {b}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs">
              {running && countInRemaining > 0 && (
                <Badge variant="gold" size="md">
                  预备拍 · {countInRemaining}
                </Badge>
              )}
              {running && mode === 'challenge' && countInRemaining === 0 && (
                <Badge variant="indigo" size="md">
                  进度 {scoredProgress.done}/{scoredProgress.total}
                </Badge>
              )}
              {combo >= 2 && (
                <Badge variant="vermilion" size="md">
                  连击 ×{combo}
                </Badge>
              )}
            </div>
          </div>

          {/* Scrolling Visual Beat Highway */}
          <div className="relative h-20 overflow-hidden rounded-xl border border-border/80 bg-paper-subtle/70">
            {/* Staff center line */}
            <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-border" />

            {/* Target Strike Ring at 20% */}
            <div
              className="absolute top-1/2 left-[20%] z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-vermilion bg-vermilion-soft/50"
              aria-hidden="true"
            >
              <div className="h-2.5 w-2.5 rounded-full bg-vermilion" />
            </div>

            {/* Incoming markers */}
            {renderMarkers.map((m) => {
              const colorClass = m.isCountIn
                ? 'border-ink-faint/60 bg-paper-elevated text-ink-muted border-dashed'
                : m.hit === 'perfect'
                  ? 'border-jade bg-jade text-white scale-115 opacity-55'
                  : m.hit === 'miss'
                    ? 'border-red-500/60 bg-red-500/20 text-red-600 opacity-50'
                    : m.accent === 'strong'
                      ? 'border-vermilion bg-vermilion text-white'
                      : m.accent === 'syncopation'
                        ? 'border-gold bg-gold text-white rotate-45'
                        : m.accent === 'medium'
                          ? 'border-indigo bg-indigo text-white'
                          : 'border-ink/40 bg-paper-elevated text-ink';

              return (
                <div
                  key={m.id}
                  style={{ left: `${m.pct}%` }}
                  className={cn(
                    'absolute top-1/2 z-20 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-xs font-serif font-bold shadow-xs',
                    colorClass,
                  )}
                >
                  <span className={cn(m.accent === 'syncopation' && '-rotate-45')}>
                    {m.isCountIn ? '备' : m.label}
                  </span>
                </div>
              );
            })}

            {!running && (
              <div className="absolute inset-0 flex items-center justify-center pr-3 pl-[31%] text-left text-xs leading-snug text-ink-muted sm:justify-center sm:pl-[26%]">
                点击「开始」后，音符抵达左侧朱红圈时击鼓
              </div>
            )}
          </div>

          {/* Real-time judgment strip */}
          <div className="mt-2.5 flex min-h-6 items-center justify-between text-xs">
            <span className="text-ink-muted">{selectedPattern.description}</span>
            {lastJudgment && (
              <span
                className={cn(
                  'shrink-0 font-serif text-sm font-bold',
                  lastJudgment.rating === 'perfect'
                    ? 'text-jade'
                    : lastJudgment.rating === 'great'
                      ? 'text-gold'
                      : lastJudgment.rating === 'good'
                        ? 'text-indigo'
                        : 'text-vermilion',
                )}
              >
                {lastJudgment.label}
                {lastJudgment.rating !== 'miss' && (
                  <span className="ml-1 font-sans text-[11px] font-normal text-ink-muted">
                    ({lastJudgment.deltaMs > 0 ? `+${Math.round(lastJudgment.deltaMs)}` : Math.round(lastJudgment.deltaMs)}ms)
                  </span>
                )}
              </span>
            )}
          </div>
        </div>

        {/* Action controls + Big Touch Drum Pad */}
        <div className="grid gap-3 sm:grid-cols-[1fr_1.6fr]">
          <div className="flex flex-row gap-2 sm:flex-col">
            <Button
              variant={running ? 'outline' : 'primary'}
              size="lg"
              fullWidth
              onClick={running ? stopSession : startSession}
              leftIcon={running ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            >
              {running ? '停止节拍' : mode === 'challenge' ? '开始 16 拍闯关' : '启动节拍器'}
            </Button>
            {summary && (
              <Button
                variant="subtle"
                size="md"
                fullWidth
                onClick={startSession}
                leftIcon={<RotateCcw className="h-4 w-4" />}
              >
                再挑战一次
              </Button>
            )}
          </div>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handleTap();
            }}
            style={{ touchAction: 'none' }}
            className={cn(
              'relative flex min-h-[116px] w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 transition-transform select-none cursor-pointer active:scale-[0.985]',
              running
                ? 'border-vermilion bg-gradient-to-br from-vermilion-soft/75 via-paper-elevated to-gold-soft/55 shadow-sm'
                : 'border-border bg-paper-subtle/70 hover:border-vermilion/40',
            )}
          >
            {ripples.map((id) => (
              <span
                key={id}
                className="pointer-events-none absolute h-24 w-24 animate-ping rounded-full border-2 border-vermilion/50 bg-vermilion/15"
              />
            ))}
            <Drum className="h-7 w-7 text-vermilion" aria-hidden="true" />
            <span className="mt-1 font-serif text-lg font-semibold text-ink">
              {running ? '随鼓点敲击' : '轻点试音 · 击鼓区'}
            </span>
            <span className="mt-0.5 text-[11px] text-ink-muted">
              触屏直接敲击 / 电脑按空格键 Space
            </span>
          </button>
        </div>

        {summary && (
          <ScoreBanner
            score={summary.score}
            xpEarned={summary.xpEarned}
            isNewBest={summary.isNewBest}
            feedback={summary.feedback}
            onRetry={startSession}
            metrics={[
              { label: '节奏准度', value: `${summary.accuracyPct}%` },
              { label: '精准击中', value: `${summary.perfectCount} 次` },
              { label: '最高连击', value: `×${summary.maxCombo}` },
              {
                label: '平均偏移',
                value:
                  Math.abs(summary.avgDeltaMs) <= 15
                    ? '极稳'
                    : summary.avgDeltaMs < 0
                      ? `早 ${Math.abs(summary.avgDeltaMs)}ms`
                      : `晚 ${summary.avgDeltaMs}ms`,
              },
            ]}
          />
        )}
      </div>
    </WidgetShell>
  );
}
