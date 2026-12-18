import type { Meter } from '@/core/types';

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

export interface BeatPreviewController {
  stop: () => void;
}

/**
 * Lightweight zero-dependency WebAudio woodblock/drum beat preview for MusicBlock.
 * Synthesizes a warm Chinese woodblock (木鱼/梆子) strong beat + crisp weak beats.
 */
export function startBeatPreview(
  meter: Meter,
  bpm: number,
  onBeat: (beatInBar: number) => void,
): BeatPreviewController {
  const beatsPerBar = getBeatsPerBar(meter);
  const safeBpm = Math.max(36, Math.min(220, bpm || 80));
  const intervalMs = (60 / safeBpm) * 1000;

  let ctx: AudioContext | null = null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
    }
  } catch {
    ctx = null;
  }

  let currentBeat = 0;
  let stopped = false;

  const playTone = (beatIndex: number) => {
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const isStrong = beatIndex === 1;
      const isSecondaryStrong = (meter === '4/4' || meter === '12/8') && beatIndex === 3;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isStrong ? 880 : isSecondaryStrong ? 680 : 540, now);
      osc.frequency.exponentialRampToValueAtTime(isStrong ? 420 : 300, now + 0.065);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(isStrong ? 0.28 : isSecondaryStrong ? 0.19 : 0.13, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch {
      // Audio playback can fail in headless/restricted environments; keep visual pulse running
    }
  };

  const tick = () => {
    if (stopped) return;
    currentBeat = (currentBeat % beatsPerBar) + 1;
    playTone(currentBeat);
    onBeat(currentBeat);
  };

  tick();
  const timerId = window.setInterval(tick, intervalMs);

  return {
    stop() {
      if (stopped) return;
      stopped = true;
      window.clearInterval(timerId);
      if (ctx && ctx.state !== 'closed') {
        void ctx.close().catch(() => {});
      }
    },
  };
}
