/**
 * Public exports of the AI Coach feature (`@/features/coach`).
 *
 * IMPORTANT: Keep this barrel FREE of `@mediapipe/tasks-vision` and `three` imports!
 * - `PoseTracker` dynamically imports `@mediapipe/tasks-vision` only when live camera tracking starts.
 * - `CoachSessionPage` lazily imports `MotionPlayer` from `@/features/motion3d`.
 * - `CoachSettingsSection` can be safely imported by `@/features/gamify` (`/me/settings`) with minimal weight.
 */
export { CoachHubPage } from './pages/CoachHubPage';
export { CoachSessionPage } from './pages/CoachSessionPage';
export { CoachReportPage } from './pages/CoachReportPage';
export {
  CoachSettingsSection,
  type CoachSettingsSectionProps,
} from './components/CoachSettingsSection';
export { BodyHeatmap, type BodyHeatmapProps } from './components/BodyHeatmap';
export { useCoachSettings, DEFAULT_COACH_SETTINGS } from './settingsStore';
export {
  scorePose,
  scoreFrameAgainstMotion,
  mirrorLandmarks,
  scoreToGrade,
  scoreToStars,
  aggregateSessionScores,
  computeHoldStability,
} from './scoring';
export type {
  CoachSettings,
  CoachingCue,
  FrameScoreResult,
  HitTier,
  SessionRecording,
} from './types';
