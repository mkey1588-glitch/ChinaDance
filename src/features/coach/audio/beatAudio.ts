import type { HitTier } from '../types';

export type SupportedMeter = '2/4' | '3/4' | '4/4' | '6/8' | '12/8';

export function beatsPerMeasure(meter: SupportedMeter | string): number {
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
 * Lightweight zero-asset WebAudio percussion & feedback synth for AI Coach sessions.
 * Safe in headless/SSR/autoplay-restricted browsers (fails silently without throwing).
 */
export class CoachBeatAudio {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** Plays a Chinese woodblock / clapper inspired beat pulse. */
  playBeat(beatIndex: number, meter: SupportedMeter | string = '4/4'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const perBar = beatsPerMeasure(meter);
    const isDownbeat = beatIndex % perBar === 0;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isDownbeat ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isDownbeat ? 620 : 440, now);
    osc.frequency.exponentialRampToValueAtTime(isDownbeat ? 260 : 210, now + 0.065);

    gain.gain.setValueAtTime(isDownbeat ? 0.16 : 0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** Plays a gentle countdown beep for Diagnose / Hold start. */
  playCountdown(finalGo = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(finalGo ? 880 : 520, now);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (finalGo ? 0.18 : 0.1));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (finalGo ? 0.19 : 0.11));
  }

  /** Plays pentatonic feedback chime for Rhythm / Hold hits. */
  playHit(tier: HitTier): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const freqs: Record<HitTier, number[]> = {
      perfect: [587.33, 880], // D5 -> A5 bright pentatonic fifth
      great: [523.25, 659.25], // C5 -> E5
      good: [440], // A4
      miss: [196], // G3 soft low thud
    };

    const notes = freqs[tier];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.045;
      osc.type = tier === 'miss' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(tier === 'miss' ? 0.06 : 0.11, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.15);
    });
  }

  dispose(): void {
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
