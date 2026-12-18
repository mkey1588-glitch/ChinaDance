import type { ReactElement } from 'react';
import type { JointName, Motion, Pose } from '@/core/types';

export {
  ALL_JOINTS,
  ALL_LANDMARKS,
  DIRECTION_POINTS,
  FOOT_HEEL_LOCAL_OFFSET,
  FOOT_INDEX_LOCAL_OFFSET,
  FOOT_TOE_SOLE_LOCAL_OFFSET,
  HAND_SHAPE_LABELS,
  HAND_TIP_LOCAL_OFFSET,
  HEAD_CROWN_LOCAL_OFFSET,
  JOINT_LABELS,
  NOSE_LOCAL_OFFSET,
  SKELETON_DEFS,
  SKELETON_MAP,
  computeJointWorldTransforms,
  eulerXYZToMat3,
  getActiveCue,
  getGroundOffsetY,
  getPeakPoseTime,
  mirrorHands,
  mirrorPose,
  mirrorRoot,
  mirrorSampledPose,
  poseToLandmarks,
  samplePose,
  type DirectionPointSpec,
  type JointDef,
  type JointWorldTransform,
  type Mat3,
  type Vec3,
} from './kinematics';

export type CameraViewPreset = 'front' | 'side' | 'back' | 'top';

export interface MotionPlayerProps {
  motionId: string;
  motion?: Motion;
  initialView?: CameraViewPreset;
  compact?: boolean;
  autoPlay?: boolean;
  mirror?: boolean;
  onMirrorChange?: (mirror: boolean) => void;
  controlledTime?: number;
  initialTime?: number;
  playing?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  showCompass?: boolean;
  showRibbons?: boolean;
  showExpandLink?: boolean;
  className?: string;
  onBeatChange?: (beat: number) => void;
}

export interface PoseFigureProps {
  motionId: string;
  motion?: Motion;
  pose?: Pose;
  root?: { pos?: [number, number, number]; rotY?: number };
  t?: number;
  size?: number;
  view?: 'front' | 'side' | 'back' | 'three-quarter';
  mirror?: boolean;
  showJoints?: boolean;
  highlightJoints?: JointName[];
  className?: string;
}

export function MotionPlayer({ motionId, className }: MotionPlayerProps): ReactElement {
  return (
    <div
      className={`flex min-h-[220px] items-center justify-center rounded-2xl border border-ink/10 bg-paper-elevated p-6 text-sm text-ink-muted ${className ?? ''}`}
    >
      3D 动作播放器加载中 · {motionId ?? '自定义动作'}
    </div>
  );
}

export function PoseFigure({ motionId, size = 120, className }: PoseFigureProps): ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      aria-label={`动作姿态示意 ${motionId ?? 'pose'}`}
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
