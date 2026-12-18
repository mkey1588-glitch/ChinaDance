import type { ReactElement } from 'react';
import type { HandShape, LandmarkName, Motion, Pose, SampledPose } from '@/core/types';

export interface MotionPlayerProps {
  motionId: string;
  initialView?: 'front' | 'side' | 'back' | 'top';
  compact?: boolean;
  autoPlay?: boolean;
  mirror?: boolean;
  className?: string;
  onBeatChange?: (beat: number) => void;
}

export interface PoseFigureProps {
  motionId: string;
  t?: number;
  size?: number;
  mirror?: boolean;
  className?: string;
}

export function samplePose(_m: Motion, _tBeats: number): SampledPose {
  return {
    pose: {},
    root: { pos: [0, 0, 0], rotY: 0 },
    hands: { l: 'natural' as HandShape, r: 'natural' as HandShape },
  };
}

export function poseToLandmarks(
  _pose: Pose,
  _root?: { pos?: [number, number, number]; rotY?: number },
): Record<LandmarkName, [number, number, number]> {
  return {
    nose: [0, 1.56, 0.08],
    l_shoulder: [0.18, 1.38, 0],
    r_shoulder: [-0.18, 1.38, 0],
    l_elbow: [0.2, 1.1, 0],
    r_elbow: [-0.2, 1.1, 0],
    l_wrist: [0.2, 0.84, 0],
    r_wrist: [-0.2, 0.84, 0],
    l_hip: [0.1, 0.92, 0],
    r_hip: [-0.1, 0.92, 0],
    l_knee: [0.1, 0.5, 0],
    r_knee: [-0.1, 0.5, 0],
    l_ankle: [0.1, 0.08, 0],
    r_ankle: [-0.1, 0.08, 0],
    l_foot_index: [0.1, 0.02, 0.16],
    r_foot_index: [-0.1, 0.02, 0.16],
  };
}

export function mirrorPose(pose: Pose): Pose {
  return { ...pose };
}

export function MotionPlayer({ motionId, className }: MotionPlayerProps): ReactElement {
  return (
    <div
      className={`flex min-h-[220px] items-center justify-center rounded-2xl border border-ink/10 bg-paper-elevated p-6 text-sm text-ink-muted ${className ?? ''}`}
    >
      3D 动作播放器加载中 · {motionId}
    </div>
  );
}

export function PoseFigure({ motionId, size = 120, className }: PoseFigureProps): ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      aria-label={`动作姿态示意 ${motionId}`}
      className={`rounded-xl bg-paper-subtle text-ink-muted ${className ?? ''}`}
    >
      <circle cx="60" cy="24" r="9" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <line x1="60" y1="33" x2="60" y2="72" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="36" y1="46" x2="84" y2="46" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="60" y1="72" x2="46" y2="104" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="60" y1="72" x2="74" y2="104" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function MotionViewerPage(): ReactElement {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="font-serif text-2xl font-semibold text-ink">3D 动作示范</h1>
      <p className="mt-2 text-sm text-ink-muted">正在建设 3D 动作交互观察室…</p>
    </div>
  );
}

export function MotionStudioPage(): ReactElement {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-serif text-2xl font-semibold text-ink">动作工作室 (Motion Studio)</h1>
      <p className="mt-2 text-sm text-ink-muted">正在建设动作编辑与校验工具…</p>
    </div>
  );
}
