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
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  FlipHorizontal2,
  LayoutPanelLeft,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  Settings2,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { PracticeMode, PracticeResult } from '@/core/types';
import { useProgress } from '@/core/progress';
import { PoseFigure, poseToLandmarks, samplePose } from '@/features/motion3d';
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Sheet,
  cn,
} from '@/components/ui';
import { CoachBeatAudio, beatsPerMeasure } from '../audio/beatAudio';
import { CameraStage, type InputSource } from '../components/CameraStage';
import { CoachSettingsSection } from '../components/CoachSettingsSection';
import { generateDemoFrame } from '../demoSimulator';
import { resolveMotion } from '../fallbackMotion';
import {
  ALL_LANDMARKS,
  aggregateSessionScores,
  classifyHitTier,
  computeHoldStability,
  createComboState,
  getRhythmTargetKeys,
  mirrorLandmarks,
  scoreFrameAgainstMotion,
  scorePose,
  scoreToGrade,
  scoreToStars,
  updateCombo,
} from '../scoring';
import { saveSessionRecording } from '../sessionRecordingStore';
import { useCoachSettings } from '../settingsStore';
import {
  MODE_META,
  type ComboState,
  type FrameScoreResult,
  type HitTier,
  type LandmarkMap,
  type Normalized2DLandmarks,
  type ReplayFrame,
} from '../types';
import { mirror2DLandmarks, projectLandmarksTo2D } from '../vision/landmarkAdapter';
import {
  PoseTracker,
  classifyCameraError,
  requestCameraStream,
  type TrackerError,
  type TrackerInitInfo,
} from '../vision/poseTracker';

// Strictly lazy-load 3D MotionPlayer so Three.js is kept in its own chunk
const LazyMotionPlayer = lazy(() =>
  import('@/features/motion3d').then((m) => ({ default: m.MotionPlayer })),
);

const VALID_MODES: PracticeMode[] = ['follow', 'hold', 'rhythm', 'diagnose'];
const HOLD_TARGET_SEC = 5;

function parseMode(raw: string | null): PracticeMode {
  if (raw && VALID_MODES.includes(raw as PracticeMode)) {
    return raw as PracticeMode;
  }
  return 'follow';
}

function getCurrentCueText(cues: Array<{ t: number; text: string }>, beat: number): string {
  if (!cues || cues.length === 0) return '沉肩立腰，跟随节拍舒展身姿';
  let active = cues[0].text;
  for (const c of cues) {
    if (c.t <= beat + 0.15) {
      active = c.text;
    }
  }
  return active;
}

