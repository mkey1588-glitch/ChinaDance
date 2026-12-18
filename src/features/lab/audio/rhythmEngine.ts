import type { Meter } from '@/core/types';

export type { Meter };
export type PercussionVoice = 'woodblock' | 'drum' | 'handdrum' | 'chime';
export type BeatAccent = 'strong' | 'medium' | 'weak' | 'syncopation';

export interface RhythmStep {
  /** Offset in beats within the measure, in [0, beatsPerBar). */
  offsetBeat: number;
  accent: BeatAccent;
  voice?: PercussionVoice;
  label?: string;
}

export interface RhythmPattern {
  id: string;
  name: string;
  style: string;
  meter: Meter;
  defaultBpm: number;
  voice: PercussionVoice;
  description: string;
  countHint: string;
  steps: RhythmStep[];
}

export interface BeatEvent {
  /** Sequential step count since start() */
  stepCount: number;
  barIndex: number;
  /** 1-based main beat number inside bar (1..beatsPerBar) */
  beatInBar: number;
  stepIndex: number;
  offsetBeat: number;
  accent: BeatAccent;
  /** AudioContext time if audio active, else seconds from performance.now() */
  scheduledTimeSec: number;
  /** Monotonic ms timestamp (aligned with engine.getNowMs()) for tap scoring */
  timeMs: number;
  label?: string;
}

export type TapRating = 'perfect' | 'great' | 'good' | 'miss';

export interface TapJudgment {
  rating: TapRating;
  score: number;
  label: string;
  direction: 'exact' | 'early' | 'late';
  deltaMs: number;
}

export interface RhythmEngineOptions {
  meter?: Meter;
  bpm?: number;
  voice?: PercussionVoice;
  steps?: RhythmStep[];
  volume?: number;
  muted?: boolean;
}

/**
 * Returns number of main beats per bar.
 * Per SPEC compound-meter convention:
 * - 6/8  = 2 dotted-quarter beats per bar (3+3 eighth-note grouping)
 * - 12/8 = 4 dotted-quarter beats per bar (3+3+3+3 eighth-note grouping)
 */
export function getBeatsPerBar(meter: Meter): number {
  switch (meter) {
    case '2/4':
    case '6/8':
      return 2;
    case '3/4':
      return 3;
    case '4/4':
    case '12/8':
      return 4;
  }
}

export function isCompoundMeter(meter: Meter): boolean {
  return meter === '6/8' || meter === '12/8';
}

/**
 * Generates canonical accented steps for simple (2/4, 3/4, 4/4) and
 * compound (6/8 -> 3+3, 12/8 -> 3+3+3+3) meters.
 */
export function createMeterSteps(meter: Meter): RhythmStep[] {
  if (meter === '6/8' || meter === '12/8') {
    const groups = meter === '6/8' ? 2 : 4;
    const steps: RhythmStep[] = [];
    for (let g = 0; g < groups; g++) {
      const groupAccent: BeatAccent =
        g === 0 ? 'strong' : groups === 4 && g === 2 ? 'medium' : 'medium';
      const subBase = g * 3;
      steps.push({ offsetBeat: g, accent: groupAccent, label: String(subBase + 1) });
      steps.push({ offsetBeat: g + 1 / 3, accent: 'weak', label: String(subBase + 2) });
      steps.push({ offsetBeat: g + 2 / 3, accent: 'weak', label: String(subBase + 3) });
    }
    return steps;
  }

  const beats = getBeatsPerBar(meter);
  const steps: RhythmStep[] = [];
  for (let i = 0; i < beats; i++) {
    let accent: BeatAccent = 'weak';
    if (i === 0) accent = 'strong';
    else if (beats === 4 && i === 2) accent = 'medium';
    steps.push({ offsetBeat: i, accent, label: String(i + 1) });
  }
  return steps;
}

