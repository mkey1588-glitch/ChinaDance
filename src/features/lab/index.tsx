// Public API of `@/features/lab`
// Zero Three.js or MediaPipe dependencies so lesson & lab chunks stay lightweight.

export {
  InteractiveWidget,
  type InteractiveWidgetProps,
} from './components/InteractiveWidget';

export {
  widgets,
  widgetList,
  LAB_CATEGORIES,
  isValidWidgetId,
} from './registry';

export { LabHubPage } from './pages/LabHubPage';
export { LabWidgetPage } from './pages/LabWidgetPage';

export { useLabStore, getLabSummary } from './store';

export {
  scoreToStars,
  type LabCategory,
  type LabWidgetMeta,
  type LabCompletionResult,
  type WidgetRecord,
  type WidgetRuntimeProps,
} from './types';

// Reusable WebAudio metronome & Chinese percussion rhythm engine
// (exported for @coach, @avatar3d, and @learnui)
export {
  RhythmEngine,
  createRhythmEngine,
  DANCE_RHYTHM_PATTERNS,
  getPatternById,
  getBeatsPerBar,
  isCompoundMeter,
  createMeterSteps,
  evaluateTapTiming,
  findNearestStepDeltaMs,
  playPercussionSound,
  playMetronomeClick,
  playToneCue,
  unlockAudioContext,
  type Meter,
  type PercussionVoice,
  type BeatAccent,
  type RhythmStep,
  type RhythmPattern,
  type BeatEvent,
  type TapRating,
  type TapJudgment,
  type RhythmEngineOptions,
} from './audio/rhythmEngine';
