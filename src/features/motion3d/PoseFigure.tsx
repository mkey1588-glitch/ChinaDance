import { useId, useMemo, type ReactElement } from 'react';
import type { JointName, Motion, Pose } from '@/core/types';
import { getMotion } from '@/content/motions';
import {
  HAND_TIP_LOCAL_OFFSET,
  HEAD_CROWN_LOCAL_OFFSET,
  computeJointWorldTransforms,
  getPeakPoseTime,
  mirrorPose,
  mirrorRoot,
  poseToLandmarks,
  samplePose,
  type Mat3,
  type Vec3,
} from './kinematics';

export interface PoseFigureProps {
  motionId: string;
  motion?: Motion;
  pose?: Pose;
  root?: { pos?: Vec3; rotY?: number };
  /** Beat time to sample. If omitted, selects the most expressive peak pose in the motion. */
  t?: number;
  /** Render width/height in px (default: 140). */
  size?: number;
  /** 2D projection view angle (default: 'front'). */
  view?: 'front' | 'side' | 'back' | 'three-quarter';
  /** Render mirrored pose. */
  mirror?: boolean;
  /** Show subtle joint indicator dots. */
  showJoints?: boolean;
  /** Optional joints to highlight in vermilion (e.g. scoring focus joints). */
  highlightJoints?: JointName[];
  className?: string;
}

function transformOffset(rot: Mat3, offset: Vec3, origin: Vec3): Vec3 {
  return [
    origin[0] + rot[0] * offset[0] + rot[1] * offset[1] + rot[2] * offset[2],
    origin[1] + rot[3] * offset[0] + rot[4] * offset[1] + rot[5] * offset[2],
    origin[2] + rot[6] * offset[0] + rot[7] * offset[1] + rot[8] * offset[2],
  ];
}

interface ProjectedPt {
  u: number;
  v: number;
  depth: number;
}

interface SvgPt {
  x: number;
  y: number;
  depth: number;
}

function projectPoint(p: Vec3, view: NonNullable<PoseFigureProps['view']>): ProjectedPt {
  const [x, y, z] = p;
  switch (view) {
    case 'side':
      return { u: z, v: -y, depth: -x };
    case 'back':
      return { u: -x, v: -y, depth: -z };
    case 'three-quarter': {
      const a = -0.46;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      return { u: x * ca + z * sa, v: -y, depth: -x * sa + z * ca };
    }
    case 'front':
    default:
      return { u: x, v: -y, depth: z };
  }
}

/**
 * Builds a smooth continuous calligraphic tapered silhouette along a multi-joint chain
 * (e.g., shoulder -> elbow -> wrist -> fingertip) using perpendicular normals and
 * quadratic Bezier curves across joints so limbs look slender, fluid, and human.
 */