export const DANCE_RHYTHM_PATTERNS: RhythmPattern[] = [
  {
    id: 'classical-manban',
    name: '古典身韵 · 慢板四拍',
    style: '中国古典舞',
    meter: '4/4',
    defaultBpm: 68,
    voice: 'woodblock',
    description: '强—弱—次强—弱的匀称四拍，重在呼吸延长与行云流水般的连绵感。',
    countHint: '1 (强) · 2 (弱) · 3 (次强) · 4 (弱)',
    steps: [
      { offsetBeat: 0, accent: 'strong', label: '1' },
      { offsetBeat: 1, accent: 'weak', label: '2' },
      { offsetBeat: 2, accent: 'medium', label: '3' },
      { offsetBeat: 3, accent: 'weak', label: '4' },
    ],
  },
  {
    id: 'dongbei-yangge',
    name: '东北秧歌 · 切分浪劲',
    style: '汉族民间舞',
    meter: '2/4',
    defaultBpm: 92,
    voice: 'drum',
    description: '正拍压脚跟稳踩、副拍切分上扬，呈现“稳、浪、俏、艮”的泼辣张力。',
    countHint: '1 (踩) · 哒 (切分) · 2 (扭)',
    steps: [
      { offsetBeat: 0, accent: 'strong', label: '踩' },
      { offsetBeat: 0.75, accent: 'syncopation', voice: 'woodblock', label: '切' },
      { offsetBeat: 1, accent: 'medium', label: '扭' },
      { offsetBeat: 1.5, accent: 'weak', voice: 'woodblock', label: '抬' },
    ],
  },
  {
    id: 'zangzu-xianzi',
    name: '藏族弦子 · 三步一撩',
    style: '藏族舞',
    meter: '2/4',
    defaultBpm: 76,
    voice: 'handdrum',
    description: '膝部柔韧颤动贯穿始终，正拍踏实下沉，半拍轻柔抬起、长袖连绵划弧。',
    countHint: '1 (沉) · 哒 (起) · 2 (步) · 哒 (颤)',
    steps: [
      { offsetBeat: 0, accent: 'strong', label: '沉' },
      { offsetBeat: 0.5, accent: 'weak', label: '起' },
      { offsetBeat: 1, accent: 'medium', label: '步' },
      { offsetBeat: 1.5, accent: 'weak', label: '颤' },
    ],
  },
  {
    id: 'menggu-mabu',
    name: '蒙古族 · 马步快板',
    style: '蒙古族舞',
    meter: '2/4',
    defaultBpm: 106,
    voice: 'drum',
    description: '清脆明快的策马奔腾律动，强拍干脆落肩沉胯，切分小附点带出草原弹性。',
    countHint: '1 (咚) · 哒哒 (蹄) · 2 (稳)',
    steps: [
      { offsetBeat: 0, accent: 'strong', label: '咚' },
      { offsetBeat: 0.5, accent: 'weak', voice: 'handdrum', label: '哒' },
      { offsetBeat: 0.75, accent: 'syncopation', voice: 'handdrum', label: '哒' },
      { offsetBeat: 1, accent: 'medium', label: '稳' },
    ],
  },
  {
    id: 'weiwuer-dafu',
    name: '维吾尔族 · 达甫切分',
    style: '维吾尔族舞',
    meter: '4/4',
    defaultBpm: 100,
    voice: 'handdrum',
    description: '经典达甫手鼓附点切分重音，配合微颤垫步与灵动移颈，热情欢快。',
    countHint: '1 (咚) · 2 (哒) · 2.5 (切) · 4 (收)',
    steps: [
      { offsetBeat: 0, accent: 'strong', label: '咚' },
      { offsetBeat: 1, accent: 'weak', label: '哒' },
      { offsetBeat: 1.5, accent: 'syncopation', label: '切' },
      { offsetBeat: 2.5, accent: 'medium', label: '咚' },
      { offsetBeat: 3, accent: 'weak', label: '收' },
    ],
  },
  {
    id: 'chaoxian-gugeli',
    name: '朝鲜族 · 古格里长短',
    style: '朝鲜族舞',
    meter: '12/8',
    defaultBpm: 58,
    voice: 'handdrum',
    description: '传统 12/8 复合拍（3+3+3+3 四大附点拍），深沉典雅的呼吸起伏贯穿鹤步与扛手律动。',
    countHint: '1·2·3 (沉吸) | 4·5·6 (延) | 7·8·9 (提) | 10·11·12 (落)',
    steps: [
      { offsetBeat: 0, accent: 'strong', voice: 'drum', label: '沉' },
      { offsetBeat: 2 / 3, accent: 'weak', voice: 'handdrum', label: '哒' },
      { offsetBeat: 1, accent: 'medium', voice: 'handdrum', label: '延' },
      { offsetBeat: 2, accent: 'syncopation', voice: 'drum', label: '提' },
      { offsetBeat: 2 + 2 / 3, accent: 'weak', voice: 'handdrum', label: '哒' },
      { offsetBeat: 3, accent: 'medium', voice: 'chime', label: '落' },
    ],
  },
  {
    id: 'daizu-liuba',
    name: '傣族 · 抒情六八拍',
    style: '傣族舞',
    meter: '6/8',
    defaultBpm: 62,
    voice: 'handdrum',
    description: '6/8 复合拍（3+3 摇曳律动），配合膝部柔韧屈伸与“三道弯”波浪，安详歌唱。',
    countHint: '1·2·3 (柔落) | 4·5·6 (轻起)',
    steps: [
      { offsetBeat: 0, accent: 'strong', voice: 'handdrum', label: '落' },
      { offsetBeat: 1 / 3, accent: 'weak', voice: 'chime', label: '2' },
      { offsetBeat: 2 / 3, accent: 'weak', voice: 'handdrum', label: '3' },
      { offsetBeat: 1, accent: 'medium', voice: 'handdrum', label: '起' },
      { offsetBeat: 1 + 2 / 3, accent: 'weak', voice: 'chime', label: '6' },
    ],
  },
];

