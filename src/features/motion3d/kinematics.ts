import type {
  HandShape,
  JointName,
  LandmarkName,
  Motion,
  Pose,
  PoseKey,
  SampledPose,
} from '@/core/types';

export type Vec3 = [number, number, number];
/** Row-major 3x3 rotation matrix stored as 9 numbers. */
export type Mat3 = [
  number, number, number,
  number, number, number,
  number, number, number,
];

export interface JointDef {
  name: JointName;
  parent: JointName | 'root';
  /** Local offset from parent joint in meters (Y-up, avatar faces +Z, +X is avatar's left). */
  offset: Vec3;
}

/** Topological parent-before-child order of all 19 articulated joints. */
export const ALL_JOINTS: readonly JointName[] = [
  'pelvis',
  'spine',
  'chest',
  'neck',
  'head',
  'lShoulder',
  'lUpperArm',
  'lForearm',
  'lHand',
  'rShoulder',
  'rUpperArm',
  'rForearm',
  'rHand',
  'lThigh',
  'lShin',
  'lFoot',
  'rThigh',
  'rShin',
  'rFoot',
] as const;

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
] as const;

export const HAND_SHAPE_LABELS: Record<HandShape, string> = {
  lanhuazhang: '兰花掌',
  lanhuazhi: '兰花指',
  hukouzhang: '虎口掌',
  quan: '拳',
  jianzhi: '剑指',
  kongque: '孔雀手',
  natural: '自然手',
};

export const JOINT_LABELS: Record<JointName, string> = {
  pelvis: '骨盆',
  spine: '腰椎',
  chest: '胸腔',
  neck: '颈部',
  head: '头部',
  lShoulder: '左肩锁',
  lUpperArm: '左上臂',
  lForearm: '左前臂',
  lHand: '左腕手',
  rShoulder: '右肩锁',
  rUpperArm: '右上臂',
  rForearm: '右前臂',
  rHand: '右腕手',
  lThigh: '左大腿',
  lShin: '左小腿',
  lFoot: '左脚踝',
  rThigh: '右大腿',
  rShin: '右小腿',
  rFoot: '右脚踝',
};

/**
 * Adult stylized Chinese dancer skeleton (~1.66 m tall).
 * Coordinates: Y up, meters, facing +Z, root on floor (y = 0) between feet.
 * +X = avatar's LEFT (viewer's right); -X = avatar's RIGHT (viewer's left).
 */
export const SKELETON_DEFS: readonly JointDef[] = [
  { name: 'pelvis', parent: 'root', offset: [0, 0.9, 0] },
  { name: 'spine', parent: 'pelvis', offset: [0, 0.14, 0] },
  { name: 'chest', parent: 'spine', offset: [0, 0.18, 0] },
  { name: 'neck', parent: 'chest', offset: [0, 0.2, 0] },
  { name: 'head', parent: 'neck', offset: [0, 0.1, 0] },

  { name: 'lShoulder', parent: 'chest', offset: [0.04, 0.17, 0] },
  { name: 'lUpperArm', parent: 'lShoulder', offset: [0.13, 0, 0] },
  { name: 'lForearm', parent: 'lUpperArm', offset: [0, -0.27, 0] },
  { name: 'lHand', parent: 'lForearm', offset: [0, -0.25, 0] },

  { name: 'rShoulder', parent: 'chest', offset: [-0.04, 0.17, 0] },
  { name: 'rUpperArm', parent: 'rShoulder', offset: [-0.13, 0, 0] },
  { name: 'rForearm', parent: 'rUpperArm', offset: [0, -0.27, 0] },
  { name: 'rHand', parent: 'rForearm', offset: [0, -0.25, 0] },

  { name: 'lThigh', parent: 'pelvis', offset: [0.09, -0.02, 0] },
  { name: 'lShin', parent: 'lThigh', offset: [0, -0.41, 0] },
  { name: 'lFoot', parent: 'lShin', offset: [0, -0.4, 0] },

  { name: 'rThigh', parent: 'pelvis', offset: [-0.09, -0.02, 0] },
  { name: 'rShin', parent: 'rThigh', offset: [0, -0.41, 0] },
  { name: 'rFoot', parent: 'rShin', offset: [0, -0.4, 0] },
] as const;