function buildOrganicChainPath(points: readonly SvgPt[], radii: readonly number[]): string {
  const n = points.length;
  if (n < 2) return '';

  const leftSide: Array<[number, number]> = [];
  const rightSide: Array<[number, number]> = [];

  for (let i = 0; i < n; i++) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(n - 1, i + 1)];
    let dx = next.x - prev.x;
    let dy = next.y - prev.y;
    let len = Math.hypot(dx, dy);
    if (len < 0.4) {
      const alt = i > 0 ? points[i - 1] : points[Math.min(n - 1, i + 1)];
      dx = points[i].x - alt.x;
      dy = points[i].y - alt.y;
      len = Math.hypot(dx, dy);
    }
    if (len < 0.4) {
      dx = 0;
      dy = 1;
      len = 1;
    }
    const nx = -dy / len;
    const ny = dx / len;
    const r = radii[i];
    leftSide.push([points[i].x + nx * r, points[i].y + ny * r]);
    rightSide.push([points[i].x - nx * r, points[i].y - ny * r]);
  }

  const fmt = (v: number) => v.toFixed(1);
  const parts: string[] = [];

  parts.push(`M ${fmt(leftSide[0][0])} ${fmt(leftSide[0][1])}`);
  for (let i = 1; i < n - 1; i++) {
    const mx = (leftSide[i][0] + leftSide[i + 1][0]) * 0.5;
    const my = (leftSide[i][1] + leftSide[i + 1][1]) * 0.5;
    parts.push(`Q ${fmt(leftSide[i][0])} ${fmt(leftSide[i][1])} ${fmt(mx)} ${fmt(my)}`);
  }
  parts.push(`L ${fmt(leftSide[n - 1][0])} ${fmt(leftSide[n - 1][1])}`);

  // Delicate tapered dancer fingertip / pointed toe cap
  const tip = points[n - 1];
  const tipR = Math.max(0.65, radii[n - 1]);
  const prevTip = points[n - 2];
  const tdx = tip.x - prevTip.x;
  const tdy = tip.y - prevTip.y;
  const tlen = Math.hypot(tdx, tdy) || 1;
  const tipCtrlX = tip.x + (tdx / tlen) * tipR * 1.9;
  const tipCtrlY = tip.y + (tdy / tlen) * tipR * 1.9;
  parts.push(
    `Q ${fmt(tipCtrlX)} ${fmt(tipCtrlY)} ${fmt(rightSide[n - 1][0])} ${fmt(rightSide[n - 1][1])}`,
  );

  for (let i = n - 2; i >= 1; i--) {
    const mx = (rightSide[i][0] + rightSide[i - 1][0]) * 0.5;
    const my = (rightSide[i][1] + rightSide[i - 1][1]) * 0.5;
    parts.push(`Q ${fmt(rightSide[i][0])} ${fmt(rightSide[i][1])} ${fmt(mx)} ${fmt(my)}`);
  }
  parts.push(`L ${fmt(rightSide[0][0])} ${fmt(rightSide[0][1])}`);

  const base = points[0];
  const baseR = radii[0];
  const nextBase = points[1];
  const bdx = base.x - nextBase.x;
  const bdy = base.y - nextBase.y;
  const blen = Math.hypot(bdx, bdy) || 1;
  const baseCtrlX = base.x + (bdx / blen) * baseR * 1.05;
  const baseCtrlY = base.y + (bdy / blen) * baseR * 1.05;
  parts.push(
    `Q ${fmt(baseCtrlX)} ${fmt(baseCtrlY)} ${fmt(leftSide[0][0])} ${fmt(leftSide[0][1])} Z`,
  );

  return parts.join(' ');
}

const JOINT_TO_LANDMARK: Partial<Record<JointName, keyof ReturnType<typeof poseToLandmarks>>> = {
  head: 'nose',
  lUpperArm: 'l_shoulder',
  rUpperArm: 'r_shoulder',
  lForearm: 'l_elbow',
  rForearm: 'r_elbow',
  lHand: 'l_wrist',
  rHand: 'r_wrist',
  lThigh: 'l_hip',
  rThigh: 'r_hip',
  lShin: 'l_knee',
  rShin: 'r_knee',
  lFoot: 'l_ankle',
  rFoot: 'r_ankle',
};

interface LayerDrawable {
  key: string;
  depth: number;
  d: string;
  fill: string;
  opacity: number;
}

/**
 * Pure SVG 2D Chinese ink-wash classical dancer figure (水墨丹青舞姿剪影)
 * computed directly from kinematics with slender calligraphic Bezier curves
 * and translucent layered gauze dance skirt.
 * ZERO Three.js dependency — safe for catalog cards, lesson blocks, and coach hubs.
 */