export function getPatternById(id: string | undefined): RhythmPattern {
  return DANCE_RHYTHM_PATTERNS.find((p) => p.id === id) ?? DANCE_RHYTHM_PATTERNS[0];
}

export function evaluateTapTiming(deltaMs: number): TapJudgment {
  const abs = Math.abs(deltaMs);
  const direction: TapJudgment['direction'] =
    abs <= 22 ? 'exact' : deltaMs < 0 ? 'early' : 'late';

  if (abs <= 70) {
    return { rating: 'perfect', score: 100, label: '精准', direction, deltaMs };
  }
  if (abs <= 140) {
    return {
      rating: 'great',
      score: 82,
      label: direction === 'early' ? '略快' : '略慢',
      direction,
      deltaMs,
    };
  }
  if (abs <= 220) {
    return {
      rating: 'good',
      score: 58,
      label: direction === 'early' ? '偏快' : '偏慢',
      direction,
      deltaMs,
    };
  }
  return { rating: 'miss', score: 0, label: '脱拍', direction, deltaMs };
}

export function findNearestStepDeltaMs(
  tapMs: number,
  expectedTimesMs: number[],
  usedIndices?: Set<number>,
): { index: number; deltaMs: number } | null {
  let bestIndex = -1;
  let bestAbs = Infinity;
  let bestDelta = 0;

  for (let i = 0; i < expectedTimesMs.length; i++) {
    if (usedIndices?.has(i)) continue;
    const delta = tapMs - expectedTimesMs[i];
    const abs = Math.abs(delta);
    if (abs < bestAbs) {
      bestAbs = abs;
      bestIndex = i;
      bestDelta = delta;
    }
  }

  if (bestIndex === -1) return null;
  return { index: bestIndex, deltaMs: bestDelta };
}

let sharedAudioCtx: AudioContext | null = null;
let sharedNoiseBuffer: AudioBuffer | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedAudioCtx && sharedAudioCtx.state !== 'closed') {
    return sharedAudioCtx;
  }
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    sharedAudioCtx = new Ctor();
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function unlockAudioContext(): AudioContext | null {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  return ctx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (sharedNoiseBuffer && sharedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return sharedNoiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.12);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  sharedNoiseBuffer = buffer;
  return buffer;
}

/**
 * Pure WebAudio synthesized Chinese percussion sounds (zero external audio files).
 */
