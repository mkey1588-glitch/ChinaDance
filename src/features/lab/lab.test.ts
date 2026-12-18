import { describe, expect, it, beforeEach } from 'vitest';
import { useProgress } from '@/core/progress';
import {
  DANCE_RHYTHM_PATTERNS,
  RhythmEngine,
  createMeterSteps,
  evaluateTapTiming,
  findNearestStepDeltaMs,
  getBeatsPerBar,
  isCompoundMeter,
} from './audio/rhythmEngine';
import { widgetList, widgets, isValidWidgetId } from './registry';
import { useLabStore, getLabSummary } from './store';
import {
  evaluateCircleTrace,
  getReferenceSamples,
} from './widgets/CircleTraceWidget';

describe('RhythmEngine & compound meter math', () => {
  it('computes beats per bar across simple and compound meters', () => {
    expect(getBeatsPerBar('2/4')).toBe(2);
    expect(getBeatsPerBar('3/4')).toBe(3);
    expect(getBeatsPerBar('4/4')).toBe(4);
    expect(getBeatsPerBar('6/8')).toBe(2);
    expect(getBeatsPerBar('12/8')).toBe(4);
    expect(isCompoundMeter('6/8')).toBe(true);
    expect(isCompoundMeter('12/8')).toBe(true);
    expect(isCompoundMeter('4/4')).toBe(false);
  });

  it('builds 3+3 grouping for 6/8 and 3+3+3+3 grouping for 12/8', () => {
    const s68 = createMeterSteps('6/8');
    expect(s68).toHaveLength(6);
    expect(s68[0].accent).toBe('strong');
    expect(s68[3].accent).toBe('medium');
    expect(s68[3].offsetBeat).toBe(1);

    const s128 = createMeterSteps('12/8');
    expect(s128).toHaveLength(12);
    expect(s128[0].accent).toBe('strong');
    expect(s128[3].accent).toBe('medium');
    expect(s128[6].accent).toBe('medium');
    expect(s128[9].accent).toBe('medium');
    expect(s128[9].offsetBeat).toBe(3);
  });

  it('includes authentic Korean 12/8 Gugeli pattern in presets', () => {
    const gugeli = DANCE_RHYTHM_PATTERNS.find((p) => p.id === 'chaoxian-gugeli');
    expect(gugeli).toBeDefined();
    expect(gugeli?.meter).toBe('12/8');
    expect(gugeli?.steps.length).toBeGreaterThanOrEqual(4);
  });

  it('evaluates tap timing accuracy tiers and direction', () => {
    expect(evaluateTapTiming(10).rating).toBe('perfect');
    expect(evaluateTapTiming(-95).rating).toBe('great');
    expect(evaluateTapTiming(-95).direction).toBe('early');
    expect(evaluateTapTiming(175).rating).toBe('good');
    expect(evaluateTapTiming(175).direction).toBe('late');
    expect(evaluateTapTiming(280).rating).toBe('miss');
  });

  it('finds nearest unused step timestamp cleanly', () => {
    const times = [1000, 1500, 2000];
    const used = new Set<number>([1]);
    const match = findNearestStepDeltaMs(1520, times, used);
    expect(match?.index).toBe(2);
    expect(match?.deltaMs).toBe(-480);
  });

  it('runs start/stop lifecycle cleanly in headless Node without AudioContext', () => {
    const engine = new RhythmEngine({ meter: '12/8', bpm: 60 });
    expect(engine.isRunning()).toBe(false);
    engine.start();
    expect(engine.isRunning()).toBe(true);
    engine.setBpm(96);
    expect(engine.getBpm()).toBe(96);
    const prog = engine.getBeatProgress();
    expect(prog.beatsPerBar).toBe(4);
    engine.dispose();
    expect(engine.isRunning()).toBe(false);
  });
});

describe('CircleTrace scoring engine', () => {
  it('scores an accurate closed trace >= 90 for all three Shenyun circles', () => {
    for (const shape of ['pingyuan', 'liyuan', 'bazi'] as const) {
      const ref = getReferenceSamples(shape, 96);
      const closed = [...ref, ref[0]];
      const res = evaluateCircleTrace(shape, closed);
      expect(res.score).toBeGreaterThanOrEqual(90);
      expect(res.coverage).toBeGreaterThanOrEqual(95);
      expect(res.closure).toBeGreaterThanOrEqual(95);
    }
  });

  it('scores a short or off-path stroke noticeably lower', () => {
    const shortLine = Array.from({ length: 16 }, (_, i) => ({
      x: 40 + i * 5,
      y: 40,
    }));
    const res = evaluateCircleTrace('liyuan', shortLine);
    expect(res.score).toBeLessThan(45);
  });
});

describe('Lab registry & @/core/progress integration', () => {
  beforeEach(() => {
    useLabStore.getState().resetLabProgress();
    useProgress.getState().resetProgress();
  });

  it('registers all 8 required SPEC widgets', () => {
    expect(widgetList).toHaveLength(8);
    expect(Object.keys(widgets)).toHaveLength(8);
    expect(isValidWidgetId('rhythm-tap')).toBe(true);
    expect(isValidWidgetId('balance-lab')).toBe(true);
    expect(isValidWidgetId('nonexistent')).toBe(false);
  });

  it('syncs lab completions to local store and global useProgress', () => {
    const res = useLabStore.getState().recordResult('rhythm-tap', 92);
    expect(res.stars).toBe(3);
    expect(res.isNewBest).toBe(true);
    expect(res.xpEarned).toBeGreaterThan(0);

    const summary = getLabSummary(useLabStore.getState().records);
    expect(summary.completedCount).toBe(1);
    expect(summary.totalStars).toBe(3);

    const globalState = useProgress.getState();
    expect(globalState.labStats['rhythm-tap']?.bestScore).toBe(92);
    expect(globalState.xp).toBeGreaterThan(0);
    expect(globalState.achievements).toContain('lab-first-try');
    expect(globalState.achievements).toContain('lab-rhythm-master');
  });
});