export function PoseFigure({
  motionId,
  motion: motionProp,
  pose: poseProp,
  root: rootProp,
  t,
  size = 140,
  view = 'front',
  mirror = false,
  showJoints = false,
  highlightJoints,
  className = '',
}: PoseFigureProps): ReactElement {
  const uid = useId().replace(/:/g, '');
  const resolvedMotion = motionProp ?? getMotion(motionId);

  const auraId = `wy-aura-${uid}`;
  const tunicGradId = `wy-tunic-${uid}`;
  const skirtGradId = `wy-skirt-${uid}`;
  const veilGradId = `wy-veil-${uid}`;
  const limbInkId = `wy-limb-${uid}`;

  const figureData = useMemo(() => {
    let activePose: Pose = poseProp ?? {};
    let activeRoot: { pos: Vec3; rotY: number } = {
      pos: rootProp?.pos ? [...rootProp.pos] : [0, 0, 0],
      rotY: rootProp?.rotY ?? 0,
    };

    if (!poseProp && resolvedMotion) {
      const sampleBeat = t !== undefined ? t : getPeakPoseTime(resolvedMotion);
      const sampled = samplePose(resolvedMotion, sampleBeat);
      activePose = sampled.pose;
      activeRoot = sampled.root;
    }

    if (mirror) {
      activePose = mirrorPose(activePose);
      activeRoot = mirrorRoot(activeRoot);
    }

    const transforms = computeJointWorldTransforms(activePose, activeRoot);
    const lm = poseToLandmarks(activePose, activeRoot);

    const headCenter = transformOffset(transforms.head.rot, [0, 0.056, 0.005], transforms.head.pos);
    const headCrown = transformOffset(transforms.head.rot, HEAD_CROWN_LOCAL_OFFSET, transforms.head.pos);
    // Classical high chignon bun positioned gracefully above/behind crown (never overlaps front of face!)
    const hairBun = transformOffset(transforms.head.rot, [0, 0.145, -0.048], transforms.head.pos);
    const hairpinTip = transformOffset(transforms.head.rot, [0.065, 0.175, -0.052], transforms.head.pos);
    const hairRibbonEnd = transformOffset(transforms.head.rot, [0.032, 0.045, -0.14], transforms.head.pos);
    const lHandTip = transformOffset(transforms.lHand.rot, HAND_TIP_LOCAL_OFFSET, transforms.lHand.pos);
    const rHandTip = transformOffset(transforms.rHand.rot, HAND_TIP_LOCAL_OFFSET, transforms.rHand.pos);
    const floorCenter: Vec3 = [activeRoot.pos[0], 0, activeRoot.pos[2]];

    const pts = {
      headCenter: projectPoint(headCenter, view),
      headCrown: projectPoint(headCrown, view),
      hairBun: projectPoint(hairBun, view),
      hairpinTip: projectPoint(hairpinTip, view),
      hairRibbonEnd: projectPoint(hairRibbonEnd, view),
      neck: projectPoint(transforms.neck.pos, view),
      chest: projectPoint(transforms.chest.pos, view),
      spine: projectPoint(transforms.spine.pos, view),
      pelvis: projectPoint(transforms.pelvis.pos, view),
      lShoulder: projectPoint(lm.l_shoulder, view),
      rShoulder: projectPoint(lm.r_shoulder, view),
      lElbow: projectPoint(lm.l_elbow, view),
      rElbow: projectPoint(lm.r_elbow, view),
      lWrist: projectPoint(lm.l_wrist, view),
      rWrist: projectPoint(lm.r_wrist, view),
      lHandTip: projectPoint(lHandTip, view),
      rHandTip: projectPoint(rHandTip, view),
      lHip: projectPoint(lm.l_hip, view),
      rHip: projectPoint(lm.r_hip, view),
      lKnee: projectPoint(lm.l_knee, view),
      rKnee: projectPoint(lm.r_knee, view),
      lAnkle: projectPoint(lm.l_ankle, view),
      rAnkle: projectPoint(lm.r_ankle, view),
      lFootIndex: projectPoint(lm.l_foot_index, view),
      rFootIndex: projectPoint(lm.r_foot_index, view),
      nose: projectPoint(lm.nose, view),
      floor: projectPoint(floorCenter, view),
    };

    const allPts = Object.values(pts);
    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;
    for (const p of allPts) {
      if (p.u < minU) minU = p.u;
      if (p.u > maxU) maxU = p.u;
      if (p.v < minV) minV = p.v;
      if (p.v > maxV) maxV = p.v;
    }

    const spanU = Math.max(maxU - minU, 0.72);
    const spanV = Math.max(maxV - minV, 1.56);
    const padX = 24;
    const padY = 18;
    const vw = 160;
    const vh = 180;
    const scale = Math.min((vw - padX * 2) / spanU, (vh - padY * 2) / spanV);
    const midU = (minU + maxU) / 2;
    const midV = (minV + maxV) / 2;

    const toSvg = (p: ProjectedPt): SvgPt => ({
      x: vw / 2 + (p.u - midU) * scale,
      y: vh / 2 + (p.v - midV) * scale,
      depth: p.depth,
    });

    const m = Object.fromEntries(
      Object.entries(pts).map(([k, p]) => [k, toSvg(p)]),
    ) as Record<keyof typeof pts, SvgPt>;

    const bodyDepth = m.pelvis.depth;
    const limbOpacity = (d: number) => (d < bodyDepth - 0.08 ? 0.44 : 0.78);

    // Slender, elongated calligraphic classical dancer limb curves
    const layers: LayerDrawable[] = [
      {
        key: 'lLeg',
        depth: (m.lHip.depth + m.lKnee.depth + m.lAnkle.depth) / 3,
        d: buildOrganicChainPath([m.lHip, m.lKnee, m.lAnkle, m.lFootIndex], [4.5, 2.9, 1.7, 0.95]),
        fill: `url(#${limbInkId})`,
        opacity: limbOpacity((m.lHip.depth + m.lKnee.depth) * 0.5),
      },
      {
        key: 'rLeg',
        depth: (m.rHip.depth + m.rKnee.depth + m.rAnkle.depth) / 3,
        d: buildOrganicChainPath([m.rHip, m.rKnee, m.rAnkle, m.rFootIndex], [4.5, 2.9, 1.7, 0.95]),
        fill: `url(#${limbInkId})`,
        opacity: limbOpacity((m.rHip.depth + m.rKnee.depth) * 0.5),
      },
      {
        key: 'lArm',
        depth: (m.lShoulder.depth + m.lElbow.depth + m.lWrist.depth) / 3,
        d: buildOrganicChainPath([m.lShoulder, m.lElbow, m.lWrist, m.lHandTip], [2.7, 2.0, 1.35, 0.65]),
        fill: 'var(--wy-indigo, #2F4F5F)',
        opacity: limbOpacity((m.lElbow.depth + m.lWrist.depth) * 0.5) * 0.92,
      },
      {
        key: 'rArm',
        depth: (m.rShoulder.depth + m.rElbow.depth + m.rWrist.depth) / 3,
        d: buildOrganicChainPath([m.rShoulder, m.rElbow, m.rWrist, m.rHandTip], [2.7, 2.0, 1.35, 0.65]),
        fill: 'var(--wy-indigo, #2F4F5F)',
        opacity: limbOpacity((m.rElbow.depth + m.rWrist.depth) * 0.5) * 0.92,
      },
      {
        key: 'neck',
        depth: m.neck.depth - 0.01,
        d: buildOrganicChainPath([m.neck, m.headCenter], [2.3, 1.9]),
        fill: 'currentColor',
        opacity: 0.74,
      },
    ];

    const backLayers = layers.filter((l) => l.depth < bodyDepth - 0.03).sort((a, b) => a.depth - b.depth);
    const frontLayers = layers.filter((l) => l.depth >= bodyDepth - 0.03).sort((a, b) => a.depth - b.depth);

    // Sculpted slender hourglass bodice torso (收腰挺拔)
    const shHalfX = (m.lShoulder.x - m.rShoulder.x) * 0.21;
    const waistL = { x: m.spine.x + shHalfX, y: m.spine.y };
    const waistR = { x: m.spine.x - shHalfX, y: m.spine.y };
    const torsoPath = `M ${m.lShoulder.x.toFixed(1)} ${m.lShoulder.y.toFixed(1)} Q ${m.neck.x.toFixed(1)} ${(m.neck.y + 3.5).toFixed(1)} ${m.rShoulder.x.toFixed(1)} ${m.rShoulder.y.toFixed(1)} Q ${waistR.x.toFixed(1)} ${waistR.y.toFixed(1)} ${m.rHip.x.toFixed(1)} ${m.rHip.y.toFixed(1)} Q ${m.pelvis.x.toFixed(1)} ${(m.pelvis.y + 2.5).toFixed(1)} ${m.lHip.x.toFixed(1)} ${m.lHip.y.toFixed(1)} Q ${waistL.x.toFixed(1)} ${waistL.y.toFixed(1)} ${m.lShoulder.x.toFixed(1)} ${m.lShoulder.y.toFixed(1)} Z`;

    // Two-layer flowing translucent ink-wash gauze dance skirt (水墨飘纱裙)
    const flareDirL = m.lHip.x >= m.rHip.x ? 1 : -1;
    const hemL = {
      x: m.lHip.x + (m.lKnee.x - m.lHip.x) * 0.5 + flareDirL * 10,
      y: m.lHip.y + Math.max(16, (m.lKnee.y - m.lHip.y) * 0.58),
    };
    const hemR = {
      x: m.rHip.x + (m.rKnee.x - m.rHip.x) * 0.5 - flareDirL * 10,
      y: m.rHip.y + Math.max(16, (m.rKnee.y - m.rHip.y) * 0.58),
    };
    const skirtPath = `M ${waistL.x.toFixed(1)} ${(waistL.y + 1).toFixed(1)} Q ${(m.lHip.x + flareDirL * 3).toFixed(1)} ${(m.lHip.y + 5).toFixed(1)} ${hemL.x.toFixed(1)} ${hemL.y.toFixed(1)} Q ${((hemL.x + hemR.x) * 0.5).toFixed(1)} ${(Math.max(hemL.y, hemR.y) + 6).toFixed(1)} ${hemR.x.toFixed(1)} ${hemR.y.toFixed(1)} Q ${(m.rHip.x - flareDirL * 3).toFixed(1)} ${(m.rHip.y + 5).toFixed(1)} ${waistR.x.toFixed(1)} ${(waistR.y + 1).toFixed(1)} Z`;

    const veilHemL = { x: hemL.x + flareDirL * 6, y: hemL.y + 5 };
    const veilHemR = { x: hemR.x - flareDirL * 6, y: hemR.y + 5 };
    const veilPath = `M ${waistL.x.toFixed(1)} ${(waistL.y + 1.5).toFixed(1)} Q ${(m.lHip.x + flareDirL * 7).toFixed(1)} ${(m.lHip.y + 6).toFixed(1)} ${veilHemL.x.toFixed(1)} ${veilHemL.y.toFixed(1)} Q ${((veilHemL.x + veilHemR.x) * 0.5).toFixed(1)} ${(Math.max(veilHemL.y, veilHemR.y) + 7).toFixed(1)} ${veilHemR.x.toFixed(1)} ${veilHemR.y.toFixed(1)} Q ${(m.rHip.x - flareDirL * 7).toFixed(1)} ${(m.rHip.y + 6).toFixed(1)} ${waistR.x.toFixed(1)} ${(waistR.y + 1.5).toFixed(1)} Z`;

    // Delicate calligraphic 朱红 silk waist ribbon + soft trailing sash tail
    const sashPath = `M ${waistL.x.toFixed(1)} ${(waistL.y + 1).toFixed(1)} Q ${m.spine.x.toFixed(1)} ${(m.spine.y + 3.2).toFixed(1)} ${waistR.x.toFixed(1)} ${(waistR.y + 1).toFixed(1)}`;
    const sashTailPath = `M ${waistL.x.toFixed(1)} ${(waistL.y + 1.5).toFixed(1)} Q ${(waistL.x + flareDirL * 5).toFixed(1)} ${(waistL.y + 12).toFixed(1)} ${(hemL.x * 0.62 + waistL.x * 0.38).toFixed(1)} ${(hemL.y - 1).toFixed(1)}`;

    // Portrait oval head tilted cleanly along neck -> crown vector
    const headAngleDeg =
      (Math.atan2(m.headCrown.x - m.headCenter.x, -(m.headCrown.y - m.headCenter.y)) * 180) /
      Math.PI;
    const headRy = Math.max(6.8, Math.min(10.8, 0.088 * scale));
    const headRx = headRy * 0.78;
    const bunR = headRy * 0.44;

    const hairRibbonPath = `M ${m.hairBun.x.toFixed(1)} ${m.hairBun.y.toFixed(1)} Q ${((m.hairBun.x + m.hairRibbonEnd.x) * 0.5 + 3).toFixed(1)} ${((m.hairBun.y + m.hairRibbonEnd.y) * 0.5).toFixed(1)} ${m.hairRibbonEnd.x.toFixed(1)} ${m.hairRibbonEnd.y.toFixed(1)}`;
    const hairpinPath = `M ${m.hairBun.x.toFixed(1)} ${m.hairBun.y.toFixed(1)} L ${m.hairpinTip.x.toFixed(1)} ${m.hairpinTip.y.toFixed(1)}`;

    const highlightedPts: Array<{ key: string; x: number; y: number }> = [];
    if (highlightJoints && highlightJoints.length > 0) {
      for (const j of highlightJoints) {
        const lmKey = JOINT_TO_LANDMARK[j];
        if (lmKey) {
          const p = toSvg(projectPoint(lm[lmKey], view));
          highlightedPts.push({ key: j, x: p.x, y: p.y });
        } else {
          const p = toSvg(projectPoint(transforms[j].pos, view));
          highlightedPts.push({ key: j, x: p.x, y: p.y });
        }
      }
    }

    const lowestFootY = Math.max(m.lFootIndex.y, m.rFootIndex.y, m.lAnkle.y, m.rAnkle.y);

    return {
      m,
      backLayers,
      frontLayers,
      torsoPath,
      skirtPath,
      veilPath,
      sashPath,
      sashTailPath,
      hairRibbonPath,
      hairpinPath,
      headRx,
      headRy,
      headAngleDeg,
      bunR,
      highlightedPts,
      lowestFootY,
      title: resolvedMotion?.name ?? motionId,
    };
  }, [resolvedMotion, poseProp, rootProp, t, view, mirror, highlightJoints, motionId, limbInkId]);

  const {
    m,
    backLayers,
    frontLayers,
    torsoPath,
    skirtPath,
    veilPath,
    sashPath,
    sashTailPath,
    hairRibbonPath,
    hairpinPath,
    headRx,
    headRy,
    headAngleDeg,
    bunR,
    highlightedPts,
    lowestFootY,
    title,
  } = figureData;

  const bunBehindHead = m.hairBun.depth < m.headCenter.depth;

  return (
    <svg
      width={size}
      height={Math.round(size * 1.125)}
      viewBox="0 0 160 180"
      role="img"
      aria-label={`中国舞动作姿态示意：${title}`}
      className={`select-none rounded-xl bg-paper-subtle/75 text-ink ${className}`}
    >
      <defs>
        <radialGradient id={auraId} cx="50%" cy="46%" r="52%">
          <stop offset="0%" stopColor="var(--wy-indigo, currentColor)" stopOpacity="0.1" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={limbInkId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.82" />
          <stop offset="100%" stopColor="var(--wy-indigo, currentColor)" stopOpacity="0.72" />
        </linearGradient>
        <linearGradient id={tunicGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--wy-indigo, currentColor)" stopOpacity="0.78" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.86" />
        </linearGradient>
        <linearGradient id={skirtGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--wy-indigo, currentColor)" stopOpacity="0.48" />
          <stop offset="100%" stopColor="var(--wy-indigo, currentColor)" stopOpacity="0.12" />
        </linearGradient>
        <linearGradient id={veilGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--wy-indigo, currentColor)" stopOpacity="0.22" />
          <stop offset="100%" stopColor="var(--wy-indigo, currentColor)" stopOpacity="0.03" />
        </linearGradient>
      </defs>

      {/* Subtle 宣纸 ink-wash studio backdrop glow */}
      <rect x="0" y="0" width="160" height="180" rx="14" fill={`url(#${auraId})`} />

      {/* Ground contact shadow under dancer's feet */}
      <ellipse
        cx={m.floor.x}
        cy={Math.min(169, Math.max(m.floor.y + 3, lowestFootY + 3))}
        rx="26"
        ry="3.6"
        fill="currentColor"
        opacity="0.09"
      />

      {/* High classical chignon bun + delicate silk hairpin & ribbon (rendered BEHIND head in front view so it never overlaps the face!) */}
      {bunBehindHead && (
        <g opacity="0.82">
          <path
            d={hairRibbonPath}
            fill="none"
            stroke="var(--wy-vermilion, #C8102E)"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.6"
          />
          <path
            d={hairpinPath}
            fill="none"
            stroke="var(--wy-vermilion, #C8102E)"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.72"
          />
          <circle cx={m.hairBun.x} cy={m.hairBun.y} r={bunR} fill="currentColor" />
        </g>
      )}

      {/* Outer translucent ink-wash gauze veil flare */}
      <path d={veilPath} fill={`url(#${veilGradId})`} />

      {/* Back-depth slender calligraphic limbs */}
      {backLayers.map((layer) => (
        <path
          key={layer.key}
          d={layer.d}
          fill={layer.fill}
          opacity={layer.opacity}
        />
      ))}

      {/* Inner flowing translucent ink-mist dance skirt */}
      <path d={skirtPath} fill={`url(#${skirtGradId})`} />

      {/* Sculpted classical dancer bodice torso */}
      <path d={torsoPath} fill={`url(#${tunicGradId})`} />

      {/* Delicate 朱红 vermilion silk waist ribbon + soft trailing sash */}
      <path
        d={sashTailPath}
        fill="none"
        stroke="var(--wy-vermilion, #C8102E)"
        strokeWidth="1.45"
        strokeLinecap="round"
        opacity="0.65"
      />
      <path
        d={sashPath}
        fill="none"
        stroke="var(--wy-vermilion, #C8102E)"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.86"
      />

      {/* Front-depth slender calligraphic limbs */}
      {frontLayers.map((layer) => (
        <path
          key={layer.key}
          d={layer.d}
          fill={layer.fill}
          opacity={layer.opacity}
        />
      ))}

      {/* Graceful sculpted portrait oval head */}
      <ellipse
        cx={m.headCenter.x}
        cy={m.headCenter.y}
        rx={headRx}
        ry={headRy}
        transform={`rotate(${headAngleDeg.toFixed(1)} ${m.headCenter.x.toFixed(1)} ${m.headCenter.y.toFixed(1)})`}
        fill="currentColor"
        opacity="0.86"
      />

      {/* High classical chignon bun + hairpin (when viewed from back or side) */}
      {!bunBehindHead && (
        <g opacity="0.88">
          <path
            d={hairpinPath}
            fill="none"
            stroke="var(--wy-vermilion, #C8102E)"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.78"
          />
          <circle cx={m.hairBun.x} cy={m.hairBun.y} r={bunR} fill="currentColor" />
          <path
            d={hairRibbonPath}
            fill="none"
            stroke="var(--wy-vermilion, #C8102E)"
            strokeWidth="1.3"
            strokeLinecap="round"
            opacity="0.74"
          />
        </g>
      )}

      {/* Optional subtle anatomical joint markers */}
      {showJoints &&
        [
          m.lShoulder,
          m.rShoulder,
          m.lElbow,
          m.rElbow,
          m.lWrist,
          m.rWrist,
          m.lKnee,
          m.rKnee,
        ].map((p, idx) => (
          <circle
            key={idx}
            cx={p.x}
            cy={p.y}
            r="1.9"
            fill="var(--wy-paper-elevated, #FFFDF8)"
            stroke="var(--wy-indigo, #2F4F5F)"
            strokeWidth="1"
          />
        ))}

      {/* Subtle delicate focus halos for highlighted scoring joints (never blot out silhouette on small cards) */}
      {highlightedPts.map((hp) => (
        <g key={hp.key}>
          <circle
            cx={hp.x}
            cy={hp.y}
            r="4.0"
            fill="var(--wy-vermilion, #C8102E)"
            opacity="0.14"
          />
          <circle
            cx={hp.x}
            cy={hp.y}
            r="1.9"
            fill="none"
            stroke="var(--wy-vermilion, #C8102E)"
            strokeWidth="1.0"
            opacity="0.76"
          />
        </g>
      ))}
    </svg>
  );
}
