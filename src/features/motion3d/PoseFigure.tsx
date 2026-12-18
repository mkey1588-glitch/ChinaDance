import { useMemo, type ReactElement } from 'react';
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

function projectPoint(p: Vec3, view: NonNullable<PoseFigureProps['view']>): ProjectedPt {
  const [x, y, z] = p;
  switch (view) {
    case 'side':
      return { u: z, v: -y, depth: -x };
    case 'back':
      return { u: -x, v: -y, depth: -z };
    case 'three-quarter': {
      const a = -0.46; // ~-26 deg
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      return { u: x * ca + z * sa, v: -y, depth: -x * sa + z * ca };
    }
    case 'front':
    default:
      return { u: x, v: -y, depth: z };
  }
}

interface SegmentDraw {
  key: string;
  from: ProjectedPt;
  to: ProjectedPt;
  wStart: number;
  wEnd: number;
  depth: number;
  tone: 'ink' | 'indigo' | 'vermilion';
}

function buildTaperedLimbPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r1: number,
  r2: number,
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) {
    return `M ${x1 - r1} ${y1} A ${r1} ${r1} 0 1 0 ${x1 + r1} ${y1} A ${r1} ${r1} 0 1 0 ${x1 - r1} ${y1} Z`;
  }
  const nx = -dy / len;
  const ny = dx / len;
  const ax = x1 + nx * r1;
  const ay = y1 + ny * r1;
  const bx = x2 + nx * r2;
  const by = y2 + ny * r2;
  const cx = x2 - nx * r2;
  const cy = y2 - ny * r2;
  const ex = x1 - nx * r1;
  const ey = y1 - ny * r1;

  return `M ${ax.toFixed(1)} ${ay.toFixed(1)} L ${bx.toFixed(1)} ${by.toFixed(1)} A ${r2.toFixed(1)} ${r2.toFixed(1)} 0 0 1 ${cx.toFixed(1)} ${cy.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)} A ${r1.toFixed(1)} ${r1.toFixed(1)} 0 0 1 ${ax.toFixed(1)} ${ay.toFixed(1)} Z`;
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

