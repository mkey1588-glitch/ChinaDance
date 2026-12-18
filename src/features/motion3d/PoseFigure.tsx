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
 * quadratic Bezier curves across joints so limbs look fluid and human, never segmented sticks.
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
      // Fallback tangent from adjacent segment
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

  // Start at proximal left side
  parts.push(`M ${fmt(leftSide[0][0])} ${fmt(leftSide[0][1])}`);

  // Smooth curve down left edge
  for (let i = 1; i < n - 1; i++) {
    const mx = (leftSide[i][0] + leftSide[i + 1][0]) * 0.5;
    const my = (leftSide[i][1] + leftSide[i + 1][1]) * 0.5;
    parts.push(`Q ${fmt(leftSide[i][0])} ${fmt(leftSide[i][1])} ${fmt(mx)} ${fmt(my)}`);
  }
  parts.push(`L ${fmt(leftSide[n - 1][0])} ${fmt(leftSide[n - 1][1])}`);

  // Delicate rounded / tapered tip cap
  const tip = points[n - 1];
  const tipR = Math.max(0.8, radii[n - 1]);
  const prevTip = points[n - 2];
  const tdx = tip.x - prevTip.x;
  const tdy = tip.y - prevTip.y;
  const tlen = Math.hypot(tdx, tdy) || 1;
  const tipCtrlX = tip.x + (tdx / tlen) * tipR * 1.45;
  const tipCtrlY = tip.y + (tdy / tlen) * tipR * 1.45;
  parts.push(
    `Q ${fmt(tipCtrlX)} ${fmt(tipCtrlY)} ${fmt(rightSide[n - 1][0])} ${fmt(rightSide[n - 1][1])}`,
  );

  // Smooth curve back up right edge
  for (let i = n - 2; i >= 1; i--) {
    const mx = (rightSide[i][0] + rightSide[i - 1][0]) * 0.5;
    const my = (rightSide[i][1] + rightSide[i - 1][1]) * 0.5;
    parts.push(`Q ${fmt(rightSide[i][0])} ${fmt(rightSide[i][1])} ${fmt(mx)} ${fmt(my)}`);
  }
  parts.push(`L ${fmt(rightSide[0][0])} ${fmt(rightSide[0][1])}`);

  // Rounded proximal shoulder/hip cap
  const base = points[0];
  const baseR = radii[0];
  const nextBase = points[1];
  const bdx = base.x - nextBase.x;
  const bdy = base.y - nextBase.y;
  const blen = Math.hypot(bdx, bdy) || 1;
  const baseCtrlX = base.x + (bdx / blen) * baseR * 1.15;
  const baseCtrlY = base.y + (bdy / blen) * baseR * 1.15;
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
 * Pure SVG 2D Chinese ink-wash classical dancer figure (水墨舞姿剪影)
 * computed directly from kinematics with smooth continuous Bezier body curves.
 * ZERO Three.js dependency — safe for catalog cards, lesson blocks, and search lists.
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
    const hairBun = transformOffset(transforms.head.rot, [0, 0.108, -0.078], transforms.head.pos);
    const hairRibbonEnd = transformOffset(transforms.head.rot, [0.02, 0.03, -0.145], transforms.head.pos);
    const lHandTip = transformOffset(transforms.lHand.rot, HAND_TIP_LOCAL_OFFSET, transforms.lHand.pos);
    const rHandTip = transformOffset(transforms.rHand.rot, HAND_TIP_LOCAL_OFFSET, transforms.rHand.pos);
    const floorCenter: Vec3 = [activeRoot.pos[0], 0, activeRoot.pos[2]];

    const pts = {
      headCenter: projectPoint(headCenter, view),
      headCrown: projectPoint(headCrown, view),
      hairBun: projectPoint(hairBun, view),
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
    const limbOpacity = (d: number) => (d < bodyDepth - 0.08 ? 0.54 : 0.88);

    // Build smooth continuous Bezier limb silhouettes (arms & legs)
    const layers: LayerDrawable[] = [
      {
        key: 'lLeg',
        depth: (m.lHip.depth + m.lKnee.depth + m.lAnkle.depth) / 3,
        d: buildOrganicChainPath([m.lHip, m.lKnee, m.lAnkle, m.lFootIndex], [5.8, 3.8, 2.3, 1.4]),
        fill: 'currentColor',
        opacity: limbOpacity((m.lHip.depth + m.lKnee.depth) * 0.5),
      },
      {
        key: 'rLeg',
        depth: (m.rHip.depth + m.rKnee.depth + m.rAnkle.depth) / 3,
        d: buildOrganicChainPath([m.rHip, m.rKnee, m.rAnkle, m.rFootIndex], [5.8, 3.8, 2.3, 1.4]),
        fill: 'currentColor',
        opacity: limbOpacity((m.rHip.depth + m.rKnee.depth) * 0.5),
      },
      {
        key: 'lArm',
        depth: (m.lShoulder.depth + m.lElbow.depth + m.lWrist.depth) / 3,
        d: buildOrganicChainPath([m.lShoulder, m.lElbow, m.lWrist, m.lHandTip], [3.6, 2.7, 1.9, 0.9]),
        fill: 'var(--wy-indigo, #2F4F5F)',
        opacity: limbOpacity((m.lElbow.depth + m.lWrist.depth) * 0.5),
      },
      {
        key: 'rArm',
        depth: (m.rShoulder.depth + m.rElbow.depth + m.rWrist.depth) / 3,
        d: buildOrganicChainPath([m.rShoulder, m.rElbow, m.rWrist, m.rHandTip], [3.6, 2.7, 1.9, 0.9]),
        fill: 'var(--wy-indigo, #2F4F5F)',
        opacity: limbOpacity((m.rElbow.depth + m.rWrist.depth) * 0.5),
      },
      {
        key: 'neck',
        depth: m.neck.depth - 0.01,
        d: buildOrganicChainPath([m.neck, m.headCenter], [3.1, 2.6]),
        fill: 'currentColor',
        opacity: 0.84,
      },
    ];

    const backLayers = layers.filter((l) => l.depth < bodyDepth - 0.03).sort((a, b) => a.depth - b.depth);
    const frontLayers = layers.filter((l) => l.depth >= bodyDepth - 0.03).sort((a, b) => a.depth - b.depth);

    // Graceful hourglass dancer tunic torso path
    const waistL = {
      x: m.spine.x + (m.lShoulder.x - m.rShoulder.x) * 0.24,
      y: m.spine.y,
    };
    const waistR = {
      x: m.spine.x - (m.lShoulder.x - m.rShoulder.x) * 0.24,
      y: m.spine.y,
    };
    const torsoPath = `M ${m.lShoulder.x.toFixed(1)} ${m.lShoulder.y.toFixed(1)} Q ${m.neck.x.toFixed(1)} ${(m.neck.y + 3).toFixed(1)} ${m.rShoulder.x.toFixed(1)} ${m.rShoulder.y.toFixed(1)} Q ${waistR.x.toFixed(1)} ${waistR.y.toFixed(1)} ${m.rHip.x.toFixed(1)} ${m.rHip.y.toFixed(1)} Q ${m.pelvis.x.toFixed(1)} ${(m.pelvis.y + 3).toFixed(1)} ${m.lHip.x.toFixed(1)} ${m.lHip.y.toFixed(1)} Q ${waistL.x.toFixed(1)} ${waistL.y.toFixed(1)} ${m.lShoulder.x.toFixed(1)} ${m.lShoulder.y.toFixed(1)} Z`;

    // Flowing translucent ink-mist dance skirt flare following hips & knees
    const hemL = {
      x: m.lHip.x + (m.lKnee.x - m.lHip.x) * 0.42 + (m.lHip.x >= m.rHip.x ? 7 : -7),
      y: m.lHip.y + Math.max(12, (m.lKnee.y - m.lHip.y) * 0.46),
    };
    const hemR = {
      x: m.rHip.x + (m.rKnee.x - m.rHip.x) * 0.42 + (m.rHip.x >= m.lHip.x ? 7 : -7),
      y: m.rHip.y + Math.max(12, (m.rKnee.y - m.rHip.y) * 0.46),
    };
    const skirtPath = `M ${waistL.x.toFixed(1)} ${(waistL.y + 1).toFixed(1)} Q ${m.lHip.x.toFixed(1)} ${(m.lHip.y + 4).toFixed(1)} ${hemL.x.toFixed(1)} ${hemL.y.toFixed(1)} Q ${((hemL.x + hemR.x) * 0.5).toFixed(1)} ${(Math.max(hemL.y, hemR.y) + 5).toFixed(1)} ${hemR.x.toFixed(1)} ${hemR.y.toFixed(1)} Q ${m.rHip.x.toFixed(1)} ${(m.rHip.y + 4).toFixed(1)} ${waistR.x.toFixed(1)} ${(waistR.y + 1).toFixed(1)} Z`;

    // Flowing vermilion waist sash ribbon + delicate trailing end
    const sashPath = `M ${waistL.x.toFixed(1)} ${(waistL.y + 1.5).toFixed(1)} Q ${m.spine.x.toFixed(1)} ${(m.spine.y + 4).toFixed(1)} ${waistR.x.toFixed(1)} ${(waistR.y + 1.5).toFixed(1)}`;
    const sashTailPath = `M ${waistL.x.toFixed(1)} ${(waistL.y + 2).toFixed(1)} Q ${(waistL.x + (waistL.x - m.spine.x) * 0.4).toFixed(1)} ${(waistL.y + 12).toFixed(1)} ${(hemL.x * 0.65 + waistL.x * 0.35).toFixed(1)} ${(hemL.y - 2).toFixed(1)}`;

    // Portrait oval head tilted cleanly along neck -> crown vector
    const headAngleDeg =
      (Math.atan2(m.headCrown.x - m.headCenter.x, -(m.headCrown.y - m.headCenter.y)) * 180) /
      Math.PI;
    const headRy = Math.max(7.2, Math.min(11.8, 0.095 * scale));
    const headRx = headRy * 0.82;
    const bunR = headRy * 0.46;

    // Hair ribbon curve from bun
    const hairRibbonPath = `M ${m.hairBun.x.toFixed(1)} ${m.hairBun.y.toFixed(1)} Q ${((m.hairBun.x + m.hairRibbonEnd.x) * 0.5 + 3).toFixed(1)} ${((m.hairBun.y + m.hairRibbonEnd.y) * 0.5).toFixed(1)} ${m.hairRibbonEnd.x.toFixed(1)} ${m.hairRibbonEnd.y.toFixed(1)}`;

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
      sashPath,
      sashTailPath,
      hairRibbonPath,
      headRx,
      headRy,
      headAngleDeg,
      bunR,
      highlightedPts,
      lowestFootY,
      title: resolvedMotion?.name ?? motionId,
    };
  }, [resolvedMotion, poseProp, rootProp, t, view, mirror, highlightJoints, motionId]);

  const {
    m,
    backLayers,
    frontLayers,
    torsoPath,
    skirtPath,
    sashPath,
    sashTailPath,
    hairRibbonPath,
    headRx,
    headRy,
    headAngleDeg,
    bunR,
    highlightedPts,
    lowestFootY,
    title,
  } = figureData;

  const auraId = `wy-aura-${uid}`;
  const tunicGradId = `wy-tunic-${uid}`;
  const skirtGradId = `wy-skirt-${uid}`;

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
        <radialGradient id={auraId} cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor="var(--wy-indigo, currentColor)" stopOpacity="0.09" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={tunicGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--wy-indigo, currentColor)" stopOpacity="0.82" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id={skirtGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--wy-indigo, currentColor)" stopOpacity="0.46" />
          <stop offset="100%" stopColor="var(--wy-indigo, currentColor)" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      {/* Subtle 宣纸 ink-wash studio backdrop glow */}
      <rect x="0" y="0" width="160" height="180" rx="14" fill={`url(#${auraId})`} />

      {/* Ground contact shadow under dancer's feet */}
      <ellipse
        cx={m.floor.x}
        cy={Math.min(169, Math.max(m.floor.y + 3, lowestFootY + 3))}
        rx="28"
        ry="4.2"
        fill="currentColor"
        opacity="0.1"
      />

      {/* Back hair bun + flowing silk hair ribbon (when behind head) */}
      {m.hairBun.depth < m.headCenter.depth && (
        <g opacity="0.86">
          <path
            d={hairRibbonPath}
            fill="none"
            stroke="var(--wy-vermilion, #C8102E)"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.72"
          />
          <circle cx={m.hairBun.x} cy={m.hairBun.y} r={bunR} fill="currentColor" />
        </g>
      )}

      {/* Back-depth continuous calligraphic limbs */}
      {backLayers.map((layer) => (
        <path
          key={layer.key}
          d={layer.d}
          fill={layer.fill}
          opacity={layer.opacity}
        />
      ))}

      {/* Flowing translucent ink-mist dance skirt */}
      <path d={skirtPath} fill={`url(#${skirtGradId})`} />

      {/* Sculpted classical dancer tunic torso */}
      <path d={torsoPath} fill={`url(#${tunicGradId})`} />

      {/* 朱红 Vermilion silk waist sash + delicate flowing ribbon tail */}
      <path
        d={sashTailPath}
        fill="none"
        stroke="var(--wy-vermilion, #C8102E)"
        strokeWidth="2.1"
        strokeLinecap="round"
        opacity="0.75"
      />
      <path
        d={sashPath}
        fill="none"
        stroke="var(--wy-vermilion, #C8102E)"
        strokeWidth="3.4"
        strokeLinecap="round"
      />

      {/* Front-depth continuous calligraphic limbs */}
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
        opacity="0.9"
      />

      {/* Front hair bun (when viewed from back/side) */}
      {m.hairBun.depth >= m.headCenter.depth && (
        <g opacity="0.92">
          <circle cx={m.hairBun.x} cy={m.hairBun.y} r={bunR} fill="currentColor" />
          <path
            d={hairRibbonPath}
            fill="none"
            stroke="var(--wy-vermilion, #C8102E)"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.82"
          />
        </g>
      )}

      {/* Subtle antique hairpin accent */}
      <circle
        cx={m.hairBun.x + 1.5}
        cy={m.hairBun.y - 1.5}
        r={1.5}
        fill="var(--wy-vermilion, #C8102E)"
        opacity="0.85"
      />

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
            r="2.1"
            fill="var(--wy-paper-elevated, #FFFDF8)"
            stroke="var(--wy-indigo, #2F4F5F)"
            strokeWidth="1.1"
          />
        ))}

      {/* Delicate glowing focus rings for highlighted scoring joints */}
      {highlightedPts.map((hp) => (
        <g key={hp.key}>
          <circle
            cx={hp.x}
            cy={hp.y}
            r="5.2"
            fill="var(--wy-vermilion, #C8102E)"
            opacity="0.16"
          />
          <circle
            cx={hp.x}
            cy={hp.y}
            r="2.4"
            fill="none"
            stroke="var(--wy-vermilion, #C8102E)"
            strokeWidth="1.25"
            opacity="0.88"
          />
        </g>
      ))}
    </svg>
  );
}
