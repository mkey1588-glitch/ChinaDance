import type {
  JointName,
  LandmarkName,
  Motion,
  Pose,
  PracticeGrade,
  SampledPose,
} from '@/core/types';
import { poseToLandmarks, samplePose } from '@/features/motion3d';
import type {
  CoachingCue,
  ComboState,
  DetectedLandmarks,
  FrameScoreResult,
  HitTier,
  LandmarkMap,
  Vec3,
} from './types';

export interface ScoreOptions {
  /** When true, mirrors the reference pose left<->right (standard dance mirror follow-along). */
  mirror?: boolean;
  /** Key joints prioritized by the motion definition. */
  scoringJoints?: JointName[];
  /** Weight multiplier on Z depth component (1.0 for 3D/sim, ~0.35-0.5 for monocular webcam). */
  zWeight?: number;
  /** Minimum visibility confidence for a landmark to be counted. */
  minVisibility?: number;
}

export interface MotionTimingScoreOptions extends ScoreOptions {
  /** Half-width of timing tolerance window in beats (SPEC default: 0.5). */
  windowBeats?: number;
  /** Number of samples across [-windowBeats, +windowBeats] (default: 5). */
  samples?: number;
  /** Optional kinematics override for deterministic tests or custom adapters. */
  kinematics?: {
    samplePose: (motion: Motion, tBeats: number) => SampledPose;
    poseToLandmarks: (
      pose: Pose,
      root?: { pos?: Vec3; rotY?: number },
    ) => LandmarkMap;
  };
}

const MIRROR_PAIRS: ReadonlyArray<[LandmarkName, LandmarkName]> = [
  ['l_shoulder', 'r_shoulder'],
  ['l_elbow', 'r_elbow'],
  ['l_wrist', 'r_wrist'],
  ['l_hip', 'r_hip'],
  ['l_knee', 'r_knee'],
  ['l_ankle', 'r_ankle'],
  ['l_foot_index', 'r_foot_index'],
];