/**
 * Pure SVG 2D ink-wash Chinese dancer pose figure computed directly from kinematics.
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

    const headCenter = transformOffset(transforms.head.rot, [0, 0.055, 0], transforms.head.pos);
    const headCrown = transformOffset(transforms.head.rot, HEAD_CROWN_LOCAL_OFFSET, transforms.head.pos);
    const hairBun = transformOffset(transforms.head.rot, [0, 0.125, -0.072], transforms.head.pos);
    const lHandTip = transformOffset(transforms.lHand.rot, HAND_TIP_LOCAL_OFFSET, transforms.lHand.pos);
    const rHandTip = transformOffset(transforms.rHand.rot, HAND_TIP_LOCAL_OFFSET, transforms.rHand.pos);
    const floorCenter: Vec3 = [activeRoot.pos[0], 0, activeRoot.pos[2]];

    const pts = {
      headCenter: projectPoint(headCenter, view),
      headCrown: projectPoint(headCrown, view),
      hairBun: projectPoint(hairBun, view),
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

    // Compute balanced framing inside 160x180 viewBox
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
    const spanV = Math.max(maxV - minV, 1.55);
    const padX = 24;
    const padY = 18;
    const vw = 160;
    const vh = 180;
    const scale = Math.min((vw - padX * 2) / spanU, (vh - padY * 2) / spanV);
    const midU = (minU + maxU) / 2;
    const midV = (minV + maxV) / 2;

    const toSvg = (p: ProjectedPt) => ({
      x: vw / 2 + (p.u - midU) * scale,
      y: vh / 2 + (p.v - midV) * scale,
      depth: p.depth,
    });

    const mapped = Object.fromEntries(
      Object.entries(pts).map(([k, p]) => [k, toSvg(p)]),
    ) as Record<keyof typeof pts, { x: number; y: number; depth: number }>;

    const segments: SegmentDraw[] = [
      // Legs
      {
        key: 'lThigh',
        from: pts.lHip,
        to: pts.lKnee,
        wStart: 6.2,
        wEnd: 4.5,
        depth: (pts.lHip.depth + pts.lKnee.depth) / 2,
        tone: 'ink',
      },
      {
        key: 'lShin',
        from: pts.lKnee,
        to: pts.lAnkle,
        wStart: 4.3,
        wEnd: 2.8,
        depth: (pts.lKnee.depth + pts.lAnkle.depth) / 2,
        tone: 'ink',
      },
      {
        key: 'lFoot',
        from: pts.lAnkle,
        to: pts.lFootIndex,
        wStart: 3.1,
        wEnd: 2.0,
        depth: (pts.lAnkle.depth + pts.lFootIndex.depth) / 2,
        tone: 'ink',
      },
      {
        key: 'rThigh',
        from: pts.rHip,
        to: pts.rKnee,
        wStart: 6.2,
        wEnd: 4.5,
        depth: (pts.rHip.depth + pts.rKnee.depth) / 2,
        tone: 'ink',
      },
      {
        key: 'rShin',
        from: pts.rKnee,
        to: pts.rAnkle,
        wStart: 4.3,
        wEnd: 2.8,
        depth: (pts.rKnee.depth + pts.rAnkle.depth) / 2,
        tone: 'ink',
      },
      {
        key: 'rFoot',
        from: pts.rAnkle,
        to: pts.rFootIndex,
        wStart: 3.1,
        wEnd: 2.0,
        depth: (pts.rAnkle.depth + pts.rFootIndex.depth) / 2,
        tone: 'ink',
      },
      // Arms
      {
        key: 'lUpperArm',
        from: pts.lShoulder,
        to: pts.lElbow,
        wStart: 4.2,
        wEnd: 3.2,
        depth: (pts.lShoulder.depth + pts.lElbow.depth) / 2,
        tone: 'indigo',
      },
      {
        key: 'lForearm',
        from: pts.lElbow,
        to: pts.lWrist,
        wStart: 3.1,
        wEnd: 2.2,
        depth: (pts.lElbow.depth + pts.lWrist.depth) / 2,
        tone: 'indigo',
      },
      {
        key: 'lHand',
        from: pts.lWrist,
        to: pts.lHandTip,
        wStart: 2.2,
        wEnd: 1.2,
        depth: (pts.lWrist.depth + pts.lHandTip.depth) / 2,
        tone: 'indigo',
      },
      {
        key: 'rUpperArm',
        from: pts.rShoulder,
        to: pts.rElbow,
        wStart: 4.2,
        wEnd: 3.2,
        depth: (pts.rShoulder.depth + pts.rElbow.depth) / 2,
        tone: 'indigo',
      },
      {
        key: 'rForearm',
        from: pts.rElbow,
        to: pts.rWrist,
        wStart: 3.1,
        wEnd: 2.2,
        depth: (pts.rElbow.depth + pts.rWrist.depth) / 2,
        tone: 'indigo',
      },
      {
        key: 'rHand',
        from: pts.rWrist,
        to: pts.rHandTip,
        wStart: 2.2,
        wEnd: 1.2,
        depth: (pts.rWrist.depth + pts.rHandTip.depth) / 2,
        tone: 'indigo',
      },
      // Neck
      {
        key: 'neck',
        from: pts.neck,
        to: pts.headCenter,
        wStart: 3.6,
        wEnd: 3.2,
        depth: (pts.neck.depth + pts.headCenter.depth) / 2,
        tone: 'ink',
      },
    ];

    segments.sort((a, b) => a.depth - b.depth);

    const renderedSegments = segments.map((s) => {
      const a = toSvg(s.from);
      const b = toSvg(s.to);
      const isBack = s.depth < pts.pelvis.depth - 0.08;
      return {
        key: s.key,
        d: buildTaperedLimbPath(a.x, a.y, b.x, b.y, s.wStart, s.wEnd),
        opacity: isBack ? 0.56 : 0.9,
        tone: s.tone,
      };
    });

    // Highlighted joint screen coordinates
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

    const headRadius = Math.max(7, Math.min(13, 0.095 * scale));
    const bunRadius = headRadius * 0.48;

    return {
      mapped,
      renderedSegments,
      highlightedPts,
      headRadius,
      bunRadius,
      title: resolvedMotion?.name ?? motionId,
    };
  }, [resolvedMotion, poseProp, rootProp, t, view, mirror, highlightJoints, motionId]);

  const { mapped, renderedSegments, highlightedPts, headRadius, bunRadius, title } = figureData;

  const torsoPath = `M ${mapped.lShoulder.x.toFixed(1)} ${mapped.lShoulder.y.toFixed(1)} L ${mapped.rShoulder.x.toFixed(1)} ${mapped.rShoulder.y.toFixed(1)} Q ${((mapped.rShoulder.x + mapped.rHip.x) / 2).toFixed(1)} ${mapped.spine.y.toFixed(1)} ${mapped.rHip.x.toFixed(1)} ${mapped.rHip.y.toFixed(1)} L ${mapped.lHip.x.toFixed(1)} ${mapped.lHip.y.toFixed(1)} Q ${((mapped.lShoulder.x + mapped.lHip.x) / 2).toFixed(1)} ${mapped.spine.y.toFixed(1)} ${mapped.lShoulder.x.toFixed(1)} ${mapped.lShoulder.y.toFixed(1)} Z`;

  return (
    <svg
      width={size}
      height={Math.round(size * 1.125)}
      viewBox="0 0 160 180"
      role="img"
      aria-label={`中国舞动作姿态示意：${title}`}
      className={`select-none rounded-xl bg-paper-subtle/75 text-ink ${className}`}
    >
      {/* Subtle 宣纸 ink-wash aura */}
      <defs>
        <radialGradient id={`wy-aura-${motionId}`} cx="50%" cy="46%" r="48%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.06" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="160" height="180" rx="14" fill={`url(#wy-aura-${motionId})`} />

      {/* Ground shadow ellipse */}
      <ellipse
        cx={mapped.floor.x}
        cy={Math.min(168, mapped.floor.y + 4)}
        rx="34"
        ry="5.5"
        fill="currentColor"
        opacity="0.11"
      />

      {/* Back hair bun (if behind head) */}
      {mapped.hairBun.depth < mapped.headCenter.depth && (
        <circle
          cx={mapped.hairBun.x}
          cy={mapped.hairBun.y}
          r={bunRadius}
          fill="currentColor"
          opacity="0.88"
        />
      )}

      {/* Depth-sorted brushstroke limbs */}
      {renderedSegments.map((seg) => (
        <path
          key={seg.key}
          d={seg.d}
          fill={seg.tone === 'indigo' ? 'var(--wy-indigo, currentColor)' : 'currentColor'}
          opacity={seg.opacity}
        />
      ))}

      {/* Graceful stylized dancer tunic torso */}
      <path d={torsoPath} fill="currentColor" opacity="0.84" />

      {/* 朱红 Vermilion waist sash accent */}
      <line
        x1={mapped.lHip.x + (mapped.lShoulder.x - mapped.lHip.x) * 0.25}
        y1={mapped.spine.y + 2}
        x2={mapped.rHip.x + (mapped.rShoulder.x - mapped.rHip.x) * 0.25}
        y2={mapped.spine.y + 2}
        stroke="var(--wy-vermilion, #C8102E)"
        strokeWidth="4.2"
        strokeLinecap="round"
      />

      {/* Head */}
      <circle
        cx={mapped.headCenter.x}
        cy={mapped.headCenter.y}
        r={headRadius}
        fill="currentColor"
        opacity="0.92"
      />

      {/* Front hair bun (when viewed from back/side) */}
      {mapped.hairBun.depth >= mapped.headCenter.depth && (
        <circle
          cx={mapped.hairBun.x}
          cy={mapped.hairBun.y}
          r={bunRadius}
          fill="currentColor"
          opacity="0.92"
        />
      )}

      {/* Hairpin vermilion dot */}
      <circle
        cx={mapped.hairBun.x + 2}
        cy={mapped.hairBun.y - 1.5}
        r={1.8}
        fill="var(--wy-vermilion, #C8102E)"
      />

      {/* Optional subtle joint dots */}
      {showJoints &&
        [
          mapped.lShoulder,
          mapped.rShoulder,
          mapped.lElbow,
          mapped.rElbow,
          mapped.lWrist,
          mapped.rWrist,
          mapped.lKnee,
          mapped.rKnee,
        ].map((p, idx) => (
          <circle
            key={idx}
            cx={p.x}
            cy={p.y}
            r="2.4"
            fill="var(--wy-paper-elevated, #FFFDF8)"
            stroke="var(--wy-indigo, #2F4F5F)"
            strokeWidth="1.2"
          />
        ))}

      {/* Highlighted focus/scoring joints */}
      {highlightedPts.map((hp) => (
        <g key={hp.key}>
          <circle
            cx={hp.x}
            cy={hp.y}
            r="6"
            fill="var(--wy-vermilion, #C8102E)"
            opacity="0.22"
          />
          <circle
            cx={hp.x}
            cy={hp.y}
            r="3"
            fill="var(--wy-vermilion, #C8102E)"
          />
        </g>
      ))}
    </svg>
  );
}