export function playPercussionSound(
  ctx: AudioContext,
  voice: PercussionVoice,
  accent: BeatAccent,
  atTime?: number,
  volume = 0.75,
): void {
  const t = atTime ?? ctx.currentTime;
  const master = ctx.createGain();
  const accentGain =
    accent === 'strong'
      ? 1.0
      : accent === 'syncopation'
        ? 0.9
        : accent === 'medium'
          ? 0.78
          : 0.52;
  master.gain.setValueAtTime(Math.max(0.01, volume * accentGain), t);
  master.connect(ctx.destination);

  if (voice === 'woodblock') {
    // 梆子 / 木鱼: resonant hollow woody click + short high overtone
    const osc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    const freq =
      accent === 'strong'
        ? 920
        : accent === 'syncopation'
          ? 1120
          : accent === 'medium'
            ? 740
            : 620;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.08, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.018);

    bodyGain.gain.setValueAtTime(0.001, t);
    bodyGain.gain.linearRampToValueAtTime(0.9, t + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.setValueAtTime(5.5, t);

    osc.connect(filter);
    filter.connect(bodyGain);
    bodyGain.connect(master);
    osc.start(t);
    osc.stop(t + 0.095);

    // Crisp wood transient click
    const click = ctx.createBufferSource();
    click.buffer = getNoiseBuffer(ctx);
    const clickFilter = ctx.createBiquadFilter();
    clickFilter.type = 'bandpass';
    clickFilter.frequency.setValueAtTime(2400, t);
    clickFilter.Q.setValueAtTime(3.0, t);
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.45, t);
    clickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.016);

    click.connect(clickFilter);
    clickFilter.connect(clickGain);
    clickGain.connect(master);
    click.start(t);
    click.stop(t + 0.02);
    return;
  }

  if (voice === 'drum') {
    // 堂鼓 / 大鼓: warm downward pitch envelope + leather slap transient
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const startFreq = accent === 'strong' ? 160 : accent === 'syncopation' ? 210 : 138;
    const endFreq = accent === 'strong' ? 54 : accent === 'syncopation' ? 88 : 66;
    const decay = accent === 'strong' ? 0.24 : 0.16;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t + decay * 0.65);

    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(1.0, t + 0.005);
    env.gain.exponentialRampToValueAtTime(0.001, t + decay);

    osc.connect(env);
    env.connect(master);
    osc.start(t);
    osc.stop(t + decay + 0.02);

    const slap = ctx.createBufferSource();
    slap.buffer = getNoiseBuffer(ctx);
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(accent === 'syncopation' ? 2100 : 1100, t);
    const slapGain = ctx.createGain();
    slapGain.gain.setValueAtTime(0.35, t);
    slapGain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    slap.connect(lpf);
    lpf.connect(slapGain);
    slapGain.connect(master);
    slap.start(t);
    slap.stop(t + 0.04);
    return;
  }

  if (voice === 'handdrum') {
    // 达甫手鼓: strong -> low thumb "咚"; weak/syncopation -> crisp rim "哒"
    const isRim = accent === 'weak' || accent === 'syncopation';
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = isRim ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isRim ? 420 : 140, t);
    osc.frequency.exponentialRampToValueAtTime(isRim ? 260 : 72, t + (isRim ? 0.06 : 0.14));

    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(isRim ? 0.65 : 0.95, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.001, t + (isRim ? 0.075 : 0.17));

    osc.connect(env);
    env.connect(master);
    osc.start(t);
    osc.stop(t + 0.19);

    if (isRim) {
      // Metallic jingle shimmer (达甫铁环)
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const hpf = ctx.createBiquadFilter();
      hpf.type = 'highpass';
      hpf.frequency.setValueAtTime(3400, t);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.32, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      noise.connect(hpf);
      hpf.connect(nGain);
      nGain.connect(master);
      noise.start(t);
      noise.stop(t + 0.065);
    }
    return;
  }

  // chime (编钟 / 雅乐铃)
  const baseFreq =
    accent === 'strong'
      ? 523.25 // C5
      : accent === 'syncopation'
        ? 659.25 // E5
        : accent === 'medium'
          ? 587.33 // D5
          : 440; // A4
  const partials = [1, 2.0, 2.76];
  const gains = [0.65, 0.22, 0.1];
  partials.forEach((mult, idx) => {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * mult, t);
    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(gains[idx], t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.36 / (idx + 1));
    osc.connect(env);
    env.connect(master);
    osc.start(t);
    osc.stop(t + 0.4);
  });
}