export const ALL_LANDMARKS: readonly LandmarkName[] = [
  'nose',
  'l_shoulder',
  'r_shoulder',
  'l_elbow',
  'r_elbow',
  'l_wrist',
  'r_wrist',
  'l_hip',
  'r_hip',
  'l_knee',
  'r_knee',
  'l_ankle',
  'r_ankle',
  'l_foot_index',
  'r_foot_index',
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function mid(a: Vec3, b: Vec3): Vec3 {
  return [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5];
}

function vecLen(v: Vec3): number {
  return Math.hypot(v[0], v[1], v[2]);
}

function normalize(v: Vec3, zWeight = 1): Vec3 | null {
  const vx = v[0];
  const vy = v[1];
  const vz = v[2] * zWeight;
  const len = Math.hypot(vx, vy, vz);
  if (len < 1e-6) return null;
  return [vx / len, vy / len, vz / len];
}

function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function angleBetweenDirsDeg(a: Vec3, b: Vec3, zWeight = 1): number | null {
  const ua = normalize(a, zWeight);
  const ub = normalize(b, zWeight);
  if (!ua || !ub) return null;
  const c = clamp(dot(ua, ub), -1, 1);
  return (Math.acos(c) * 180) / Math.PI;
}

/** Interior angle in degrees at vertex `b` formed by segments b->a and b->c. */
function interiorAngleDeg(a: Vec3, b: Vec3, c: Vec3, zWeight = 1): number | null {
  return angleBetweenDirsDeg(sub(a, b), sub(c, b), zWeight);
}

/** Smooth non-linear error-to-score curve in [0, 100]. */
function errorDegToScore(
  errorDeg: number,
  toleranceDeg: number,
  spanDeg: number,
  exponent: number,
): number {
  if (errorDeg <= toleranceDeg) return 100;
  const ratio = clamp((errorDeg - toleranceDeg) / spanDeg, 0, 1);
  return 100 * (1 - Math.pow(ratio, exponent));
}

export function mirrorLandmarks(landmarks: LandmarkMap): LandmarkMap {
  const out = {} as LandmarkMap;
  const nose = landmarks.nose;
  out.nose = [-nose[0], nose[1], nose[2]];

  for (const [leftKey, rightKey] of MIRROR_PAIRS) {
    const l = landmarks[leftKey];
    const r = landmarks[rightKey];
    out[leftKey] = [-r[0], r[1], r[2]];
    out[rightKey] = [-l[0], l[1], l[2]];
  }
  return out;
}

export function fromLandmarkMap(
  landmarks: LandmarkMap,
  visibility = 1,
): DetectedLandmarks {
  const result: DetectedLandmarks = {};
  for (const key of ALL_LANDMARKS) {
    const p = landmarks[key];
    result[key] = { pos: [p[0], p[1], p[2]], visibility };
  }
  return result;
}

export function scoreToGrade(score: number): PracticeGrade {
  if (score >= 90) return 'S';
  if (score >= 80) return 'A';
  if (score >= 65) return 'B';
  return 'C';
}

export function scoreToStars(score: number): 0 | 1 | 2 | 3 {
  if (score >= 88) return 3;
  if (score >= 72) return 2;
  if (score >= 55) return 1;
  return 0;
}

export function createComboState(): ComboState {
  return {
    combo: 0,
    maxCombo: 0,
    lastTier: null,
    counts: { perfect: 0, great: 0, good: 0, miss: 0 },
  };
}

export function classifyHitTier(score: number, timingOffsetBeats = 0): HitTier {
  const absTiming = Math.abs(timingOffsetBeats);
  if (score >= 88 && absTiming <= 0.3) return 'perfect';
  if (score >= 76 && absTiming <= 0.45) return 'great';
  if (score >= 64) return 'good';
  return 'miss';
}

export function updateCombo(
  state: ComboState,
  score: number,
  timingOffsetBeats = 0,
): ComboState {
  const tier = classifyHitTier(score, timingOffsetBeats);
  const nextCombo = tier === 'miss' ? 0 : state.combo + 1;
  const nextMax = Math.max(state.maxCombo, nextCombo);
  return {
    combo: nextCombo,
    maxCombo: nextMax,
    lastTier: tier,
    counts: {
      ...state.counts,
      [tier]: state.counts[tier] + 1,
    },
  };
}

function getVisiblePos(
  detected: DetectedLandmarks,
  key: LandmarkName,
  minVisibility: number,
): Vec3 | null {
  const entry = detected[key];
  if (!entry) return null;
  if (entry.visibility !== undefined && entry.visibility < minVisibility) {
    return null;
  }
  return entry.pos;
}

interface ComputedMetrics {
  boneScores: Record<string, number>;
  boneErrorsDeg: Record<string, number>;
  angleScores: Record<string, number>;
  angleDeltasDeg: Record<string, number>;
  detAngles: Record<string, number>;
  refAngles: Record<string, number>;
  visibleCount: number;
}

function computePoseMetrics(
  detected: DetectedLandmarks,
  reference: LandmarkMap,
  zWeight: number,
  minVisibility: number,
): ComputedMetrics {
  const pos: Partial<Record<LandmarkName, Vec3>> = {};
  let visibleCount = 0;

  for (const key of ALL_LANDMARKS) {
    const p = getVisiblePos(detected, key, minVisibility);
    if (p) {
      pos[key] = p;
      visibleCount += 1;
    }
  }

  const detShoulderCenter =
    pos.l_shoulder && pos.r_shoulder ? mid(pos.l_shoulder, pos.r_shoulder) : null;
  const detHipCenter =
    pos.l_hip && pos.r_hip ? mid(pos.l_hip, pos.r_hip) : null;

  const refShoulderCenter = mid(reference.l_shoulder, reference.r_shoulder);
  const refHipCenter = mid(reference.l_hip, reference.r_hip);

  const boneDefs: ReadonlyArray<{
    id: string;
    detFrom: Vec3 | null | undefined;
    detTo: Vec3 | null | undefined;
    refFrom: Vec3;
    refTo: Vec3;
  }> = [
    {
      id: 'torso_up',
      detFrom: detHipCenter,
      detTo: detShoulderCenter,
      refFrom: refHipCenter,
      refTo: refShoulderCenter,
    },
    {
      id: 'shoulder_line',
      detFrom: pos.r_shoulder,
      detTo: pos.l_shoulder,
      refFrom: reference.r_shoulder,
      refTo: reference.l_shoulder,
    },
    {
      id: 'hip_line',
      detFrom: pos.r_hip,
      detTo: pos.l_hip,
      refFrom: reference.r_hip,
      refTo: reference.l_hip,
    },
    {
      id: 'neck_head',
      detFrom: detShoulderCenter,
      detTo: pos.nose,
      refFrom: refShoulderCenter,
      refTo: reference.nose,
    },
    {
      id: 'l_upper_arm',
      detFrom: pos.l_shoulder,
      detTo: pos.l_elbow,
      refFrom: reference.l_shoulder,
      refTo: reference.l_elbow,
    },
    {
      id: 'l_forearm',
      detFrom: pos.l_elbow,
      detTo: pos.l_wrist,
      refFrom: reference.l_elbow,
      refTo: reference.l_wrist,
    },
    {
      id: 'r_upper_arm',
      detFrom: pos.r_shoulder,
      detTo: pos.r_elbow,
      refFrom: reference.r_shoulder,
      refTo: reference.r_elbow,
    },
    {
      id: 'r_forearm',
      detFrom: pos.r_elbow,
      detTo: pos.r_wrist,
      refFrom: reference.r_elbow,
      refTo: reference.r_wrist,
    },
    {
      id: 'l_thigh',
      detFrom: pos.l_hip,
      detTo: pos.l_knee,
      refFrom: reference.l_hip,
      refTo: reference.l_knee,
    },
    {
      id: 'l_shin',
      detFrom: pos.l_knee,
      detTo: pos.l_ankle,
      refFrom: reference.l_knee,
      refTo: reference.l_ankle,
    },
    {
      id: 'l_foot',
      detFrom: pos.l_ankle,
      detTo: pos.l_foot_index,
      refFrom: reference.l_ankle,
      refTo: reference.l_foot_index,
    },
    {
      id: 'r_thigh',
      detFrom: pos.r_hip,
      detTo: pos.r_knee,
      refFrom: reference.r_hip,
      refTo: reference.r_knee,
    },
    {
      id: 'r_shin',
      detFrom: pos.r_knee,
      detTo: pos.r_ankle,
      refFrom: reference.r_knee,
      refTo: reference.r_ankle,
    },
    {
      id: 'r_foot',
      detFrom: pos.r_ankle,
      detTo: pos.r_foot_index,
      refFrom: reference.r_ankle,
      refTo: reference.r_foot_index,
    },
  ];

  const boneScores: Record<string, number> = {};
  const boneErrorsDeg: Record<string, number> = {};

  for (const b of boneDefs) {
    if (!b.detFrom || !b.detTo) continue;
    const err = angleBetweenDirsDeg(
      sub(b.detTo, b.detFrom),
      sub(b.refTo, b.refFrom),
      zWeight,
    );
    if (err !== null) {
      boneErrorsDeg[b.id] = err;
      boneScores[b.id] = errorDegToScore(err, 3, 72, 1.35);
    }
  }

  const angleDefs: ReadonlyArray<{
    id: string;
    a: LandmarkName;
    b: LandmarkName;
    c: LandmarkName;
  }> = [
    { id: 'l_elbow', a: 'l_shoulder', b: 'l_elbow', c: 'l_wrist' },
    { id: 'r_elbow', a: 'r_shoulder', b: 'r_elbow', c: 'r_wrist' },
    { id: 'l_shoulder', a: 'l_hip', b: 'l_shoulder', c: 'l_elbow' },
    { id: 'r_shoulder', a: 'r_hip', b: 'r_shoulder', c: 'r_elbow' },
    { id: 'l_hip', a: 'l_shoulder', b: 'l_hip', c: 'l_knee' },
    { id: 'r_hip', a: 'r_shoulder', b: 'r_hip', c: 'r_knee' },
    { id: 'l_knee', a: 'l_hip', b: 'l_knee', c: 'l_ankle' },
    { id: 'r_knee', a: 'r_hip', b: 'r_knee', c: 'r_ankle' },
  ];

  const angleScores: Record<string, number> = {};
  const angleDeltasDeg: Record<string, number> = {};
  const detAngles: Record<string, number> = {};
  const refAngles: Record<string, number> = {};

  for (const ad of angleDefs) {
    const da = pos[ad.a];
    const db = pos[ad.b];
    const dc = pos[ad.c];
    if (!da || !db || !dc) continue;
    const detAng = interiorAngleDeg(da, db, dc, zWeight);
    const refAng = interiorAngleDeg(reference[ad.a], reference[ad.b], reference[ad.c], zWeight);
    if (detAng !== null && refAng !== null) {
      detAngles[ad.id] = detAng;
      refAngles[ad.id] = refAng;
      const delta = Math.abs(detAng - refAng);
      angleDeltasDeg[ad.id] = delta;
      angleScores[ad.id] = errorDegToScore(delta, 3, 57, 1.3);
    }
  }

  return {
    boneScores,
    boneErrorsDeg,
    angleScores,
    angleDeltasDeg,
    detAngles,
    refAngles,
    visibleCount,
  };
}

function blendOptional(entries: ReadonlyArray<[number | undefined, number]>): number | undefined {
  let sum = 0;
  let weight = 0;
  for (const [val, w] of entries) {
    if (val !== undefined && Number.isFinite(val)) {
      sum += val * w;
      weight += w;
    }
  }
  if (weight === 0) return undefined;
  return Math.round(sum / weight);
}

function deriveJointScores(m: ComputedMetrics): Partial<Record<JointName, number>> {
  const b = m.boneScores;
  const a = m.angleScores;
  const raw: Partial<Record<JointName, number | undefined>> = {
    spine: blendOptional([[b.torso_up, 1]]),
    chest: blendOptional([
      [b.torso_up, 0.6],
      [b.shoulder_line, 0.4],
    ]),
    pelvis: blendOptional([
      [b.hip_line, 0.7],
      [b.torso_up, 0.3],
    ]),
    neck: blendOptional([
      [b.neck_head, 0.65],
      [b.shoulder_line, 0.35],
    ]),
    head: blendOptional([[b.neck_head, 1]]),
    lShoulder: blendOptional([
      [b.shoulder_line, 0.45],
      [a.l_shoulder, 0.55],
    ]),
    rShoulder: blendOptional([
      [b.shoulder_line, 0.45],
      [a.r_shoulder, 0.55],
    ]),
    lUpperArm: blendOptional([
      [b.l_upper_arm, 0.65],
      [a.l_shoulder, 0.35],
    ]),
    rUpperArm: blendOptional([
      [b.r_upper_arm, 0.65],
      [a.r_shoulder, 0.35],
    ]),
    lForearm: blendOptional([
      [b.l_forearm, 0.65],
      [a.l_elbow, 0.35],
    ]),
    rForearm: blendOptional([
      [b.r_forearm, 0.65],
      [a.r_elbow, 0.35],
    ]),
    lThigh: blendOptional([
      [b.l_thigh, 0.65],
      [a.l_hip, 0.35],
    ]),
    rThigh: blendOptional([
      [b.r_thigh, 0.65],
      [a.r_hip, 0.35],
    ]),
    lShin: blendOptional([
      [b.l_shin, 0.65],
      [a.l_knee, 0.35],
    ]),
    rShin: blendOptional([
      [b.r_shin, 0.65],
      [a.r_knee, 0.35],
    ]),
    lFoot: blendOptional([[b.l_foot, 1]]),
    rFoot: blendOptional([[b.r_foot, 1]]),
  };

  const out: Partial<Record<JointName, number>> = {};
  for (const [k, v] of Object.entries(raw) as [JointName, number | undefined][]) {
    if (v !== undefined) {
      out[k] = clamp(Math.round(v), 0, 100);
    }
  }
  return out;
}

export function generateCoachingCues(
  detected: DetectedLandmarks,
  reference: LandmarkMap,
  metrics: ComputedMetrics,
  jointScores: Partial<Record<JointName, number>>,
  overallScore: number,
  minVisibility: number,
): CoachingCue[] {
  const cues: CoachingCue[] = [];
  const get = (k: LandmarkName) => getVisiblePos(detected, k, minVisibility);

  const lSh = get('l_shoulder');
  const rSh = get('r_shoulder');
  const lHip = get('l_hip');
  const rHip = get('r_hip');
  const nose = get('nose');

  const refShCenter = mid(reference.l_shoulder, reference.r_shoulder);
  const refHipCenter = mid(reference.l_hip, reference.r_hip);
  const refTorsoLen = Math.max(vecLen(sub(refShCenter, refHipCenter)), 0.2);

  const detShCenter = lSh && rSh ? mid(lSh, rSh) : null;
  const detHipCenter = lHip && rHip ? mid(lHip, rHip) : null;
  const detTorsoLen =
    detShCenter && detHipCenter
      ? Math.max(vecLen(sub(detShCenter, detHipCenter)), 0.15)
      : refTorsoLen;

  // 1. 沉肩 (shoulder shrug / uneven shoulders)
  if (nose && detShCenter) {
    const detNeckClear = (nose[1] - detShCenter[1]) / detTorsoLen;
    const refNeckClear = (reference.nose[1] - refShCenter[1]) / refTorsoLen;
    const shrugDelta = refNeckClear - detNeckClear;
    if (shrugDelta > 0.085) {
      cues.push({
        code: 'sink-shoulders',
        label: '沉肩',
        detail: '沉肩放松，舒展颈部线条，避免耸肩发力',
        joint: 'lShoulder',
        severity: shrugDelta > 0.15 ? 'high' : 'medium',
        priority: 85 + shrugDelta * 120,
      });
    }
  }

  if (lSh && rSh && (metrics.boneErrorsDeg.shoulder_line ?? 0) > 13) {
    const err = metrics.boneErrorsDeg.shoulder_line ?? 0;
    cues.push({
      code: 'level-shoulders',
      label: '双肩放平',
      detail: '双肩保持端平对称，气沉丹田',
      joint: 'rShoulder',
      severity: err > 22 ? 'high' : 'medium',
      priority: 70 + err,
    });
  }

  // 2. 立腰 (torso / spine alignment)
  const torsoErr = metrics.boneErrorsDeg.torso_up ?? 0;
  if (torsoErr > 12) {
    cues.push({
      code: 'upright-waist',
      label: '立腰',
      detail: '立腰拔背，收紧核心中轴，不要塌腰或过度前倾',
      joint: 'spine',
      severity: torsoErr > 22 ? 'high' : 'medium',
      priority: 88 + torsoErr,
    });
  }

  // 3. 抬臂 / 沉肘 (left & right arms)
  const checkArm = (side: 'l' | 'r') => {
    const sh = get(side === 'l' ? 'l_shoulder' : 'r_shoulder');
    const el = get(side === 'l' ? 'l_elbow' : 'r_elbow');
    const wr = get(side === 'l' ? 'l_wrist' : 'r_wrist');
    const refSh = reference[side === 'l' ? 'l_shoulder' : 'r_shoulder'];
    const refEl = reference[side === 'l' ? 'l_elbow' : 'r_elbow'];
    const refWr = reference[side === 'l' ? 'l_wrist' : 'r_wrist'];
    const upperJoint: JointName = side === 'l' ? 'lUpperArm' : 'rUpperArm';
    const foreJoint: JointName = side === 'l' ? 'lForearm' : 'rForearm';
    const sideZh = side === 'l' ? '左臂' : '右臂';
    const upperScore = jointScores[upperJoint] ?? 100;
    const foreScore = jointScores[foreJoint] ?? 100;

    if (sh && (wr || el) && Math.min(upperScore, foreScore) < 82) {
      const detHandY = wr ? (wr[1] - sh[1]) / detTorsoLen : (el![1] - sh[1]) / detTorsoLen;
      const refHandY = wr ? (refWr[1] - refSh[1]) / refTorsoLen : (refEl[1] - refSh[1]) / refTorsoLen;
      const heightDiff = refHandY - detHandY; // positive => detected arm is too low

      if (heightDiff > 0.17) {
        cues.push({
          code: 'raise-arm',
          label: `抬起${sideZh}`,
          detail: `${sideZh}略微抬高，注意舞姿架型与手位高度`,
          joint: upperJoint,
          severity: heightDiff > 0.34 ? 'high' : 'medium',
          priority: 80 + heightDiff * 80,
        });
      } else if (heightDiff < -0.2) {
        cues.push({
          code: 'lower-arm',
          label: `${sideZh}微沉`,
          detail: `${sideZh}沉肘顺气，略微放低避免架肩僵硬`,
          joint: upperJoint,
          severity: Math.abs(heightDiff) > 0.38 ? 'high' : 'medium',
          priority: 72 + Math.abs(heightDiff) * 70,
        });
      }
    }

    const elbowKey = side === 'l' ? 'l_elbow' : 'r_elbow';
    const detElbowAng = metrics.detAngles[elbowKey];
    const refElbowAng = metrics.refAngles[elbowKey];
    if (detElbowAng !== undefined && refElbowAng !== undefined) {
      const diff = detElbowAng - refElbowAng;
      if (diff > 22 && refElbowAng < 152) {
        cues.push({
          code: 'round-elbow',
          label: '手臂留圆',
          detail: `${sideZh}手肘微曲留圆，保持中国舞圆润弧度`,
          joint: foreJoint,
          severity: diff > 35 ? 'high' : 'medium',
          priority: 64 + diff,
        });
      } else if (diff < -24) {
        cues.push({
          code: 'extend-arm',
          label: '舒展手臂',
          detail: `${sideZh}向外延伸舒展，避免过度夹肘`,
          joint: foreJoint,
          severity: Math.abs(diff) > 38 ? 'high' : 'medium',
          priority: 64 + Math.abs(diff),
        });
      }
    }
  };

  checkArm('l');
  checkArm('r');

  // 4. 膝盖对脚尖 / 屈膝下沉
  const checkKnee = (side: 'l' | 'r') => {
    const hip = get(side === 'l' ? 'l_hip' : 'r_hip');
    const knee = get(side === 'l' ? 'l_knee' : 'r_knee');
    const ankle = get(side === 'l' ? 'l_ankle' : 'r_ankle');
    const foot = get(side === 'l' ? 'l_foot_index' : 'r_foot_index');
    const kneeKey = side === 'l' ? 'l_knee' : 'r_knee';
    const shinJoint: JointName = side === 'l' ? 'lShin' : 'rShin';
    const sideZh = side === 'l' ? '左膝' : '右膝';

    const detKneeAng = metrics.detAngles[kneeKey];
    const refKneeAng = metrics.refAngles[kneeKey];
    if (detKneeAng !== undefined && refKneeAng !== undefined) {
      if (refKneeAng < 158 && detKneeAng - refKneeAng > 16) {
        cues.push({
          code: 'deeper-bend',
          label: '屈膝下沉',
          detail: `${sideZh}屈膝再沉一些，重心平稳下放`,
          joint: shinJoint,
          severity: detKneeAng - refKneeAng > 28 ? 'high' : 'medium',
          priority: 76 + (detKneeAng - refKneeAng),
        });
      }
    }

    if (hip && knee && ankle) {
      const refHip = reference[side === 'l' ? 'l_hip' : 'r_hip'];
      const refKnee = reference[side === 'l' ? 'l_knee' : 'r_knee'];
      const refAnkle = reference[side === 'l' ? 'l_ankle' : 'r_ankle'];
      const refFoot = reference[side === 'l' ? 'l_foot_index' : 'r_foot_index'];

      const detTargetX = foot ? (ankle[0] + foot[0]) * 0.5 : ankle[0];
      const refTargetX = (refAnkle[0] + refFoot[0]) * 0.5;
      const detKneeOffset = (knee[0] - detTargetX) / detTorsoLen;
      const refKneeOffset = (refKnee[0] - refTargetX) / refTorsoLen;
      const valgusDrift = Math.abs(detKneeOffset - refKneeOffset);

      if (valgusDrift > 0.14 && (jointScores[shinJoint] ?? 100) < 86) {
        cues.push({
          code: 'knee-over-toe',
          label: '膝盖对脚尖',
          detail: `${sideZh}对准脚尖方向，避免膝盖内扣保护半月板`,
          joint: shinJoint,
          severity: valgusDrift > 0.24 ? 'high' : 'medium',
          priority: 84 + valgusDrift * 90,
        });
      }
    }
  };

  checkKnee('l');
  checkKnee('r');

  // 5. 正胯 (pelvis level)
  const hipErr = metrics.boneErrorsDeg.hip_line ?? 0;
  if (hipErr > 14) {
    cues.push({
      code: 'level-hips',
      label: '重心居中',
      detail: '双胯放正，避免重心偏斜塌胯',
      joint: 'pelvis',
      severity: hipErr > 24 ? 'high' : 'medium',
      priority: 66 + hipErr,
    });
  }

  // 6. 头部放正
  const headErr = metrics.boneErrorsDeg.neck_head ?? 0;
  if (headErr > 16) {
    cues.push({
      code: 'straight-head',
      label: '头部放正',
      detail: '头部放正、下颌微收，保持眼随手动',
      joint: 'head',
      severity: headErr > 26 ? 'high' : 'medium',
      priority: 62 + headErr,
    });
  }

  // Deduplicate by cue code, keeping highest priority
  const byCode = new Map<string, CoachingCue>();
  for (const cue of cues) {
    const prev = byCode.get(cue.code);
    if (!prev || (cue.priority ?? 0) > (prev.priority ?? 0)) {
      byCode.set(cue.code, cue);
    }
  }

  const sorted = Array.from(byCode.values()).sort((a, b) => {
    const sevRank = (s: CoachingCue['severity']) => (s === 'high' ? 2 : s === 'medium' ? 1 : 0);
    const diff = sevRank(b.severity) - sevRank(a.severity);
    if (diff !== 0) return diff;
    return (b.priority ?? 0) - (a.priority ?? 0);
  });

  if (sorted.length === 0 && overallScore >= 85) {
    return [
      {
        code: 'great-form',
        label: '气韵到位',
        detail: '姿态舒展准确，继续保持呼吸与节拍！',
        severity: 'positive',
      },
    ];
  }

  return sorted.slice(0, 4);
}

/**
 * Pure pose comparison function.
 * Compares detected landmarks against reference landmarks using normalized bone-direction
 * cosine similarity + key interior joint angles.
 */
export function scorePose(
  detectedInput: DetectedLandmarks | LandmarkMap,
  referenceInput: LandmarkMap,
  options: ScoreOptions = {},
): FrameScoreResult {
  const {
    mirror = false,
    scoringJoints,
    zWeight = 1.0,
    minVisibility = 0.35,
  } = options;

  // Accept either LandmarkMap or DetectedLandmarks seamlessly
  const detected: DetectedLandmarks = isLandmarkMap(detectedInput)
    ? fromLandmarkMap(detectedInput)
    : detectedInput;

  const reference = mirror ? mirrorLandmarks(referenceInput) : referenceInput;
  const metrics = computePoseMetrics(detected, reference, zWeight, minVisibility);
  const visibleRatio = metrics.visibleCount / ALL_LANDMARKS.length;

  if (metrics.visibleCount < 5) {
    return {
      score: 0,
      grade: 'C',
      stars: 0,
      jointScores: {},
      cues: [
        {
          code: 'low-visibility',
          label: '调整站位',
          detail: '请后退一步并保持光线充足，让全身进入画面',
          severity: 'high',
        },
      ],
      lowVisibility: true,
      visibleRatio,
    };
  }

  const jointScores = deriveJointScores(metrics);
  const focusSet = new Set<JointName>(scoringJoints ?? []);

  let weightedSum = 0;
  let totalWeight = 0;

  for (const [joint, score] of Object.entries(jointScores) as [JointName, number][]) {
    let w = 0.85;
    if (focusSet.has(joint)) {
      w = 2.0;
    } else if (joint === 'spine' || joint === 'chest' || joint === 'lShoulder' || joint === 'rShoulder') {
      w = 1.1;
    }
    weightedSum += score * w;
    totalWeight += w;
  }

  const rawScore = totalWeight > 0 ? weightedSum / totalWeight : 0;
  const score = clamp(Math.round(rawScore), 0, 100);
  const cues = generateCoachingCues(
    detected,
    reference,
    metrics,
    jointScores,
    score,
    minVisibility,
  );

  return {
    score,
    grade: scoreToGrade(score),
    stars: scoreToStars(score),
    jointScores,
    cues,
    lowVisibility: false,
    visibleRatio,
  };
}

function isLandmarkMap(input: DetectedLandmarks | LandmarkMap): input is LandmarkMap {
  const maybe = (input as LandmarkMap).nose;
  return Array.isArray(maybe);
}

function normalizeBeat(beat: number, totalBeats: number, loop: boolean): number {
  if (totalBeats <= 0) return 0;
  if (loop) {
    return ((beat % totalBeats) + totalBeats) % totalBeats;
  }
  return clamp(beat, 0, totalBeats);
}

/**
 * Evaluates detected landmarks against a Motion at `currentBeat` with timing tolerance
 * (`±windowBeats`, default ±0.5 beats per SPEC).
 */
export function scoreFrameAgainstMotion(
  detected: DetectedLandmarks | LandmarkMap,
  motion: Motion,
  currentBeat: number,
  options: MotionTimingScoreOptions = {},
): FrameScoreResult {
  const {
    windowBeats = 0.5,
    samples = 5,
    kinematics,
    scoringJoints,
    ...rest
  } = options;

  const sampleFn = kinematics?.samplePose ?? samplePose;
  const fkFn = kinematics?.poseToLandmarks ?? poseToLandmarks;
  const effectiveJoints = scoringJoints ?? motion.scoringJoints;

  const steps = Math.max(1, samples);
  let bestResult: FrameScoreResult | null = null;
  let bestEffectiveScore = -Infinity;

  for (let i = 0; i < steps; i++) {
    const frac = steps === 1 ? 0 : (i / (steps - 1)) * 2 - 1; // -1 .. +1
    const offset = frac * windowBeats;
    const candidateBeat = normalizeBeat(currentBeat + offset, motion.beats, motion.loop);
    const sampled = sampleFn(motion, candidateBeat);
    const refLandmarks = fkFn(sampled.pose, sampled.root);
    const res = scorePose(detected, refLandmarks, {
      ...rest,
      scoringJoints: effectiveJoints,
    });

    // Slight tie-breaker favoring on-beat alignment so exact timing wins ties
    const effective = res.score - Math.abs(offset) * 1.5;
    if (effective > bestEffectiveScore) {
      bestEffectiveScore = effective;
      bestResult = {
        ...res,
        matchedBeat: candidateBeat,
        timingOffsetBeats: Number(offset.toFixed(2)),
      };
    }
  }

  return (
    bestResult ?? {
      score: 0,
      grade: 'C',
      stars: 0,
      jointScores: {},
      cues: [],
      matchedBeat: currentBeat,
      timingOffsetBeats: 0,
      lowVisibility: true,
      visibleRatio: 0,
    }
  );
}

/**
 * Aggregates multiple per-frame scores into final session joint averages & feedback lines.
 */
export function aggregateSessionScores(frames: readonly FrameScoreResult[]): {
  score: number;
  grade: PracticeGrade;
  stars: 0 | 1 | 2 | 3;
  jointScores: Partial<Record<JointName, number>>;
  topCues: CoachingCue[];
} {
  const valid = frames.filter((f) => !f.lowVisibility);
  if (valid.length === 0) {
    return {
      score: 0,
      grade: 'C',
      stars: 0,
      jointScores: {},
      topCues: [
        {
          code: 'low-visibility',
          label: '调整站位',
          detail: '本次练习未稳定识别到全身，请确保光线明亮且全身入镜',
          severity: 'high',
        },
      ],
    };
  }

  const avgScore = Math.round(
    valid.reduce((acc, f) => acc + f.score, 0) / valid.length,
  );

  const jointTotals = new Map<JointName, { sum: number; count: number }>();
  const cueFreq = new Map<string, { cue: CoachingCue; count: number }>();

  for (const frame of valid) {
    for (const [joint, val] of Object.entries(frame.jointScores) as [JointName, number][]) {
      const prev = jointTotals.get(joint) ?? { sum: 0, count: 0 };
      prev.sum += val;
      prev.count += 1;
      jointTotals.set(joint, prev);
    }
    for (const cue of frame.cues) {
      if (cue.severity === 'positive') continue;
      const prev = cueFreq.get(cue.code);
      if (prev) {
        prev.count += 1;
      } else {
        cueFreq.set(cue.code, { cue, count: 1 });
      }
    }
  }

  const jointScores: Partial<Record<JointName, number>> = {};
  for (const [joint, { sum, count }] of jointTotals.entries()) {
    jointScores[joint] = Math.round(sum / count);
  }

  const topCues = Array.from(cueFreq.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 4)
    .map((x) => x.cue);

  return {
    score: avgScore,
    grade: scoreToGrade(avgScore),
    stars: scoreToStars(avgScore),
    jointScores,
    topCues,
  };
}

/**
 * Computes stability score (0-100) for Hold mode from a window of recent landmark snapshots.
 */
export function computeHoldStability(snapshots: readonly LandmarkMap[]): number {
  if (snapshots.length < 2) return 100;
  let totalDisp = 0;
  let samples = 0;
  const tracked: LandmarkName[] = [
    'l_shoulder',
    'r_shoulder',
    'l_elbow',
    'r_elbow',
    'l_wrist',
    'r_wrist',
    'l_knee',
    'r_knee',
  ];

  for (let i = 1; i < snapshots.length; i++) {
    const prev = snapshots[i - 1];
    const curr = snapshots[i];
    for (const k of tracked) {
      totalDisp += vecLen(sub(curr[k], prev[k]));
      samples += 1;
    }
  }

  const meanDisp = samples > 0 ? totalDisp / samples : 0;
  // 0.005m/frame jitter = very steady (95+), 0.06m/frame = shaky (~40)
  return clamp(Math.round(100 * (1 - clamp((meanDisp - 0.004) / 0.08, 0, 1))), 0, 100);
}

/**
 * Returns deduplicated rhythm target keyframes for a Motion.
 * For looping motions that include both `t === 0` and a closing `t === motion.beats` key,
 * skips `t === motion.beats` so cycle boundaries never collide or double-judge.
 */
export function getRhythmTargetKeys(motion: Motion): Motion['keys'] {
  if (!motion.keys || motion.keys.length === 0) return [];
  const hasZeroKey = motion.keys.some((k) => Math.abs(k.t) < 1e-4);
  const seenBeats = new Set<number>();
  const filtered = motion.keys.filter((k) => {
    if (motion.loop && hasZeroKey && Math.abs(k.t - motion.beats) < 1e-4) {
      return false;
    }
    const bucket = Math.round(k.t * 1000);
    if (seenBeats.has(bucket)) return false;
    seenBeats.add(bucket);
    return true;
  });
  return filtered.length > 0 ? filtered : motion.keys;
}
