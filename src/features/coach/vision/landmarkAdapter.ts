import type { JointName, LandmarkName } from '@/core/types';
import type {
  DetectedLandmarks,
  LandmarkMap,
  Normalized2DLandmarks,
  Vec3,
} from '../types';

/** Mapping from SPEC LandmarkName to MediaPipe PoseLandmarker 33-point indices. */
export const MEDIAPIPE_INDEX_MAP: Record<LandmarkName, number> = {
  nose: 0,
  l_shoulder: 11,
  r_shoulder: 12,
  l_elbow: 13,
  r_elbow: 14,
  l_wrist: 15,
  r_wrist: 16,
  l_hip: 23,
  r_hip: 24,
  l_knee: 25,
  r_knee: 26,
  l_ankle: 27,
  r_ankle: 28,
  l_foot_index: 31,
  r_foot_index: 32,
};

export interface MediaPipeRawLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface AdaptedPoseFrame {
  landmarks3D: DetectedLandmarks;
  landmarks2D: Normalized2DLandmarks;
  usedWorldLandmarks: boolean;
}

/**
 * Converts a MediaPipe PoseLandmarker result into SPEC Y-up +Z-facing coordinates
 * plus normalized 2D image coordinates for canvas rendering.
 */
export function adaptMediaPipeResult(
  normalizedList?: MediaPipeRawLandmark[],
  worldList?: MediaPipeRawLandmark[],
  aspectRatio = 4 / 3,
): AdaptedPoseFrame | null {
  if (!normalizedList || normalizedList.length === 0) return null;

  const landmarks2D: Normalized2DLandmarks = {};
  const landmarks3D: DetectedLandmarks = {};
  const hasWorld = Boolean(worldList && worldList.length >= 33);

  for (const [name, idx] of Object.entries(MEDIAPIPE_INDEX_MAP) as [LandmarkName, number][]) {
    const norm = normalizedList[idx];
    if (norm) {
      landmarks2D[name] = {
        x: norm.x,
        y: norm.y,
        visibility: norm.visibility ?? 1,
      };
    }

    if (hasWorld && worldList && worldList[idx]) {
      const w = worldList[idx];
      // MediaPipe world coordinates: +Y down, +Z away from camera.
      // SPEC coordinates: +Y up, +Z toward viewer, +X dancer's left (screen right).
      landmarks3D[name] = {
        pos: [w.x, -w.y, -w.z],
        visibility: norm?.visibility ?? w.visibility ?? 1,
      };
    } else if (norm) {
      landmarks3D[name] = {
        pos: [(norm.x - 0.5) * aspectRatio, -(norm.y - 0.5), -norm.z * 0.55],
        visibility: norm.visibility ?? 1,
      };
    }
  }

  return {
    landmarks3D,
    landmarks2D,
    usedWorldLandmarks: hasWorld,
  };
}

/**
 * Projects SPEC 3D landmarks (Y-up meters, feet near y=0, head/arms up to ~1.95m)
 * onto a normalized [0, 1] x [0, 1] canvas frame.
 */
export function projectLandmarksTo2D(
  landmarks: LandmarkMap | DetectedLandmarks,
  options?: { mirrorVisual?: boolean },
): Normalized2DLandmarks {
  const mirrorVisual = options?.mirrorVisual ?? false;
  const out: Normalized2DLandmarks = {};

  for (const name of Object.keys(MEDIAPIPE_INDEX_MAP) as LandmarkName[]) {
    const entry = landmarks[name];
    if (!entry) continue;
    const pos: Vec3 = Array.isArray(entry) ? entry : entry.pos;
    const visibility = Array.isArray(entry) ? 1 : (entry.visibility ?? 1);
    const xSign = mirrorVisual ? -1 : 1;
    out[name] = {
      x: 0.5 + xSign * pos[0] * 0.42,
      y: 0.91 - pos[1] * 0.43,
      visibility,
    };
  }

  return out;
}

/** Horizontally mirrors normalized 2D landmarks (`x -> 1 - x`) into CSS-mirrored screen space. */
export function mirror2DLandmarks(
  landmarks: Normalized2DLandmarks,
): Normalized2DLandmarks {
  const out: Normalized2DLandmarks = {};
  for (const [name, pt] of Object.entries(landmarks) as [
    LandmarkName,
    { x: number; y: number; visibility?: number },
  ][]) {
    if (!pt) continue;
    out[name] = { ...pt, x: 1 - pt.x };
  }
  return out;
}