export const SKELETON_MAP: Record<JointName, JointDef> = Object.fromEntries(
  SKELETON_DEFS.map((d) => [d.name, d]),
) as Record<JointName, JointDef>;

/** Local landmark offsets on terminal bones (meters). */
export const NOSE_LOCAL_OFFSET: Vec3 = [0, 0.04, 0.1];
export const FOOT_INDEX_LOCAL_OFFSET: Vec3 = [0, -0.05, 0.16];
export const FOOT_HEEL_LOCAL_OFFSET: Vec3 = [0, -0.07, -0.05];
export const FOOT_TOE_SOLE_LOCAL_OFFSET: Vec3 = [0, -0.07, 0.16];
export const HAND_TIP_LOCAL_OFFSET: Vec3 = [0, -0.16, 0];
export const HEAD_CROWN_LOCAL_OFFSET: Vec3 = [0, 0.14, 0];

/** Beijing Dance Academy 8 方位点 (clockwise from above, 1点 = front +Z). */
export interface DirectionPointSpec {
  point: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  label: string;
  direction: string;
  xz: [number, number];
  rotY: number;
  cardinal: boolean;
}

const SQRT1_2 = Math.SQRT1_2;

export const DIRECTION_POINTS: readonly DirectionPointSpec[] = [
  { point: 1, label: '1点', direction: '正前', xz: [0, 1], rotY: 0, cardinal: true },
  { point: 2, label: '2点', direction: '右前', xz: [-SQRT1_2, SQRT1_2], rotY: -45, cardinal: false },
  { point: 3, label: '3点', direction: '正右', xz: [-1, 0], rotY: -90, cardinal: true },
  { point: 4, label: '4点', direction: '右后', xz: [-SQRT1_2, -SQRT1_2], rotY: -135, cardinal: false },
  { point: 5, label: '5点', direction: '正后', xz: [0, -1], rotY: 180, cardinal: true },
  { point: 6, label: '6点', direction: '左后', xz: [SQRT1_2, -SQRT1_2], rotY: 135, cardinal: false },
  { point: 7, label: '7点', direction: '正左', xz: [1, 0], rotY: 90, cardinal: true },
  { point: 8, label: '8点', direction: '左前', xz: [SQRT1_2, SQRT1_2], rotY: 45, cardinal: false },
] as const;

const MIRROR_JOINT_PAIR: Record<JointName, JointName> = {
  pelvis: 'pelvis',
  spine: 'spine',
  chest: 'chest',
  neck: 'neck',
  head: 'head',
  lShoulder: 'rShoulder',
  rShoulder: 'lShoulder',
  lUpperArm: 'rUpperArm',
  rUpperArm: 'lUpperArm',
  lForearm: 'rForearm',
  rForearm: 'lForearm',
  lHand: 'rHand',
  rHand: 'lHand',
  lThigh: 'rThigh',
  rThigh: 'lThigh',
  lShin: 'rShin',
  rShin: 'lShin',
  lFoot: 'rFoot',
  rFoot: 'lFoot',
};

const DEG2RAD = Math.PI / 180;

function cleanZero(n: number): number {
  return n === 0 ? 0 : n;
}

function mulMat3(a: Mat3, b: Mat3): Mat3 {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],

    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],

    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

