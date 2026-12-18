import type { Meter } from '@/core/types';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Beats per measure according to SPEC:
 * 2/4 -> 2, 3/4 -> 3, 4/4 -> 4, 6/8 -> 2 (dotted-quarter), 12/8 -> 4 (dotted-quarter).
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
    default:
      return 4;
  }
}

/**
 * Synthesizes a crisp Chinese woodblock / clapper (梆子) click using WebAudio.
 * Zero external audio file dependencies.
 */
export function playMetronomeClick(accent: boolean): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    const baseFreq = accent ? 980 : 680;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.58, now + 0.045);

    gain.gain.setValueAtTime(accent ? 0.22 : 0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  } catch {
    // Audio playback blocked or unavailable in headless browser — fail silently
  }
}