export function CoachSessionPage(): ReactElement {
  const { motionId } = useParams<{ motionId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const settings = useCoachSettings();
  const recordPractice = useProgress((s) => s.recordPractice);

  const motion = useMemo(() => resolveMotion(motionId), [motionId]);
  const mode = parseMode(searchParams.get('mode'));
  const autoDemoParam = searchParams.get('demo') === '1';

  // Practice UI state
  const [source, setSource] = useState<InputSource>('idle');
  const [mirror, setMirror] = useState<boolean>(settings.mirrorDefault);
  const [audioOn, setAudioOn] = useState<boolean>(settings.audioEnabled);
  const [speed, setSpeed] = useState<number>(1.0);
  const [paused, setPaused] = useState<boolean>(false);
  const [mobilePip, setMobilePip] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [demoNoise, setDemoNoise] = useState<number>(6);
  const [selectedKeyIndex, setSelectedKeyIndex] = useState<number>(0);

  // Live telemetry state
  const [currentBeat, setCurrentBeat] = useState<number>(0);
  const [totalBeatsElapsed, setTotalBeatsElapsed] = useState<number>(0);
  const [detected2D, setDetected2D] = useState<Normalized2DLandmarks | null>(null);
  const [reference2D, setReference2D] = useState<Normalized2DLandmarks | null>(null);
  const [frameResult, setFrameResult] = useState<FrameScoreResult | null>(null);
  const [comboState, setComboState] = useState<ComboState>(() => createComboState());
  const [hitFlash, setHitFlash] = useState<{ tier: HitTier; id: number } | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [holdProgress, setHoldProgress] = useState<number>(0);
  const [holdStability, setHoldStability] = useState<number>(100);
  const [cameraError, setCameraError] = useState<TrackerError | null>(null);
  const [trackerInfo, setTrackerInfo] = useState<TrackerInitInfo | null>(null);

  // Refs for RAF loop & session accumulation
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackerRef = useRef<PoseTracker | null>(null);
  const audioRef = useRef<CoachBeatAudio | null>(null);

  const sessionStartRef = useRef<number>(Date.now());
  const framesHistoryRef = useRef<FrameScoreResult[]>([]);
  const replayFramesRef = useRef<ReplayFrame[]>([]);
  const comboRef = useRef<ComboState>(createComboState());
  const holdAccumSecRef = useRef<number>(0);
  const holdSnapshotsRef = useRef<LandmarkMap[]>([]);
  const judgedRhythmKeysRef = useRef<Set<string>>(new Set());
  const rhythmPeakRef = useRef<Map<string, { score: number; offset: number }>>(new Map());
  const lastBeatIntRef = useRef<number>(-1);
  const finishingRef = useRef<boolean>(false);

  // Target keyframe list for Hold & Rhythm modes
  const keyTargets = useMemo(() => {
    if (!motion || motion.keys.length === 0) return [{ t: 0, label: '起势造型' }];
    return motion.keys.map((k, idx) => ({
      t: k.t,
      label: `造型 ${idx + 1}（第 ${k.t} 拍）`,
    }));
  }, [motion]);

  const rhythmKeys = useMemo(
    () => (motion ? getRhythmTargetKeys(motion) : []),
    [motion],
  );

  const holdTargetBeat = keyTargets[Math.min(selectedKeyIndex, keyTargets.length - 1)]?.t ?? 0;

  // Target total beats per mode
  const targetTotalBeats = useMemo(() => {
    if (!motion) return 16;
    const base = Math.max(4, motion.beats);
    if (mode === 'diagnose') return Math.max(8, base * 2);
    if (mode === 'rhythm') return Math.max(12, base * 2);
    return Math.max(16, base * 2);
  }, [motion, mode]);

  // Keep WebAudio synced
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new CoachBeatAudio();
    }
    audioRef.current.setEnabled(audioOn);
  }, [audioOn]);

  useEffect(() => {
    return () => {
      audioRef.current?.dispose();
    };
  }, []);

  const stopCameraResources = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (trackerRef.current) {
      trackerRef.current.close();
      trackerRef.current = null;
    }
    setTrackerInfo(null);
  }, []);

  const resetSessionAccumulators = useCallback(() => {
    sessionStartRef.current = Date.now();
    framesHistoryRef.current = [];
    replayFramesRef.current = [];
    comboRef.current = createComboState();
    setComboState(createComboState());
    holdAccumSecRef.current = 0;
    holdSnapshotsRef.current = [];
    judgedRhythmKeysRef.current.clear();
    rhythmPeakRef.current.clear();
    lastBeatIntRef.current = -1;
    finishingRef.current = false;
    setCurrentBeat(0);
    setTotalBeatsElapsed(0);
    setHoldProgress(0);
    setHoldStability(100);
    setHitFlash(null);
    setIsRecording(false);
    setCountdown(null);
  }, []);

  // Finalize session, save recording & PracticeResult, navigate to report
  const finishSession = useCallback(() => {
    if (!motion || finishingRef.current) return;
    finishingRef.current = true;
    stopCameraResources();

    const durationSec = Math.max(
      1,
      Math.round((Date.now() - sessionStartRef.current) / 1000),
    );
    const agg = aggregateSessionScores(framesHistoryRef.current);

    // Blend stability into hold score if in Hold mode
    let finalScore = agg.score;
    const stability =
      mode === 'hold' && holdSnapshotsRef.current.length >= 2
        ? computeHoldStability(holdSnapshotsRef.current)
        : undefined;
    if (mode === 'hold' && stability !== undefined && framesHistoryRef.current.length > 0) {
      finalScore = Math.round(agg.score * 0.75 + stability * 0.25);
    }

    const sessionId = `coach-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const feedbackLines =
      agg.topCues.length > 0
        ? agg.topCues.map((c) => `${c.label}：${c.detail}`)
        : ['整体姿态准确舒展，继续保持呼吸与节拍配合！'];

    const result: PracticeResult = {
      id: sessionId,
      motionId: motion.id,
      mode,
      startedAt: sessionStartRef.current,
      durationSec,
      score: finalScore,
      stars: scoreToStars(finalScore),
      grade: scoreToGrade(finalScore),
      maxCombo: comboRef.current.maxCombo,
      jointScores: agg.jointScores,
      feedback: feedbackLines,
    };

    if (replayFramesRef.current.length > 0) {
      saveSessionRecording({
        sessionId,
        motionId: motion.id,
        mode,
        mirror,
        createdAt: Date.now(),
        frames: replayFramesRef.current,
        worstFrameIndex: 0,
        rhythmCounts: mode === 'rhythm' ? comboRef.current.counts : undefined,
        stabilityScore: stability,
      });
    }

    recordPractice(result);
    navigate(`/coach/report/${sessionId}`);
  }, [motion, mode, mirror, navigate, recordPractice, stopCameraResources]);

  const startDemoMode = useCallback(() => {
    stopCameraResources();
    setCameraError(null);
    resetSessionAccumulators();
    setPaused(false);
    setSource('demo');
    if (mode === 'diagnose') {
      setCountdown(3);
    }
  }, [mode, resetSessionAccumulators, stopCameraResources]);

  const startCameraMode = useCallback(async () => {
    stopCameraResources();
    setCameraError(null);
    resetSessionAccumulators();
    setPaused(false);
    setSource('camera-loading');

    try {
      const stream = await requestCameraStream(settings.cameraFacing);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }

      const tracker = new PoseTracker();
      trackerRef.current = tracker;
      const info = await tracker.init();
      setTrackerInfo(info);
      setSource('camera');
      if (mode === 'diagnose') {
        setCountdown(3);
      }
    } catch (err) {
      stopCameraResources();
      const classified = classifyCameraError(err);
      setCameraError(classified);
      setSource('idle');
    }
  }, [mode, resetSessionAccumulators, settings.cameraFacing, stopCameraResources]);

  // Honor `?demo=1` deep link on initial entry
  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (autoDemoParam && !autoStartedRef.current && motion) {
      autoStartedRef.current = true;
      startDemoMode();
    }
  }, [autoDemoParam, motion, startDemoMode]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopCameraResources();
    };
  }, [stopCameraResources]);

  // Countdown timer for Diagnose mode (3 -> 2 -> 1 -> record)
  useEffect(() => {
    if (countdown === null || (source !== 'camera' && source !== 'demo')) return;
    if (countdown <= 0) {
      audioRef.current?.playCountdown(true);
      setIsRecording(true);
      setCountdown(null);
      sessionStartRef.current = Date.now();
      return;
    }
    audioRef.current?.playCountdown(false);
    const timer = window.setTimeout(() => {
      setCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 900);
    return () => window.clearTimeout(timer);
  }, [countdown, source]);

  // Switch practice mode safely
  const handleModeChange = (nextMode: PracticeMode) => {
    if (nextMode === mode) return;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('mode', nextMode);
      return next;
    });
    resetSessionAccumulators();
    if ((source === 'camera' || source === 'demo') && nextMode === 'diagnose') {
      setCountdown(3);
    }
  };

  // Main real-time scoring & gameplay loop
  useEffect(() => {
    if (!motion || (source !== 'camera' && source !== 'demo') || paused) return;
    if (countdown !== null && countdown > 0) return;

    let rafId = 0;
    let lastTickMs = performance.now();
    let lastEvalMs = 0;
    let lastReplayMs = 0;
    let elapsedBeatsLocal = totalBeatsElapsed;
    let elapsedSecLocal = 0;

    const loop = (nowMs: number) => {
      const dtSec = Math.min(0.12, Math.max(0.001, (nowMs - lastTickMs) / 1000));
      lastTickMs = nowMs;
      elapsedSecLocal += dtSec;

      const beatsPerSec = (motion.bpm / 60) * speed;
      if (mode !== 'hold') {
        elapsedBeatsLocal += dtSec * beatsPerSec;
      }

      const loopBeat =
        mode === 'hold'
          ? holdTargetBeat
          : motion.loop
            ? elapsedBeatsLocal % motion.beats
            : Math.min(motion.beats, elapsedBeatsLocal);

      // Throttle pose evaluation & React state updates to ~15 FPS for buttery mobile performance
      if (nowMs - lastEvalMs >= 66) {
        lastEvalMs = nowMs;
        setCurrentBeat(loopBeat);
        setTotalBeatsElapsed(elapsedBeatsLocal);

        const sampledRef = samplePose(motion, loopBeat);
        const refMap = poseToLandmarks(sampledRef.pose, sampledRef.root);
        const expectedRefForDisplay = mirror ? mirrorLandmarks(refMap) : refMap;

        let nextDetected2D: Normalized2DLandmarks | null = null;
        let nextRef2D: Normalized2DLandmarks | null = null;
        let evalResult: FrameScoreResult | null = null;
        let detectedMapForStability: LandmarkMap | null = null;

        if (source === 'demo') {
          const demo = generateDemoFrame(motion, loopBeat, {
            noiseLevel: demoNoise,
            mirror,
            elapsedSec: elapsedSecLocal,
          });
          nextDetected2D = demo.landmarks2D;
          nextRef2D = demo.reference2D;
          detectedMapForStability = demo.rawMap;
          evalResult =
            mode === 'hold'
              ? scorePose(demo.landmarks3D, refMap, {
                  mirror,
                  scoringJoints: motion.scoringJoints,
                  zWeight: 1.0,
                })
              : scoreFrameAgainstMotion(demo.landmarks3D, motion, loopBeat, {
                  mirror,
                  zWeight: 1.0,
                  windowBeats: 0.5,
                  samples: 5,
                });
        } else if (source === 'camera' && videoRef.current && trackerRef.current) {
          const adapted = trackerRef.current.detectVideoFrame(videoRef.current, nowMs);
          nextRef2D = projectLandmarksTo2D(expectedRefForDisplay, { mirrorVisual: mirror });
          if (adapted) {
            // Align live camera 2D landmarks once with CSS-mirrored video so CameraStage & ReplayCompare match reference2D
            nextDetected2D = mirror
              ? mirror2DLandmarks(adapted.landmarks2D)
              : adapted.landmarks2D;
            // Populate full LandmarkMap for Hold stability tracking in live camera mode
            const stabilityMap = {} as LandmarkMap;
            for (const lmKey of ALL_LANDMARKS) {
              stabilityMap[lmKey] =
                adapted.landmarks3D[lmKey]?.pos ?? expectedRefForDisplay[lmKey];
            }
            detectedMapForStability = stabilityMap;
            evalResult =
              mode === 'hold'
                ? scorePose(adapted.landmarks3D, refMap, {
                    mirror,
                    scoringJoints: motion.scoringJoints,
                    zWeight: 0.45,
                  })
                : scoreFrameAgainstMotion(adapted.landmarks3D, motion, loopBeat, {
                    mirror,
                    zWeight: 0.45,
                    windowBeats: 0.5,
                    samples: 5,
                  });
          } else {
            evalResult = {
              score: 0,
              grade: 'C',
              stars: 0,
              jointScores: {},
              cues: [
                {
                  code: 'low-visibility',
                  label: '寻找身影',
                  detail: '请站入画面中央并保持正面朝向镜头',
                  severity: 'high',
                },
              ],
              lowVisibility: true,
              visibleRatio: 0,
            };
          }
        }

        setDetected2D(nextDetected2D);
        setReference2D(nextRef2D);

        if (evalResult) {
          setFrameResult(evalResult);
          if (!evalResult.lowVisibility) {
            framesHistoryRef.current.push(evalResult);
          }

          // Capture replay frames (every ~120ms for diagnose, ~280ms for other modes)
          const replayStep = mode === 'diagnose' ? 120 : 280;
          if (
            nextDetected2D &&
            nextRef2D &&
            nowMs - lastReplayMs >= replayStep &&
            !evalResult.lowVisibility
          ) {
            lastReplayMs = nowMs;
            replayFramesRef.current.push({
              tSec: Number(elapsedSecLocal.toFixed(2)),
              beat: Number(loopBeat.toFixed(2)),
              score: evalResult.score,
              jointScores: evalResult.jointScores,
              detected2D: nextDetected2D,
              reference2D: nextRef2D,
              cues: evalResult.cues,
            });
          }

          // Mode-specific scoring & gameplay triggers
          if (mode === 'follow' || mode === 'diagnose') {
            const beatInt = Math.floor(elapsedBeatsLocal);
            if (beatInt > lastBeatIntRef.current) {
              lastBeatIntRef.current = beatInt;
              audioRef.current?.playBeat(beatInt, motion.meter);
              if (!evalResult.lowVisibility) {
                const updated = updateCombo(
                  comboRef.current,
                  evalResult.score,
                  evalResult.timingOffsetBeats ?? 0,
                );
                comboRef.current = updated;
                setComboState(updated);
              }
            }
          } else if (mode === 'hold') {
            if (!evalResult.lowVisibility && evalResult.score >= 70) {
              holdAccumSecRef.current = Math.min(
                HOLD_TARGET_SEC,
                holdAccumSecRef.current + 0.066,
              );
              if (detectedMapForStability) {
                holdSnapshotsRef.current.push(detectedMapForStability);
                if (holdSnapshotsRef.current.length > 30) {
                  holdSnapshotsRef.current.shift();
                }
                setHoldStability(computeHoldStability(holdSnapshotsRef.current));
              }
              const pct = Math.min(100, (holdAccumSecRef.current / HOLD_TARGET_SEC) * 100);
              setHoldProgress(pct);
              if (pct >= 100) {
                audioRef.current?.playHit('perfect');
                finishSession();
                return;
              }
            } else {
              // Gentle decay when out of target pose
              holdAccumSecRef.current = Math.max(0, holdAccumSecRef.current - 0.03);
              setHoldProgress((holdAccumSecRef.current / HOLD_TARGET_SEC) * 100);
            }
          } else if (mode === 'rhythm') {
            const beatInt = Math.floor(elapsedBeatsLocal);
            if (beatInt > lastBeatIntRef.current) {
              lastBeatIntRef.current = beatInt;
              audioRef.current?.playBeat(beatInt, motion.meter);
            }

            // Evaluate every deduplicated keyframe instance across cycles (no boundary double-judging)
            const cycle = Math.floor(elapsedBeatsLocal / motion.beats);
            for (const c of [Math.max(0, cycle - 1), cycle]) {
              for (const key of rhythmKeys) {
                const absBeat = c * motion.beats + key.t;
                const keyUid = `${c}-${key.t}`;
                if (judgedRhythmKeysRef.current.has(keyUid)) continue;

                const delta = elapsedBeatsLocal - absBeat;
                if (Math.abs(delta) <= 0.5 && !evalResult.lowVisibility) {
                  const prev = rhythmPeakRef.current.get(keyUid);
                  if (!prev || evalResult.score > prev.score) {
                    rhythmPeakRef.current.set(keyUid, {
                      score: evalResult.score,
                      offset: delta,
                    });
                  }
                } else if (delta > 0.5) {
                  judgedRhythmKeysRef.current.add(keyUid);
                  const best = rhythmPeakRef.current.get(keyUid) ?? {
                    score: evalResult.score,
                    offset: 0.5,
                  };
                  const tier = classifyHitTier(best.score, best.offset);
                  const updated = updateCombo(comboRef.current, best.score, best.offset);
                  comboRef.current = updated;
                  setComboState(updated);
                  setHitFlash({ tier, id: Date.now() + Math.random() });
                  audioRef.current?.playHit(tier);
                }
              }
            }
          }
        }

        // Auto-complete Diagnose / Follow / Rhythm when full rounds finish
        if (mode !== 'hold' && elapsedBeatsLocal >= targetTotalBeats) {
          finishSession();
          return;
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    motion,
    source,
    paused,
    countdown,
    mode,
    speed,
    mirror,
    demoNoise,
    holdTargetBeat,
    rhythmKeys,
    targetTotalBeats,
    finishSession,
    // Deliberately exclude totalBeatsElapsed so loop doesn't restart every frame
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ]);

  if (!motion) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          seal="空"
          title="未找到该动作"
          description="请返回陪练大厅选择一个有效动作开始练习。"
          action={
            <Link to="/coach">
              <Button variant="primary">返回陪练大厅</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const perBar = beatsPerMeasure(motion.meter);
  const beatInBar = Math.floor(currentBeat) % perBar;
  const activeCueText = getCurrentCueText(motion.cues, currentBeat);
  const progressPct =
    mode === 'hold'
      ? holdProgress
      : Math.min(100, (totalBeatsElapsed / Math.max(1, targetTotalBeats)) * 100);

  // Upcoming rhythm markers for Rhythm mode runway (deduplicated at loop boundaries)
  const rhythmRunwayMarkers = useMemo(() => {
    if (mode !== 'rhythm') return [];
    const markers: Array<{ id: string; relBeats: number; label: string }> = [];
    const maxCycles = Math.ceil(targetTotalBeats / motion.beats) + 1;
    for (let c = 0; c < maxCycles; c++) {
      for (let i = 0; i < rhythmKeys.length; i++) {
        const absBeat = c * motion.beats + rhythmKeys[i].t;
        const rel = absBeat - totalBeatsElapsed;
        if (rel >= -0.6 && rel <= 4.2) {
          markers.push({
            id: `${c}-${i}`,
            relBeats: rel,
            label: `拍 ${rhythmKeys[i].t}`,
          });
        }
      }
    }
    return markers;
  }, [mode, motion, rhythmKeys, targetTotalBeats, totalBeatsElapsed]);

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-3 py-4 pb-10 sm:px-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <Link
            to="/coach"
            aria-label="返回陪练大厅"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-paper-elevated text-ink hover:border-vermilion/40"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-lg font-bold text-ink sm:text-xl">
                {motion.name}
              </h1>
              <Badge variant="seal" size="sm">
                {MODE_META[mode].title}
              </Badge>
              <span className="hidden text-xs text-ink-muted sm:inline">
                {motion.meter} · {motion.bpm} BPM
              </span>
            </div>
            <p className="text-xs text-ink-muted">口令：{activeCueText}</p>
          </div>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="flex items-center gap-1 rounded-xl border border-border bg-paper-subtle/80 p-1">
          {VALID_MODES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => handleModeChange(m)}
              className={cn(
                'min-h-11 rounded-lg px-3.5 text-xs font-medium transition-colors cursor-pointer',
                m === mode
                  ? 'bg-paper-elevated text-vermilion shadow-xs'
                  : 'text-ink-muted hover:text-ink',
              )}
            >
              {MODE_META[m].shortTitle}
            </button>
          ))}
        </div>
      </div>

      {/* Progress & Beat Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-paper-elevated px-4 py-2.5">
        <div className="flex items-center gap-3">
          {/* Beat indicator dots */}
          <div className="flex items-center gap-1.5" aria-label={`当前第 ${beatInBar + 1} 拍`}>
            {Array.from({ length: perBar }).map((_, idx) => (
              <span
                key={idx}
                className={cn(
                  'h-2.5 w-2.5 rounded-full transition-all',
                  idx === beatInBar
                    ? idx === 0
                      ? 'scale-125 bg-vermilion'
                      : 'scale-110 bg-gold'
                    : 'bg-ink/15',
                )}
              />
            ))}
          </div>
          <span className="text-xs font-medium text-ink">
            第 {currentBeat.toFixed(1)} / {motion.beats} 拍
          </span>
        </div>

        {/* Progress Bar */}
        <div className="h-2 min-w-[120px] flex-1 overflow-hidden rounded-full bg-paper-subtle">
          <div
            className="h-full rounded-full bg-vermilion transition-[width] duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Quick Toolbar */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMirror((v) => !v)}
            aria-label="切换镜面模式"
            title={mirror ? '镜面模式（像照镜子）' : '同侧模式'}
            className={cn(
              'flex h-11 min-w-11 items-center justify-center gap-1 rounded-xl border px-3 text-xs font-medium cursor-pointer',
              mirror
                ? 'border-vermilion/40 bg-vermilion-soft/60 text-vermilion'
                : 'border-border bg-paper-subtle text-ink-muted',
            )}
          >
            <FlipHorizontal2 className="h-4 w-4" />
            <span className="hidden sm:inline">{mirror ? '镜面' : '同侧'}</span>
          </button>

          <button
            type="button"
            onClick={() => setAudioOn((v) => !v)}
            aria-label={audioOn ? '静音节拍器' : '开启节拍器'}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-paper-subtle text-ink-muted hover:text-ink cursor-pointer"
          >
            {audioOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobilePip((v) => !v)}
            aria-label="切换移动端布局"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-paper-subtle text-ink-muted hover:text-ink lg:hidden cursor-pointer"
          >
            {mobilePip ? (
              <LayoutPanelLeft className="h-4 w-4" />
            ) : (
              <PictureInPicture2 className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="陪练设置"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-paper-subtle text-ink-muted hover:text-ink cursor-pointer"
          >
            <Settings2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Rhythm Mode Beat Runway */}
      {mode === 'rhythm' && (
        <div className="relative overflow-hidden rounded-2xl border border-gold/40 bg-paper-elevated px-4 py-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-serif font-semibold text-ink">
              节奏判定轨（节点抵达红线时摆准造型）
            </span>
            <span className="text-ink-muted">
              Perfect {comboState.counts.perfect} · Great {comboState.counts.great} · Good{' '}
              {comboState.counts.good} · Miss {comboState.counts.miss}
            </span>
          </div>
          <div className="relative h-12 rounded-xl bg-paper-subtle/90">
            {/* Hit Zone Line at 18% from left */}
            <div className="absolute inset-y-0 left-[18%] w-1.5 -translate-x-1/2 rounded-full bg-vermilion/85 shadow-sm" />
            <div className="absolute inset-y-0 left-[18%] w-12 -translate-x-1/2 bg-vermilion/10" />

            {rhythmRunwayMarkers.map((mk) => {
              const leftPct = 18 + (mk.relBeats / 4.2) * 80;
              return (
                <div
                  key={mk.id}
                  style={{ left: `${leftPct}%` }}
                  className="absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                >
                  <span className="flex h-7 items-center rounded-full border-2 border-paper bg-indigo px-2.5 text-[11px] font-semibold text-white shadow-xs whitespace-nowrap">
                    {mk.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Hold Mode Keyframe Selector */}
      {mode === 'hold' && keyTargets.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-paper-elevated px-4 py-2.5">
          <span className="text-xs font-medium text-ink">选择定格目标造型：</span>
          {keyTargets.map((kt, idx) => (
            <button
              key={kt.label}
              type="button"
              onClick={() => {
                setSelectedKeyIndex(idx);
                holdAccumSecRef.current = 0;
                setHoldProgress(0);
              }}
              className={cn(
                'min-h-9 rounded-lg border px-3 text-xs font-medium cursor-pointer',
                selectedKeyIndex === idx
                  ? 'border-vermilion bg-vermilion text-white'
                  : 'border-border bg-paper-subtle text-ink-muted hover:text-ink',
              )}
            >
              {kt.label}
            </button>
          ))}
        </div>
      )}

      {/* Main Split Stage: Desktop (Left 3D Teacher, Right Camera/Demo); Mobile (Camera/Demo first for instant live feedback) */}
      <div
        className={cn(
          'relative grid gap-4',
          'lg:grid-cols-2 lg:items-start',
        )}
      >
        {/* 3D Teacher Pane */}
        <Card
          variant="elevated"
          padding="sm"
          className={cn(
            'order-2 lg:order-1',
            mobilePip &&
              'fixed bottom-24 right-4 z-30 w-40 shadow-xl lg:static lg:w-auto lg:shadow-none',
          )}
        >
          <div className="mb-2 flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <Badge variant="indigo" size="sm">
                3D 教师示范
              </Badge>
              {mode === 'hold' && (
                <Badge variant="gold" size="sm">
                  定格第 {holdTargetBeat} 拍
                </Badge>
              )}
            </div>
            {!mobilePip && mode !== 'hold' && (
              <div className="flex items-center gap-1">
                {[0.5, 0.75, 1.0].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setSpeed(spd)}
                    className={cn(
                      'min-h-9 min-w-10 rounded-lg px-2 text-xs font-medium cursor-pointer',
                      speed === spd
                        ? 'bg-vermilion text-white'
                        : 'bg-paper-subtle text-ink-muted hover:text-ink',
                    )}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            )}
          </div>

          {mobilePip ? (
            <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-xl border border-border/70 bg-paper-subtle/75 p-2">
              <PoseFigure
                motionId={motion.id}
                motion={motion}
                t={mode === 'hold' ? holdTargetBeat : currentBeat}
                size={104}
              />
            </div>
          ) : (
            <Suspense
              fallback={
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-xl bg-paper-subtle text-xs text-ink-muted sm:aspect-[16/11]">
                  <PoseFigure
                    motionId={motion.id}
                    motion={motion}
                    t={mode === 'hold' ? holdTargetBeat : currentBeat}
                    size={140}
                  />
                  <span>正在载入 3D 示范舞者…</span>
                </div>
              }
            >
              <LazyMotionPlayer
                motionId={motion.id}
                motion={motion}
                compact
                autoPlay={mode !== 'hold' && source === 'idle'}
                controlledTime={
                  mode === 'hold'
                    ? holdTargetBeat
                    : source === 'camera' || source === 'demo'
                      ? currentBeat
                      : undefined
                }
                mirror={false}
                showExpandLink={false}
                className="min-h-[240px] sm:min-h-[320px]"
              />
            </Suspense>
          )}

          {!mobilePip && (
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-paper-subtle/75 px-3 py-2 text-xs">
              <span className="font-medium text-ink">动作要领</span>
              <span className="truncate text-ink-muted">{activeCueText}</span>
            </div>
          )}
        </Card>

        {/* Camera / Demo Stage Pane */}
        <CameraStage
          className="order-1 lg:order-2"
          source={source}
          mode={mode}
          mirror={mirror}
          videoRef={videoRef}
          detected2D={detected2D}
          reference2D={reference2D}
          frameResult={frameResult}
          combo={comboState.combo}
          hitFlash={hitFlash}
          countdown={countdown}
          isRecording={isRecording}
          holdProgress={holdProgress}
          holdStability={holdStability}
          holdTargetSec={HOLD_TARGET_SEC}
          demoNoise={demoNoise}
          onDemoNoiseChange={setDemoNoise}
          cameraError={cameraError}
          trackerInfo={trackerInfo}
          onStartCamera={() => void startCameraMode()}
          onStartDemo={startDemoMode}
        />
      </div>

      {/* Bottom Action Bar */}
      <Card variant="elevated" padding="sm">
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {source === 'demo' ? (
              <Button
                variant="outline"
                size="md"
                onClick={() => void startCameraMode()}
                leftIcon={<Camera className="h-4 w-4" />}
              >
                切换真实摄像头
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="md"
                onClick={startDemoMode}
                leftIcon={<Sparkles className="h-4 w-4" />}
              >
                模拟演示模式
              </Button>
            )}

            {(source === 'camera' || source === 'demo') && (
              <>
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setPaused((p) => !p)}
                  leftIcon={
                    paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />
                  }
                >
                  {paused ? '继续' : '暂停'}
                </Button>
                <Button
                  variant="ghost"
                  size="md"
                  onClick={() => {
                    resetSessionAccumulators();
                    if (mode === 'diagnose') setCountdown(3);
                  }}
                  leftIcon={<RotateCcw className="h-4 w-4" />}
                >
                  重来
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {(source === 'camera' || source === 'demo') && (
              <Button
                variant="primary"
                size="md"
                onClick={finishSession}
                leftIcon={
                  mode === 'diagnose' ? (
                    <Square className="h-4 w-4" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )
                }
              >
                结束并生成报告
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Sheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="AI 陪练与大模型设置"
      >
        <CoachSettingsSection compact />
      </Sheet>
    </div>
  );
}