/** Gentle pentatonic chime cue for breath-tichen & feedback */
export function playToneCue(
  kind: 'inhale' | 'exhale' | 'hold' | 'perfect' | 'good' | 'miss' | 'complete',
  volume = 0.45,
): void {
  const ctx = unlockAudioContext();
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;

  const playNote = (freq: number, offset: number, duration: number, amp = 0.45) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + offset);
    gain.gain.setValueAtTime(0.001, now + offset);
    gain.gain.linearRampToValueAtTime(volume * amp, now + offset + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + duration + 0.02);
  };

  switch (kind) {
    case 'inhale':
      // 五声音阶上行 宫->徵
      playNote(392.0, 0, 0.35, 0.4);
      playNote(523.25, 0.12, 0.42, 0.38);
      break;
    case 'hold':
      playNote(587.33, 0, 0.28, 0.32);
      break;
    case 'exhale':
      // 下行归丹田 徵->宫
      playNote(440.0, 0, 0.32, 0.36);
      playNote(329.63, 0.14, 0.48, 0.35);
      break;
    case 'perfect':
      playNote(659.25, 0, 0.16, 0.42);
      break;
    case 'good':
      playNote(523.25, 0, 0.14, 0.32);
      break;
    case 'miss':
      playNote(220.0, 0, 0.16, 0.25);
      break;
    case 'complete':
      // 宫商角徵羽欢庆琶音
      playNote(523.25, 0, 0.24, 0.4);
      playNote(587.33, 0.09, 0.24, 0.4);
      playNote(659.25, 0.18, 0.28, 0.45);
      playNote(783.99, 0.28, 0.45, 0.5);
      break;
  }
}

export function playMetronomeClick(
  accent: BeatAccent = 'strong',
  voice: PercussionVoice = 'woodblock',
  volume = 0.7,
): void {
  const ctx = unlockAudioContext();
  if (!ctx) return;
  playPercussionSound(ctx, voice, accent, ctx.currentTime, volume);
}

/**
 * Reusable WebAudio lookahead rhythm & metronome engine.
 * Exported from `@/features/lab` for reuse by `@coach`, `@avatar3d`, and `@learnui`.
 */
export class RhythmEngine {
  private meter: Meter;
  private bpm: number;
  private voice: PercussionVoice;
  private steps: RhythmStep[];
  private volume: number;
  private muted: boolean;

  private running = false;
  private timerId: ReturnType<typeof setInterval> | null = null;
  private listeners = new Set<(event: BeatEvent) => void>();

  private startAudioSec = 0;
  private startPerfMs = 0;
  private useAudioClock = false;

  private barIndex = 0;
  private stepIndex = 0;
  private stepCount = 0;
  private barStartSec = 0;

  private readonly lookaheadSec = 0.11;
  private readonly pollIntervalMs = 24;

  constructor(options: RhythmEngineOptions = {}) {
    this.meter = options.meter ?? '4/4';
    this.bpm = clampBpm(options.bpm ?? 84);
    this.voice = options.voice ?? 'woodblock';
    this.steps =
      options.steps && options.steps.length > 0
        ? sortSteps(options.steps)
        : createMeterSteps(this.meter);
    this.volume = options.volume ?? 0.78;
    this.muted = options.muted ?? false;
  }

  public isRunning(): boolean {
    return this.running;
  }

  public getMeter(): Meter {
    return this.meter;
  }

  public getBpm(): number {
    return this.bpm;
  }

  public getVoice(): PercussionVoice {
    return this.voice;
  }