const SKELETON_EDGES: ReadonlyArray<{
  from: LandmarkName;
  to: LandmarkName;
  joint: JointName;
}> = [
  { from: 'l_shoulder', to: 'r_shoulder', joint: 'chest' },
  { from: 'l_shoulder', to: 'l_hip', joint: 'spine' },
  { from: 'r_shoulder', to: 'r_hip', joint: 'spine' },
  { from: 'l_hip', to: 'r_hip', joint: 'pelvis' },
  { from: 'l_shoulder', to: 'l_elbow', joint: 'lUpperArm' },
  { from: 'l_elbow', to: 'l_wrist', joint: 'lForearm' },
  { from: 'r_shoulder', to: 'r_elbow', joint: 'rUpperArm' },
  { from: 'r_elbow', to: 'r_wrist', joint: 'rForearm' },
  { from: 'l_hip', to: 'l_knee', joint: 'lThigh' },
  { from: 'l_knee', to: 'l_ankle', joint: 'lShin' },
  { from: 'l_ankle', to: 'l_foot_index', joint: 'lFoot' },
  { from: 'r_hip', to: 'r_knee', joint: 'rThigh' },
  { from: 'r_knee', to: 'r_ankle', joint: 'rShin' },
  { from: 'r_ankle', to: 'r_foot_index', joint: 'rFoot' },
];

const LANDMARK_TO_JOINT: Record<LandmarkName, JointName> = {
  nose: 'head',
  l_shoulder: 'lShoulder',
  r_shoulder: 'rShoulder',
  l_elbow: 'lUpperArm',
  r_elbow: 'rUpperArm',
  l_wrist: 'lForearm',
  r_wrist: 'rForearm',
  l_hip: 'pelvis',
  r_hip: 'pelvis',
  l_knee: 'lShin',
  r_knee: 'rShin',
  l_ankle: 'lFoot',
  r_ankle: 'rFoot',
  l_foot_index: 'lFoot',
  r_foot_index: 'rFoot',
};

export function scoreToHeatColor(score?: number): string {
  if (score === undefined) return '#2F6F5E'; // jade default
  if (score >= 85) return '#2F7D65'; // jade green
  if (score >= 68) return '#C98A2E'; // warm gold/amber
  return '#C8102E'; // vermilion red
}

export interface DrawSkeletonOptions {
  jointScores?: Partial<Record<JointName, number>>;
  mirrorX?: boolean;
  ghostReference?: Normalized2DLandmarks;
  strokeColorOverride?: string;
  opacity?: number;
  lineWidth?: number;
}

/**
 * Draws a crisp ink-wash / vermilion-jade 2D dance skeleton onto a CanvasRenderingContext2D.
 */
export function drawSkeleton2D(
  ctx: CanvasRenderingContext2D,
  landmarks: Normalized2DLandmarks,
  width: number,
  height: number,
  options: DrawSkeletonOptions = {},
): void {
  const {
    jointScores,
    mirrorX = false,
    ghostReference,
    strokeColorOverride,
    opacity = 1,
    lineWidth = 3.5,
  } = options;

  const toCanvas = (p: { x: number; y: number }): [number, number] => [
    (mirrorX ? 1 - p.x : p.x) * width,
    p.y * height,
  ];

  // Optional subtle ghost reference guide behind live skeleton
  if (ghostReference) {
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2, lineWidth - 1);
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = '#3B5870'; // indigo guide
    for (const edge of SKELETON_EDGES) {
      const a = ghostReference[edge.from];
      const b = ghostReference[edge.to];
      if (!a || !b) continue;
      const [ax, ay] = toCanvas(a);
      const [bx, by] = toCanvas(b);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Draw spine neck-to-head connector first
  const lSh = landmarks.l_shoulder;
  const rSh = landmarks.r_shoulder;
  const nose = landmarks.nose;
  if (lSh && rSh && nose && (nose.visibility ?? 1) >= 0.3) {
    const shMid = { x: (lSh.x + rSh.x) * 0.5, y: (lSh.y + rSh.y) * 0.5 };
    const [sx, sy] = toCanvas(shMid);
    const [nx, ny] = toCanvas(nose);
    ctx.strokeStyle = strokeColorOverride ?? scoreToHeatColor(jointScores?.head);
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(nx, ny);
    ctx.stroke();
  }

  // Draw limbs & torso edges
  for (const edge of SKELETON_EDGES) {
    const a = landmarks[edge.from];
    const b = landmarks[edge.to];
    if (!a || !b) continue;
    if ((a.visibility ?? 1) < 0.3 || (b.visibility ?? 1) < 0.3) continue;
    const [ax, ay] = toCanvas(a);
    const [bx, by] = toCanvas(b);
    ctx.strokeStyle = strokeColorOverride ?? scoreToHeatColor(jointScores?.[edge.joint]);
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }

  // Draw head halo around nose
  if (nose && (nose.visibility ?? 1) >= 0.3) {
    const [nx, ny] = toCanvas(nose);
    const r = Math.max(10, Math.min(width, height) * 0.036);
    ctx.fillStyle = 'rgba(247, 243, 235, 0.85)';
    ctx.strokeStyle = strokeColorOverride ?? scoreToHeatColor(jointScores?.head);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(nx, ny, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Draw joint dots
  for (const [name, pt] of Object.entries(landmarks) as [LandmarkName, { x: number; y: number; visibility?: number }][]) {
    if (!pt || name === 'nose' || (pt.visibility ?? 1) < 0.3) continue;
    const [px, py] = toCanvas(pt);
    const joint = LANDMARK_TO_JOINT[name];
    ctx.fillStyle = '#F7F3EB';
    ctx.strokeStyle = strokeColorOverride ?? scoreToHeatColor(jointScores?.[joint]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}