function transformVec3(m: Mat3, v: Vec3): Vec3 {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

function addVec3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

/**
 * Computes rotation matrix for intrinsic Euler 'XYZ' (degrees):
 * R = Rx(rx) * Ry(ry) * Rz(rz), identical to THREE.Euler(rad(rx), rad(ry), rad(rz), 'XYZ').
 */
export function eulerXYZToMat3(rxDeg: number, ryDeg: number, rzDeg: number): Mat3 {
  const ax = rxDeg * DEG2RAD;
  const ay = ryDeg * DEG2RAD;
  const az = rzDeg * DEG2RAD;

  const cx = Math.cos(ax);
  const sx = Math.sin(ax);
  const cy = Math.cos(ay);
  const sy = Math.sin(ay);
  const cz = Math.cos(az);
  const sz = Math.sin(az);

  const rx: Mat3 = [
    1, 0, 0,
    0, cx, -sx,
    0, sx, cx,
  ];
  const ry: Mat3 = [
    cy, 0, sy,
    0, 1, 0,
    -sy, 0, cy,
  ];
  const rz: Mat3 = [
    cz, -sz, 0,
    sz, cz, 0,
    0, 0, 1,
  ];

  return mulMat3(mulMat3(rx, ry), rz);
}

export interface JointWorldTransform {
  pos: Vec3;
  rot: Mat3;
}

/**
 * Runs exact forward kinematics for all 19 joints in Y-up meter world space.
 */
export function computeJointWorldTransforms(
  pose: Pose,
  root?: { pos?: Vec3; rotY?: number },
): Record<JointName, JointWorldTransform> {
  const rootPos: Vec3 = root?.pos ? [root.pos[0], root.pos[1], root.pos[2]] : [0, 0, 0];
  const rootRot: Mat3 = eulerXYZToMat3(0, root?.rotY ?? 0, 0);

  const transforms = {} as Record<JointName, JointWorldTransform>;

  for (const def of SKELETON_DEFS) {
    const parentPos = def.parent === 'root' ? rootPos : transforms[def.parent].pos;
    const parentRot = def.parent === 'root' ? rootRot : transforms[def.parent].rot;

    const worldPos = addVec3(parentPos, transformVec3(parentRot, def.offset));
    const angles = pose[def.name];
    const localRot = angles
      ? eulerXYZToMat3(angles[0], angles[1], angles[2])
      : ([1, 0, 0, 0, 1, 0, 0, 0, 1] as Mat3);
    const worldRot = mulMat3(parentRot, localRot);

    transforms[def.name] = { pos: worldPos, rot: worldRot };
  }

  return transforms;
}

/**
 * Forward kinematics mapping local Euler XYZ joint rotations into 15 MediaPipe-aligned
 * 3D landmarks (Y-up, meters, avatar faces +Z, root on floor between feet).
 */
export function poseToLandmarks(
  pose: Pose,
  root?: { pos?: Vec3; rotY?: number },
): Record<LandmarkName, Vec3> {
  const t = computeJointWorldTransforms(pose, root);

  return {
    nose: addVec3(t.head.pos, transformVec3(t.head.rot, NOSE_LOCAL_OFFSET)),
    l_shoulder: t.lUpperArm.pos,
    r_shoulder: t.rUpperArm.pos,
    l_elbow: t.lForearm.pos,
    r_elbow: t.rForearm.pos,
    l_wrist: t.lHand.pos,
    r_wrist: t.rHand.pos,
    l_hip: t.lThigh.pos,
    r_hip: t.rThigh.pos,
    l_knee: t.lShin.pos,
    r_knee: t.rShin.pos,
    l_ankle: t.lFoot.pos,
    r_ankle: t.rFoot.pos,
    l_foot_index: addVec3(t.lFoot.pos, transformVec3(t.lFoot.rot, FOOT_INDEX_LOCAL_OFFSET)),
    r_foot_index: addVec3(t.rFoot.pos, transformVec3(t.rFoot.rot, FOOT_INDEX_LOCAL_OFFSET)),
  };
}

/**
 * Computes the root.pos[1] value needed so the lowest sole point of both feet sits flush at y = 0.
 */
export function getGroundOffsetY(
  pose: Pose,
  root?: { pos?: Vec3; rotY?: number },
): number {
  const basePos: Vec3 = root?.pos ? [root.pos[0], 0, root.pos[2]] : [0, 0, 0];
  const t = computeJointWorldTransforms(pose, { pos: basePos, rotY: root?.rotY ?? 0 });
  const points = [
    addVec3(t.lFoot.pos, transformVec3(t.lFoot.rot, FOOT_HEEL_LOCAL_OFFSET)),
    addVec3(t.lFoot.pos, transformVec3(t.lFoot.rot, FOOT_TOE_SOLE_LOCAL_OFFSET)),
    addVec3(t.rFoot.pos, transformVec3(t.rFoot.rot, FOOT_HEEL_LOCAL_OFFSET)),
    addVec3(t.rFoot.pos, transformVec3(t.rFoot.rot, FOOT_TOE_SOLE_LOCAL_OFFSET)),
  ];
  let minY = Infinity;
  for (const p of points) {
    if (p[1] < minY) minY = p[1];
  }
  return cleanZero(Number((-minY).toFixed(4)));
}

/**
 * Exact sagittal (YZ-plane, x -> -x) mirror of a Pose.
 * Swaps L/R joints and transforms every local Euler XYZ tuple [rx, ry, rz] -> [rx, -ry, -rz].
 */
export function mirrorPose(pose: Pose): Pose {
  const result: Pose = {};
  for (const joint of ALL_JOINTS) {
    const rot = pose[joint];
    if (!rot) continue;
    const mirroredJoint = MIRROR_JOINT_PAIR[joint];
    result[mirroredJoint] = [
      cleanZero(rot[0]),
      cleanZero(-rot[1]),
      cleanZero(-rot[2]),
    ];
  }
  return result;
}

export function mirrorRoot(root: { pos: Vec3; rotY: number }): { pos: Vec3; rotY: number } {
  return {
    pos: [cleanZero(-root.pos[0]), cleanZero(root.pos[1]), cleanZero(root.pos[2])],
    rotY: cleanZero(-root.rotY),
  };
}

export function mirrorHands(hands: { l: HandShape; r: HandShape }): { l: HandShape; r: HandShape } {
  return { l: hands.r, r: hands.l };
}

export function mirrorSampledPose(sampled: SampledPose): SampledPose {
  return {
    pose: mirrorPose(sampled.pose),
    root: mirrorRoot(sampled.root),
    hands: mirrorHands(sampled.hands),
  };
}

function applyEase(u: number, ease: PoseKey['ease']): number {
  const clamped = Math.max(0, Math.min(1, u));
  switch (ease) {
    case 'hold':
      return 0;
    case 'linear':
      return clamped;
    case 'inOut':
    default:
      return 0.5 * (1 - Math.cos(Math.PI * clamped));
  }
}

function lerp(a: number, b: number, alpha: number): number {
  return a + (b - a) * alpha;
}

function buildResolvedHands(keys: readonly PoseKey[]): Array<{ l: HandShape; r: HandShape }> {
  let lastL: HandShape = 'natural';
  let lastR: HandShape = 'natural';
  return keys.map((k) => {
    if (k.hands?.l) lastL = k.hands.l;
    if (k.hands?.r) lastR = k.hands.r;
    return { l: lastL, r: lastR };
  });
}

function fillFullPose(pose: Pose): Pose {
  const full: Pose = {};
  for (const j of ALL_JOINTS) {
    const v = pose[j];
    full[j] = v ? [v[0], v[1], v[2]] : [0, 0, 0];
  }
  return full;
}

function interpolateKeys(
  k0: PoseKey,
  k1: PoseKey,
  h0: { l: HandShape; r: HandShape },
  h1: { l: HandShape; r: HandShape },
  rawU: number,
): SampledPose {
  const ease = k0.ease ?? 'inOut';
  const alpha = applyEase(rawU, ease);

  const pose: Pose = {};
  for (const joint of ALL_JOINTS) {
    const a = k0.pose[joint] ?? [0, 0, 0];
    const b = k1.pose[joint] ?? [0, 0, 0];
    pose[joint] = [
      cleanZero(lerp(a[0], b[0], alpha)),
      cleanZero(lerp(a[1], b[1], alpha)),
      cleanZero(lerp(a[2], b[2], alpha)),
    ];
  }

  const p0 = k0.root?.pos ?? [0, 0, 0];
  const p1 = k1.root?.pos ?? [0, 0, 0];
  const r0 = k0.root?.rotY ?? 0;
  const r1 = k1.root?.rotY ?? 0;

  const useSecondHands = ease !== 'hold' && alpha >= 0.5;

  return {
    pose,
    root: {
      pos: [
        cleanZero(lerp(p0[0], p1[0], alpha)),
        cleanZero(lerp(p0[1], p1[1], alpha)),
        cleanZero(lerp(p0[2], p1[2], alpha)),
      ],
      rotY: cleanZero(lerp(r0, r1, alpha)),
    },
    hands: useSecondHands ? { ...h1 } : { ...h0 },
  };
}

function getSortedKeys(keys: readonly PoseKey[]): readonly PoseKey[] {
  for (let i = 1; i < keys.length; i++) {
    if (keys[i].t < keys[i - 1].t) {
      return [...keys].sort((a, b) => a.t - b.t);
    }
  }
  return keys;
}

/**
 * Samples a Motion at beat timestamp `tBeats`, returning interpolated joint angles,
 * root transform, and left/right hand shapes.
 *
 * - When `motion.loop` is true, `tBeats` wraps into `[0, motion.beats)`.
 * - When `motion.loop` is false, `tBeats` clamps to `[0, motion.beats]`.
 * - Segment easing is controlled by `keys[i].ease` (default `'inOut'`).
 */
export function samplePose(m: Motion, tBeats: number): SampledPose {
  if (!m.keys || m.keys.length === 0) {
    return {
      pose: fillFullPose({}),
      root: { pos: [0, 0, 0], rotY: 0 },
      hands: { l: 'natural', r: 'natural' },
    };
  }

  const keys = getSortedKeys(m.keys);
  const resolvedHands = buildResolvedHands(keys);

  if (keys.length === 1 || m.beats <= 0) {
    const k0 = keys[0];
    return {
      pose: fillFullPose(k0.pose),
      root: {
        pos: k0.root?.pos ? [k0.root.pos[0], k0.root.pos[1], k0.root.pos[2]] : [0, 0, 0],
        rotY: k0.root?.rotY ?? 0,
      },
      hands: { ...resolvedHands[0] },
    };
  }

  const safeBeats = Number.isFinite(tBeats) ? tBeats : 0;
  let t: number;
  if (m.loop) {
    t = ((safeBeats % m.beats) + m.beats) % m.beats;
  } else {
    t = Math.max(0, Math.min(m.beats, safeBeats));
  }

  const first = keys[0];
  const lastIdx = keys.length - 1;
  const last = keys[lastIdx];

  // Before first keyframe
  if (t <= first.t) {
    if (m.loop && (last.t < m.beats || first.t > 0)) {
      const wrapSpan = (m.beats - last.t) + first.t;
      if (wrapSpan > 0) {
        const u = (m.beats - last.t + t) / wrapSpan;
        return interpolateKeys(last, first, resolvedHands[lastIdx], resolvedHands[0], u);
      }
    }
    return {
      pose: fillFullPose(first.pose),
      root: {
        pos: first.root?.pos
          ? [first.root.pos[0], first.root.pos[1], first.root.pos[2]]
          : [0, 0, 0],
        rotY: first.root?.rotY ?? 0,
      },
      hands: { ...resolvedHands[0] },
    };
  }

  // At or after last keyframe
  if (t >= last.t) {
    if (m.loop && (last.t < m.beats || first.t > 0)) {
      const wrapSpan = (m.beats - last.t) + first.t;
      if (wrapSpan > 0) {
        const u = (t - last.t) / wrapSpan;
        return interpolateKeys(last, first, resolvedHands[lastIdx], resolvedHands[0], u);
      }
    }
    return {
      pose: fillFullPose(last.pose),
      root: {
        pos: last.root?.pos
          ? [last.root.pos[0], last.root.pos[1], last.root.pos[2]]
          : [0, 0, 0],
        rotY: last.root?.rotY ?? 0,
      },
      hands: { ...resolvedHands[lastIdx] },
    };
  }

  // Interior segment [keys[i], keys[i + 1]]
  for (let i = 0; i < lastIdx; i++) {
    const k0 = keys[i];
    const k1 = keys[i + 1];
    if (t >= k0.t && t <= k1.t) {
      const span = k1.t - k0.t;
      const u = span > 0 ? (t - k0.t) / span : 1;
      return interpolateKeys(k0, k1, resolvedHands[i], resolvedHands[i + 1], u);
    }
  }

  return {
    pose: fillFullPose(last.pose),
    root: {
      pos: last.root?.pos
        ? [last.root.pos[0], last.root.pos[1], last.root.pos[2]]
        : [0, 0, 0],
      rotY: last.root?.rotY ?? 0,
    },
    hands: { ...resolvedHands[lastIdx] },
  };
}

/**
 * Returns the active 口令 / cue at beat `tBeats` (latest cue with cue.t <= wrapped t).
 */
export function getActiveCue(
  motion: Motion,
  tBeats: number,
): { t: number; text: string; index: number } | undefined {
  if (!motion.cues || motion.cues.length === 0) return undefined;
  const t =
    motion.beats > 0
      ? motion.loop
        ? ((tBeats % motion.beats) + motion.beats) % motion.beats
        : Math.max(0, Math.min(motion.beats, tBeats))
      : 0;

  let activeIdx = 0;
  let activeT = -Infinity;
  for (let i = 0; i < motion.cues.length; i++) {
    const c = motion.cues[i];
    if (c.t <= t + 1e-6 && c.t >= activeT) {
      activeT = c.t;
      activeIdx = i;
    }
  }
  return { ...motion.cues[activeIdx], index: activeIdx };
}

/**
 * Returns the choreographed gaze instruction (`PoseKey.gaze`) active at beat `tBeats`,
 * picking the nearest preceding keyframe (or closest keyframe near transitions) so
 * eye-gaze animation honors authentic Chinese dance "手眼相随 / 留头甩头" direction.
 */
export function getActiveGaze(motion: Motion, tBeats: number): string | undefined {
  if (!motion.keys || motion.keys.length === 0) return undefined;
  const t =
    motion.beats > 0
      ? motion.loop
        ? ((tBeats % motion.beats) + motion.beats) % motion.beats
        : Math.max(0, Math.min(motion.beats, tBeats))
      : 0;

  let activeGaze: string | undefined = motion.keys[0].gaze;
  let activeT = -Infinity;
  for (let i = 0; i < motion.keys.length; i++) {
    const k = motion.keys[i];
    if (k.gaze && k.t <= t + 0.15 && k.t >= activeT) {
      activeT = k.t;
      activeGaze = k.gaze;
    }
  }
  return activeGaze;
}

/**
 * Selects the most expressive keyframe timestamp (max total joint rotation magnitude)
 * for static thumbnail previews when no explicit `t` is given.
 */
export function getPeakPoseTime(motion: Motion): number {
  if (!motion.keys || motion.keys.length === 0) return 0;
  let bestT = motion.keys[0].t;
  let bestScore = -1;
  for (const key of motion.keys) {
    let mag = Math.abs(key.root?.rotY ?? 0) * 0.5;
    for (const j of ALL_JOINTS) {
      const r = key.pose[j];
      if (!r) continue;
      mag += Math.abs(r[0]) + Math.abs(r[1]) + Math.abs(r[2]);
    }
    if (mag > bestScore) {
      bestScore = mag;
      bestT = key.t;
    }
  }
  return bestT;
}