  public getSteps(): RhythmStep[] {
    return this.steps;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setBpm(bpm: number): void {
    const nextBpm = clampBpm(bpm);
    if (nextBpm === this.bpm) return;
    if (this.running) {
      // Preserve phase smoothly when tempo changes mid-playback
      const nowSec = this.getClockSec();
      const beatsPerBar = getBeatsPerBar(this.meter);
      const oldBarDur = (60 / this.bpm) * beatsPerBar;
      const elapsedInBar = Math.max(0, (nowSec - this.barStartSec) / oldBarDur);
      const newBarDur = (60 / nextBpm) * beatsPerBar;
      this.barStartSec = nowSec - (elapsedInBar % 1) * newBarDur;
    }
    this.bpm = nextBpm;
  }

  public setMeter(meter: Meter, resetSteps = true): void {
    this.meter = meter;
    if (resetSteps) {
      this.steps = createMeterSteps(meter);
      this.stepIndex = 0;
    }
  }

  public setVoice(voice: PercussionVoice): void {
    this.voice = voice;
  }

  public setSteps(steps: RhythmStep[]): void {
    this.steps = steps.length > 0 ? sortSteps(steps) : createMeterSteps(this.meter);
    this.stepIndex = 0;
  }

  public setPattern(pattern: RhythmPattern): void {
    this.meter = pattern.meter;
    this.bpm = clampBpm(pattern.defaultBpm);
    this.voice = pattern.voice;
    this.steps = sortSteps(pattern.steps);
    if (this.running) {
      this.stop();
      this.start();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  public onBeat(listener: (event: BeatEvent) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getNowMs(): number {
    return performance.now();
  }

  public playOneShot(voice?: PercussionVoice, accent: BeatAccent = 'strong'): void {
    if (this.muted) return;
    const ctx = unlockAudioContext();
    if (!ctx) return;
    playPercussionSound(ctx, voice ?? this.voice, accent, ctx.currentTime, this.volume);
  }

  public start(): void {
    if (this.running) return;
    const ctx = unlockAudioContext();
    this.running = true;
    this.barIndex = 0;
    this.stepIndex = 0;
    this.stepCount = 0;
    this.startPerfMs = performance.now();

    if (ctx) {
      this.useAudioClock = true;
      this.startAudioSec = ctx.currentTime + 0.04;
      this.barStartSec = this.startAudioSec;
    } else {
      this.useAudioClock = false;
      this.startAudioSec = this.startPerfMs / 1000 + 0.04;
      this.barStartSec = this.startAudioSec;
    }

    this.schedule();
    this.timerId = setInterval(() => this.schedule(), this.pollIntervalMs);
  }

  public stop(): void {
    this.running = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public dispose(): void {
    this.stop();
    this.listeners.clear();
  }

  public getBeatProgress(): {
    barIndex: number;
    beatInBar: number;
    beatsPerBar: number;
    phase: number;
  } {
    const beatsPerBar = getBeatsPerBar(this.meter);
    if (!this.running) {
      return { barIndex: 0, beatInBar: 1, beatsPerBar, phase: 0 };
    }
    const nowSec = this.getClockSec();
    const beatDur = 60 / this.bpm;
    const rawBeats = Math.max(0, (nowSec - this.startAudioSec) / beatDur);
    const barIndex = Math.floor(rawBeats / beatsPerBar);
    const phase = rawBeats % beatsPerBar;
    const beatInBar = Math.floor(phase) + 1;
    return { barIndex, beatInBar, beatsPerBar, phase };
  }

  private getClockSec(): number {
    const ctx = getAudioContext();
    if (this.useAudioClock && ctx && ctx.state === 'running') {
      return ctx.currentTime;
    }
    return performance.now() / 1000;
  }

  private schedule(): void {
    if (!this.running) return;
    const ctx = getAudioContext();
    const audioReady = this.useAudioClock && ctx && ctx.state === 'running';
    const nowSec = audioReady ? ctx.currentTime : performance.now() / 1000;
    const nowPerfMs = performance.now();

    const beatDur = 60 / this.bpm;
    const beatsPerBar = getBeatsPerBar(this.meter);
    const barDur = beatDur * beatsPerBar;

    // Resync barStartSec if audio context just transitioned from suspended to running
    if (this.barStartSec < nowSec - barDur * 2) {
      this.barStartSec = nowSec;
    }

    let safety = 0;
    while (safety < 16) {
      safety++;
      const step = this.steps[this.stepIndex];
      if (!step) break;
      const stepTimeSec = this.barStartSec + step.offsetBeat * beatDur;
      if (stepTimeSec > nowSec + this.lookaheadSec) break;

      if (audioReady && !this.muted) {
        playPercussionSound(
          ctx,
          step.voice ?? this.voice,
          step.accent,
          Math.max(ctx.currentTime, stepTimeSec),
          this.volume,
        );
      }

      const deltaFromNowMs = (stepTimeSec - nowSec) * 1000;
      const event: BeatEvent = {
        stepCount: this.stepCount,
        barIndex: this.barIndex,
        beatInBar: Math.floor(step.offsetBeat) + 1,
        stepIndex: this.stepIndex,
        offsetBeat: step.offsetBeat,
        accent: step.accent,
        scheduledTimeSec: stepTimeSec,
        timeMs: nowPerfMs + deltaFromNowMs,
        label: step.label,
      };

      for (const listener of this.listeners) {
        listener(event);
      }

      this.stepCount++;
      this.stepIndex++;
      if (this.stepIndex >= this.steps.length) {
        this.stepIndex = 0;
        this.barIndex++;
        this.barStartSec += barDur;
      }
    }
  }
}

export function createRhythmEngine(options?: RhythmEngineOptions): RhythmEngine {
  return new RhythmEngine(options);
}

function clampBpm(bpm: number): number {
  return Math.max(40, Math.min(180, Math.round(bpm)));
}

function sortSteps(steps: RhythmStep[]): RhythmStep[] {
  return [...steps].sort((a, b) => a.offsetBeat - b.offsetBeat);
}
