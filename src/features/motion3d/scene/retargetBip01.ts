import * as THREE from 'three';
import type { HandShape, JointName, Pose, SampledPose } from '@/core/types';
import { computeJointWorldTransforms, getGroundOffsetY, type Mat3 } from '../kinematics';

const DEG2RAD = Math.PI / 180;
const TARGET_STANDING_HEIGHT_M = 1.66;

export type FingerName = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';
export const FINGER_NAMES: readonly FingerName[] = [
  'thumb',
  'index',
  'middle',
  'ring',
  'pinky',
] as const;

export interface FingerBoneChain {
  bones: [THREE.Bone | null, THREE.Bone | null, THREE.Bone | null];
  bindLocalQuats: [THREE.Quaternion, THREE.Quaternion, THREE.Quaternion];
  /** Local-space axis that curls each phalanx toward the palm (+angle = curl in). */
  curlAxes: [THREE.Vector3, THREE.Vector3, THREE.Vector3];
  /** Local-space axis on the proximal phalanx that splays toward pinky (+angle = toward pinky). */
  splayAxis: THREE.Vector3;
  /** Optional local-space twist/opposition axis for thumb (index 0). */
  opposeAxis: THREE.Vector3;
}

export interface FootContactRef {
  footBone: THREE.Bone;
  toeBone: THREE.Bone | null;
  /** Local point on footBone resting on floor y=0 in bind pose (heel contact). */
  heelLocal: THREE.Vector3;
  /** Local point on toeBone (or footBone) resting on floor y=0 in bind pose (ball/toe contact). */
  toeLocal: THREE.Vector3;
}

export interface Bip01Rig {
  rootObject: THREE.Object3D;
  /** Uniform scale applied to rootObject so standing height matches 1.66 m canonical skeleton. */
  avatarScale: number;
  /** Bind-pose character-space quaternion of Bip01_Pelvis's non-bone parent (e.g. Bip01 rotated -90° Y). */
  pelvisParentBindWorldQuat: THREE.Quaternion;
  bones: Record<string, THREE.Bone>;
  /** Exact character-space (rootObject-local) orientation of each bone in canonical I-pose. */
  iPoseWorldQuats: Record<string, THREE.Quaternion>;
  /** Exact character-space bind-pose orientation of each bone. */
  bindWorldQuats: Record<string, THREE.Quaternion>;
  /** Original bind-pose local quaternions (useful for subtle additive tweaks). */
  bindLocalQuats: Record<string, THREE.Quaternion>;
  /** Local-space flexion axis for L/R toes (+angle = point toes downward 绷脚). */
  lToeFlexAxis: THREE.Vector3;
  rToeFlexAxis: THREE.Vector3;
  /** Local-space yaw & pitch axes for L/R eyes. */
  lEyeYawAxis: THREE.Vector3;
  lEyePitchAxis: THREE.Vector3;
  rEyeYawAxis: THREE.Vector3;
  rEyePitchAxis: THREE.Vector3;
  leftFingers: Record<FingerName, FingerBoneChain>;
  rightFingers: Record<FingerName, FingerBoneChain>;
  leftFootContact: FootContactRef | null;
  rightFootContact: FootContactRef | null;
  /** Skinned meshes carrying ARKit/FACS morph targets. */
  morphMeshes: THREE.SkinnedMesh[];
  /** Left & right wrist bones for ribbon attachment. */
  lHandBone: THREE.Bone | null;
  rHandBone: THREE.Bone | null;
  headBone: THREE.Bone | null;
  /** Exact bind-pose inverse world matrix of Bip01_Head (for attaching world-meter hair chignon & hairpin cleanly). */
  headBindWorldMatrixInv: THREE.Matrix4;
  lEyeBone: THREE.Bone | null;
  rEyeBone: THREE.Bone | null;
}

export interface FingerJointAngles {
  /** MCP proximal flexion toward palm (deg; negative = graceful hyperextension/lift) */
  mcp: number;
  /** PIP middle phalanx flexion toward palm (deg) */
  pip: number;
  /** DIP distal fingertip flexion toward palm (deg) */
  dip: number;
  /** Splay across palm plane (deg; + toward pinky, - toward thumb) */
  splay: number;
  /** Thumb opposition across palm (deg; used for thumb only) */
  oppose?: number;
}

export type DetailedHandPose = Record<FingerName, FingerJointAngles>;

/**
 * Refined 3-phalangeal Chinese dance hand shapes (relative to Rocketbox's slightly curved bind hand).
 * Bind hand already has ~12 deg gentle curl, so values express graceful artistic deltas.
 */
export const HAND_SHAPE_POSES: Record<HandShape, DetailedHandPose> = {
  // 自然舞手: relaxed classical dancer hand with soft natural finger cascade (never stiff plank)
  natural: {
    thumb: { mcp: 6, pip: 6, dip: 4, splay: 4, oppose: 12 },
    index: { mcp: -4, pip: 0, dip: 0, splay: -3 },
    middle: { mcp: 4, pip: 6, dip: 4, splay: 0 },
    ring: { mcp: 8, pip: 10, dip: 6, splay: 3 },
    pinky: { mcp: 0, pip: 2, dip: 2, splay: 5 },
  },
  // 兰花掌: classical BDA orchid palm — thumb gently drawn toward middle-finger root,
  // middle softly dipped, ring tenderly following, index & pinky gracefully poised (no exaggerated horn gap)
  lanhuazhang: {
    thumb: { mcp: 18, pip: 14, dip: 8, splay: 14, oppose: 34 },
    index: { mcp: -9, pip: -5, dip: -3, splay: -6 },
    middle: { mcp: 18, pip: 15, dip: 10, splay: -1 },
    ring: { mcp: 11, pip: 10, dip: 6, splay: 4 },
    pinky: { mcp: -11, pip: -6, dip: -4, splay: 9 },
  },
  // 兰花指: "拈花" — thumb tip gently meets middle fingertip, index lifted cleanly, ring/pinky fanned in stepped arc
  lanhuazhi: {
    thumb: { mcp: 28, pip: 22, dip: 14, splay: 20, oppose: 46 },
    index: { mcp: -14, pip: -8, dip: -5, splay: -8 },
    middle: { mcp: 46, pip: 42, dip: 28, splay: -3 },
    ring: { mcp: 4, pip: 4, dip: 2, splay: 6 },
    pinky: { mcp: -14, pip: -8, dip: -5, splay: 12 },
  },
  // 虎口掌: four fingers neatly pressed together & straight, thumb crisply opened ~45 deg
  hukouzhang: {
    thumb: { mcp: -10, pip: -6, dip: -4, splay: -34, oppose: -14 },
    index: { mcp: -8, pip: -8, dip: -6, splay: 2 },
    middle: { mcp: -8, pip: -8, dip: -6, splay: 0 },
    ring: { mcp: -8, pip: -8, dip: -6, splay: -2 },
    pinky: { mcp: -8, pip: -8, dip: -6, splay: -4 },
  },
  // 拳 (提襟拳): four fingers neatly curled into palm, thumb folded cleanly across middle phalanges
  quan: {
    thumb: { mcp: 34, pip: 30, dip: 20, splay: 24, oppose: 50 },
    index: { mcp: 72, pip: 80, dip: 56, splay: 2 },
    middle: { mcp: 76, pip: 84, dip: 60, splay: 0 },
    ring: { mcp: 76, pip: 84, dip: 60, splay: -2 },
    pinky: { mcp: 72, pip: 80, dip: 56, splay: -4 },
  },
  // 剑指: index & middle straight and united, ring & pinky curled cleanly into palm, thumb locking ring
  jianzhi: {
    thumb: { mcp: 32, pip: 26, dip: 18, splay: 26, oppose: 54 },
    index: { mcp: -10, pip: -8, dip: -6, splay: 2 },
    middle: { mcp: -10, pip: -8, dip: -6, splay: -2 },
    ring: { mcp: 74, pip: 80, dip: 56, splay: 4 },
    pinky: { mcp: 74, pip: 78, dip: 54, splay: 6 },
  },
  // 孔雀手: thumb & index tips crisply pinched forming peacock eye/beak; middle, ring, pinky fanned upward as crest feathers
  kongque: {
    thumb: { mcp: 26, pip: 20, dip: 14, splay: 16, oppose: 40 },
    index: { mcp: 46, pip: 52, dip: 38, splay: -4 },
    middle: { mcp: -12, pip: -8, dip: -5, splay: 5 },
    ring: { mcp: -16, pip: -10, dip: -6, splay: 12 },
    pinky: { mcp: -20, pip: -12, dip: -8, splay: 19 },
  },
};

export interface FingerAnimState {
  left: Record<FingerName, [number, number, number, number, number]>;
  right: Record<FingerName, [number, number, number, number, number]>;
}

export function createFingerAnimState(): FingerAnimState {
  const makeSide = (): Record<FingerName, [number, number, number, number, number]> => ({
    thumb: [4, 4, 2, -4, 8],
    index: [-4, 2, 2, -3, 0],
    middle: [4, 6, 4, 0, 0],
    ring: [8, 10, 6, 3, 0],
    pinky: [2, 4, 2, 6, 0],
  });
  return { left: makeSide(), right: makeSide() };
}

// Reusable scratch math objects (zero per-frame heap allocations)
const _m4 = new THREE.Matrix4();
const _qA = new THREE.Quaternion();
const _qB = new THREE.Quaternion();
const _qC = new THREE.Quaternion();
const _qD = new THREE.Quaternion();
const _qPelvis = new THREE.Quaternion();
const _qSpine = new THREE.Quaternion();
const _qChest = new THREE.Quaternion();
const _qNeck = new THREE.Quaternion();
const _qHead = new THREE.Quaternion();
const _qParentInv = new THREE.Quaternion();
const _qTarget = new THREE.Quaternion();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _euler = new THREE.Euler();
const _yAxis = new THREE.Vector3(0, 1, 0);
const _zAxis = new THREE.Vector3(0, 0, 1);
const _downAxis = new THREE.Vector3(0, -1, 0);

function mat3ToQuaternion(m: Mat3, out: THREE.Quaternion): THREE.Quaternion {
  _m4.set(
    m[0], m[1], m[2], 0,
    m[3], m[4], m[5], 0,
    m[6], m[7], m[8], 0,
    0, 0, 0, 1,
  );
  return out.setFromRotationMatrix(_m4);
}

function getBoneWorldPos(bone: THREE.Object3D, out: THREE.Vector3): THREE.Vector3 {
  return bone.getWorldPosition(out);
}

function buildHandFrame(
  handBone: THREE.Bone,
  indexBone: THREE.Bone | undefined,
  middleBone: THREE.Bone | undefined,
  pinkyBone: THREE.Bone | undefined,
): { xAxis: THREE.Vector3; yAxis: THREE.Vector3; zAxis: THREE.Vector3; alignQuat: THREE.Quaternion } {
  const pHand = getBoneWorldPos(handBone, new THREE.Vector3());
  const pMid = middleBone ? getBoneWorldPos(middleBone, new THREE.Vector3()) : pHand.clone().add(new THREE.Vector3(0, -0.08, 0));
  const pIdx = indexBone ? getBoneWorldPos(indexBone, new THREE.Vector3()) : pHand.clone().add(new THREE.Vector3(0, -0.08, 0.03));
  const pPnk = pinkyBone ? getBoneWorldPos(pinkyBone, new THREE.Vector3()) : pHand.clone().add(new THREE.Vector3(0, -0.08, -0.03));

  // Canonical I-pose hand frame:
  // +Y = up along wrist (opposite finger direction)
  // +Z = pinky -> index (toward thumb side, +Z in canonical space)
  // +X = Y x Z (right-handed: back of left hand / palm of right hand)
  const yBind = pHand.clone().sub(pMid).normalize();
  const zRaw = pIdx.clone().sub(pPnk);
  // Orthogonalize zRaw against yBind
  zRaw.addScaledVector(yBind, -zRaw.dot(yBind)).normalize();
  const xBind = new THREE.Vector3().crossVectors(yBind, zRaw).normalize();
  // Re-orthogonalize zBind for numerical perfection
  const zBind = new THREE.Vector3().crossVectors(xBind, yBind).normalize();

  // Rotation mapping bind frame [xBind, yBind, zBind] -> canonical Identity frame [X, Y, Z]
  // is simply the transpose of M_bind = [xBind | yBind | zBind].
  const mBind = new THREE.Matrix4().makeBasis(xBind, yBind, zBind);
  const mAlign = mBind.clone().transpose();
  const alignQuat = new THREE.Quaternion().setFromRotationMatrix(mAlign);

  return { xAxis: xBind, yAxis: yBind, zAxis: zBind, alignQuat };
}

function buildFingerChains(
  side: 'L' | 'R',
  bones: Record<string, THREE.Bone>,
  bindWorldQuats: Record<string, THREE.Quaternion>,
  bindLocalQuats: Record<string, THREE.Quaternion>,
  handFrame: { xAxis: THREE.Vector3; yAxis: THREE.Vector3; zAxis: THREE.Vector3 },
): Record<FingerName, FingerBoneChain> {
  const sideSign = side === 'L' ? 1 : -1;
  // Curl toward palm:
  // Left hand (palm faces -X): rotating -Y toward -X is +angle around -Z (-handFrame.zAxis)
  // Right hand (palm faces +X): rotating -Y toward +X is +angle around +Z (+handFrame.zAxis)
  const worldCurlAxis = handFrame.zAxis.clone().multiplyScalar(-sideSign).normalize();
  // Splay toward pinky (-Z): rotating -Y toward -Z is +angle around +X (+handFrame.xAxis) for BOTH hands
  const worldSplayAxis = handFrame.xAxis.clone().normalize();
  // Thumb opposition swings +Z thumb INWARD across the palm (-X on L via -Y axis, +X on R via +Y axis)
  // while tilting gently toward pinky (-Z via +X axis).
  const worldOpposeAxis = handFrame.yAxis
    .clone()
    .multiplyScalar(-sideSign * 0.85)
    .addScaledVector(handFrame.xAxis, 0.52)
    .normalize();

  const indexMap: Record<FingerName, number> = {
    thumb: 0,
    index: 1,
    middle: 2,
    ring: 3,
    pinky: 4,
  };

  const result = {} as Record<FingerName, FingerBoneChain>;

  for (const fname of FINGER_NAMES) {
    const idx = indexMap[fname];
    const n0 = `Bip01_${side}_Finger${idx}`;
    const n1 = `Bip01_${side}_Finger${idx}1`;
    const n2 = `Bip01_${side}_Finger${idx}2`;

    const b0 = bones[n0] ?? null;
    const b1 = bones[n1] ?? null;
    const b2 = bones[n2] ?? null;

    const toLocalAxis = (boneName: string, worldAxis: THREE.Vector3): THREE.Vector3 => {
      const wq = bindWorldQuats[boneName];
      if (!wq) return new THREE.Vector3(0, 0, 1);
      return worldAxis.clone().applyQuaternion(wq.clone().invert()).normalize();
    };

    // For thumb, anatomical flexion axis is canted toward palm normal + across toward pinky (-Z via +handFrame.xAxis on BOTH sides!)
    const fingerCurlWorld =
      fname === 'thumb'
        ? worldCurlAxis
            .clone()
            .multiplyScalar(0.66)
            .addScaledVector(handFrame.xAxis, 0.75)
            .normalize()
        : worldCurlAxis;

    result[fname] = {
      bones: [b0, b1, b2],
      bindLocalQuats: [
        (bindLocalQuats[n0] ?? new THREE.Quaternion()).clone(),
        (bindLocalQuats[n1] ?? new THREE.Quaternion()).clone(),
        (bindLocalQuats[n2] ?? new THREE.Quaternion()).clone(),
      ],
      curlAxes: [
        toLocalAxis(n0, fingerCurlWorld),
        toLocalAxis(n1, fingerCurlWorld),
        toLocalAxis(n2, fingerCurlWorld),
      ],
      splayAxis: toLocalAxis(n0, worldSplayAxis),
      opposeAxis: toLocalAxis(n0, worldOpposeAxis),
    };
  }

  return result;
}

/**
 * Calibrates a loaded Microsoft Rocketbox (Bip01) scene graph ONCE in its neutral bind pose.
 * Records exact bind-to-canonical I-pose quaternion offsets, finger axes, toe axes, eye axes,
 * and slipper sole ground-contact points.
 */
export function calibrateBip01Rig(rootObject: THREE.Object3D): Bip01Rig {
  // Temporarily ensure identity root transform during bind measurement
  const savedPos = rootObject.position.clone();
  const savedQuat = rootObject.quaternion.clone();
  const savedScale = rootObject.scale.clone();
  rootObject.position.set(0, 0, 0);
  rootObject.quaternion.identity();
  rootObject.scale.set(1, 1, 1);
  rootObject.updateMatrixWorld(true);

  const bones: Record<string, THREE.Bone> = {};
  const morphMeshes: THREE.SkinnedMesh[] = [];

  rootObject.traverse((obj) => {
    if ((obj as THREE.Bone).isBone) {
      bones[obj.name] = obj as THREE.Bone;
    }
    const sm = obj as THREE.SkinnedMesh;
    if (sm.isSkinnedMesh && sm.morphTargetDictionary && sm.morphTargetInfluences) {
      morphMeshes.push(sm);
    }
  });

  // Measure standing height from bounding box to scale gracefully to 1.66 m
  const bbox = new THREE.Box3().setFromObject(rootObject);
  const rawHeight = Math.max(0.5, bbox.max.y - bbox.min.y);
  const rawFloorY = Number.isFinite(bbox.min.y) ? bbox.min.y : 0;
  const avatarScale = TARGET_STANDING_HEIGHT_M / rawHeight;

  const bindWorldQuats: Record<string, THREE.Quaternion> = {};
  const bindLocalQuats: Record<string, THREE.Quaternion> = {};
  const iPoseWorldQuats: Record<string, THREE.Quaternion> = {};

  for (const [name, bone] of Object.entries(bones)) {
    const wq = new THREE.Quaternion();
    bone.getWorldQuaternion(wq);
    bindWorldQuats[name] = wq;
    bindLocalQuats[name] = bone.quaternion.clone();
    // Default: preserve natural anatomical bind posture (torso, spine, neck, head, clavicles)
    iPoseWorldQuats[name] = wq.clone();
  }

  // Calibrate Left & Right Arm chains (2-step twist-free A-pose -> canonical I-pose alignment)
  const calibrateArmSide = (side: 'L' | 'R') => {
    const uName = `Bip01_${side}_UpperArm`;
    const fName = `Bip01_${side}_Forearm`;
    const hName = `Bip01_${side}_Hand`;
    const bU = bones[uName];
    const bF = bones[fName];
    const bH = bones[hName];
    if (!bU || !bF || !bH) {
      return {
        xAxis: new THREE.Vector3(1, 0, 0),
        yAxis: new THREE.Vector3(0, 1, 0),
        zAxis: new THREE.Vector3(0, 0, 1),
        alignQuat: new THREE.Quaternion(),
      };
    }

    const pU = getBoneWorldPos(bU, new THREE.Vector3());
    const pF = getBoneWorldPos(bF, new THREE.Vector3());
    const pH = getBoneWorldPos(bH, new THREE.Vector3());

    const uDir = pF.clone().sub(pU).normalize();
    const fDir = pH.clone().sub(pF).normalize();

    // 1. Swing upper arm cleanly down to -Y (pure frontal-plane adduction, zero twist)
    const qAlignU = new THREE.Quaternion().setFromUnitVectors(uDir, _downAxis);

    // 2. Swing forearm from its post-upperArm orientation cleanly down to -Y (pure elbow extension!)
    const fDirAfterU = fDir.clone().applyQuaternion(qAlignU).normalize();
    const qElbowUnbend = new THREE.Quaternion().setFromUnitVectors(fDirAfterU, _downAxis);
    const qAlignF = qElbowUnbend.clone().multiply(qAlignU);

    // 3. Exact orthonormal hand alignment (fingers -Y, thumb +Z, palm facing thigh)
    const handFrame = buildHandFrame(
      bH,
      bones[`Bip01_${side}_Finger1`],
      bones[`Bip01_${side}_Finger2`],
      bones[`Bip01_${side}_Finger4`],
    );

    // Gently share half of any subtle residual forearm-to-hand Y twist into forearm to prevent wrist pinching
    const zAfterF = handFrame.zAxis.clone().applyQuaternion(qAlignF);
    const twistErr = Math.atan2(zAfterF.x, zAfterF.z); // angle in XZ from +Z
    const qHalfTwist = new THREE.Quaternion().setFromAxisAngle(_yAxis, -twistErr * 0.5);
    qAlignF.premultiply(qHalfTwist);

    iPoseWorldQuats[uName] = qAlignU.clone().multiply(bindWorldQuats[uName]);
    iPoseWorldQuats[fName] = qAlignF.clone().multiply(bindWorldQuats[fName]);
    iPoseWorldQuats[hName] = handFrame.alignQuat.clone().multiply(bindWorldQuats[hName]);

    return handFrame;
  };

  const lHandFrame = calibrateArmSide('L');
  const rHandFrame = calibrateArmSide('R');

  // Calibrate Left & Right Leg chains (straight down along -Y, feet parallel pointing +Z in 正步位)
  const calibrateLegSide = (side: 'L' | 'R'): FootContactRef | null => {
    const tName = `Bip01_${side}_Thigh`;
    const cName = `Bip01_${side}_Calf`;
    const fName = `Bip01_${side}_Foot`;
    const toeName = `Bip01_${side}_Toe0`;
    const bT = bones[tName];
    const bC = bones[cName];
    const bF = bones[fName];
    const bToe = bones[toeName] ?? null;
    if (!bT || !bC || !bF) return null;

    const pT = getBoneWorldPos(bT, new THREE.Vector3());
    const pC = getBoneWorldPos(bC, new THREE.Vector3());
    const pF = getBoneWorldPos(bF, new THREE.Vector3());

    const tDir = pC.clone().sub(pT).normalize();
    const cDir = pF.clone().sub(pC).normalize();

    const qAlignT = new THREE.Quaternion().setFromUnitVectors(tDir, _downAxis);
    const cAfterT = cDir.clone().applyQuaternion(qAlignT).normalize();
    const qAlignC = new THREE.Quaternion().setFromUnitVectors(cAfterT, _downAxis).multiply(qAlignT);

    // Remove bind-pose foot yaw turnout (~14°) so pos-zhengbu points cleanly to 1点 (+Z)
    let footYawAlign = 0;
    if (bToe) {
      const pToe = getBoneWorldPos(bToe, new THREE.Vector3());
      const footFwdXZ = pToe.clone().sub(pF);
      footFwdXZ.y = 0;
      if (footFwdXZ.lengthSq() > 1e-6) {
        footYawAlign = -Math.atan2(footFwdXZ.x, footFwdXZ.z);
      }
    }
    const qAlignF = new THREE.Quaternion().setFromAxisAngle(_yAxis, footYawAlign);

    iPoseWorldQuats[tName] = qAlignT.clone().multiply(bindWorldQuats[tName]);
    iPoseWorldQuats[cName] = qAlignC.clone().multiply(bindWorldQuats[cName]);
    iPoseWorldQuats[fName] = qAlignF.clone().multiply(bindWorldQuats[fName]);

    // Measure exact local sole contact points resting on rawFloorY in bind pose
    const invFootMat = bF.matrixWorld.clone().invert();
    const heelWorld = new THREE.Vector3(pF.x, rawFloorY, pF.z - 0.035);
    const heelLocal = heelWorld.applyMatrix4(invFootMat);

    let toeLocal: THREE.Vector3;
    if (bToe) {
      const pToe = getBoneWorldPos(bToe, new THREE.Vector3());
      const invToeMat = bToe.matrixWorld.clone().invert();
      const toeWorld = new THREE.Vector3(pToe.x, rawFloorY, pToe.z + 0.045);
      toeLocal = toeWorld.applyMatrix4(invToeMat);
    } else {
      const toeWorld = new THREE.Vector3(pF.x, rawFloorY, pF.z + 0.14);
      toeLocal = toeWorld.applyMatrix4(invFootMat);
    }

    return {
      footBone: bF,
      toeBone: bToe,
      heelLocal,
      toeLocal,
    };
  };

  const leftFootContact = calibrateLegSide('L');
  const rightFootContact = calibrateLegSide('R');

  // Local toe flexion axes (+X in character space -> points toes down along -Y)
  const localAxisFromWorld = (boneName: string, worldAxis: THREE.Vector3): THREE.Vector3 => {
    const wq = bindWorldQuats[boneName];
    if (!wq) return worldAxis.clone();
    return worldAxis.clone().applyQuaternion(wq.clone().invert()).normalize();
  };

  const lToeFlexAxis = localAxisFromWorld('Bip01_L_Toe0', new THREE.Vector3(1, 0, 0));
  const rToeFlexAxis = localAxisFromWorld('Bip01_R_Toe0', new THREE.Vector3(1, 0, 0));

  // Local eye yaw (+Y = look left) and pitch (+X = look down) axes
  const lEyeYawAxis = localAxisFromWorld('Bip01_LEye', new THREE.Vector3(0, 1, 0));
  const lEyePitchAxis = localAxisFromWorld('Bip01_LEye', new THREE.Vector3(1, 0, 0));
  const rEyeYawAxis = localAxisFromWorld('Bip01_REye', new THREE.Vector3(0, 1, 0));
  const rEyePitchAxis = localAxisFromWorld('Bip01_REye', new THREE.Vector3(1, 0, 0));

  const leftFingers = buildFingerChains('L', bones, bindWorldQuats, bindLocalQuats, lHandFrame);
  const rightFingers = buildFingerChains('R', bones, bindWorldQuats, bindLocalQuats, rHandFrame);

  const pelvisParentBindWorldQuat = new THREE.Quaternion();
  if (bones.Bip01_Pelvis?.parent) {
    bones.Bip01_Pelvis.parent.getWorldQuaternion(pelvisParentBindWorldQuat);
  }

  const headBindWorldMatrixInv = new THREE.Matrix4();
  if (bones.Bip01_Head) {
    headBindWorldMatrixInv.copy(bones.Bip01_Head.matrixWorld).invert();
  }

  // Restore saved transform
  rootObject.position.copy(savedPos);
  rootObject.quaternion.copy(savedQuat);
  rootObject.scale.copy(savedScale);
  rootObject.updateMatrixWorld(true);

  return {
    rootObject,
    avatarScale,
    pelvisParentBindWorldQuat,
    bones,
    iPoseWorldQuats,
    bindWorldQuats,
    bindLocalQuats,
    lToeFlexAxis,
    rToeFlexAxis,
    lEyeYawAxis,
    lEyePitchAxis,
    rEyeYawAxis,
    rEyePitchAxis,
    leftFingers,
    rightFingers,
    leftFootContact,
    rightFootContact,
    morphMeshes,
    lHandBone: bones.Bip01_L_Hand ?? null,
    rHandBone: bones.Bip01_R_Hand ?? null,
    headBone: bones.Bip01_Head ?? null,
    headBindWorldMatrixInv,
    lEyeBone: bones.Bip01_LEye ?? null,
    rEyeBone: bones.Bip01_REye ?? null,
  };
}

/**
 * Helper: sets `bone.quaternion` so its resulting character-space orientation equals
 * `srcDeltaWorld * iPoseWorldQuats[boneName]`, given the bone's actual parent character-space quaternion.
 * Returns the achieved character-space quaternion in `outActual`.
 */
function setBoneWorldOrientation(
  rig: Bip01Rig,
  boneName: string,
  srcDeltaWorld: THREE.Quaternion,
  parentActualWorld: THREE.Quaternion,
  outActual: THREE.Quaternion,
): void {
  const bone = rig.bones[boneName];
  const iPoseQ = rig.iPoseWorldQuats[boneName];
  if (!bone || !iPoseQ) {
    outActual.copy(parentActualWorld);
    return;
  }

  _qTarget.copy(srcDeltaWorld).multiply(iPoseQ);
  _qParentInv.copy(parentActualWorld).invert();
  bone.quaternion.copy(_qParentInv).multiply(_qTarget);
  outActual.copy(_qTarget);
}

// Persistent scratch quaternions for chain propagation
const _qActualRoot = new THREE.Quaternion();
const _qActualPelvis = new THREE.Quaternion();
const _qActualSpine = new THREE.Quaternion();
const _qActualSpine1 = new THREE.Quaternion();
const _qActualSpine2 = new THREE.Quaternion();
const _qActualNeck = new THREE.Quaternion();
const _qActualHead = new THREE.Quaternion();
const _qActualLClav = new THREE.Quaternion();
const _qActualLUarm = new THREE.Quaternion();
const _qActualLFore = new THREE.Quaternion();
const _qActualLHand = new THREE.Quaternion();
const _qActualRClav = new THREE.Quaternion();
const _qActualRUarm = new THREE.Quaternion();
const _qActualRFore = new THREE.Quaternion();
const _qActualRHand = new THREE.Quaternion();
const _qActualLThigh = new THREE.Quaternion();
const _qActualLCalf = new THREE.Quaternion();
const _qActualLFoot = new THREE.Quaternion();
const _qActualRThigh = new THREE.Quaternion();
const _qActualRCalf = new THREE.Quaternion();
const _qActualRFoot = new THREE.Quaternion();
const _qSrcTmp = new THREE.Quaternion();
const _qChestInv = new THREE.Quaternion();
const _qFootNoRoll = new THREE.Quaternion();
const _qFootFlat = new THREE.Quaternion();
const _vFootFwd = new THREE.Vector3();
const _vFootUp = new THREE.Vector3();
const _vFootX = new THREE.Vector3();
const _vFootY = new THREE.Vector3();
const _vFootZ = new THREE.Vector3();
const _m4Foot = new THREE.Matrix4();

function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Levels a grounded support foot's world orientation so shoes stay planted flat on the floor
 * instead of rolling onto outer/inner ankle edges during pliés (jx-dun), S-curves (fk-dai-sandaowan),
 * or weight shifts (sy-yunshou), while strictly preserving intentional relevé/绷脚, 勾脚, and aerial feet.
 */
function levelGroundedFootOrientation(
  qFoot: THREE.Quaternion,
  clearanceY: number,
  localFootPitchDeg: number,
): void {
  if (clearanceY >= 0.085) return;

  _vFootFwd.set(0, 0, 1).applyQuaternion(qFoot);
  _vFootUp.set(0, 1, 0).applyQuaternion(qFoot);

  // 1. Anti-ankle-sprain lateral roll elimination for any foot near the support floor
  if (_vFootUp.y > 0.42 && Math.abs(_vFootFwd.y) < 0.92) {
    _vFootZ.copy(_vFootFwd).normalize();
    _vFootX.crossVectors(_yAxis, _vFootZ);
    if (_vFootX.lengthSq() > 1e-5) {
      _vFootX.normalize();
      _vFootY.crossVectors(_vFootZ, _vFootX).normalize();
      _m4Foot.makeBasis(_vFootX, _vFootY, _vFootZ);
      _qFootNoRoll.setFromRotationMatrix(_m4Foot);
      const rollWeight = 1 - smoothstep01(0.032, 0.082, clearanceY);
      if (rollWeight > 0.001) {
        qFoot.slerp(_qFootNoRoll, rollWeight);
      }
    }
  }

  // 2. Full flat-sole horizontal leveling for non-pointed, non-heel-flexed grounded support feet
  if (clearanceY < 0.06 && localFootPitchDeg <= 12) {
    _vFootFwd.set(0, 0, 1).applyQuaternion(qFoot);
    const absFwdY = Math.abs(_vFootFwd.y);
    if (absFwdY < 0.28 && Math.hypot(_vFootFwd.x, _vFootFwd.z) > 0.15) {
      const yaw = Math.atan2(_vFootFwd.x, _vFootFwd.z);
      _qFootFlat.setFromAxisAngle(_yAxis, yaw);
      const flatWeight =
        (1 - smoothstep01(0.024, 0.06, clearanceY)) *
        (1 - smoothstep01(6, 12, localFootPitchDeg)) *
        (1 - smoothstep01(0.16, 0.28, absFwdY));
      if (flatWeight > 0.001) {
        qFoot.slerp(_qFootFlat, flatWeight);
      }
    }
  }
}

/**
 * Applies a canonical ChinaDance SampledPose (19 joints + root) onto a calibrated Bip01Rig.
 * Uses exact world-space quaternion retargeting, smooth 3-segment spine curvature,
 * anatomical scapular rhythm on high arm raises, dynamic toe arching, and slipper grounding.
 */
export function applyPoseToBip01(
  rig: Bip01Rig,
  sampled: SampledPose,
  enableGroundLock = true,
): void {
  const pose: Pose = sampled.pose;

  // Run exact character-space forward kinematics (root at origin, rotY = 0)
  const fk = computeJointWorldTransforms(pose);

  // Outer rootObject handles world XZ translation, yaw rotY, and uniform scale
  rig.rootObject.scale.setScalar(rig.avatarScale);
  rig.rootObject.position.set(sampled.root.pos[0], sampled.root.pos[1], sampled.root.pos[2]);
  rig.rootObject.rotation.set(0, sampled.root.rotY * DEG2RAD, 0, 'XYZ');

  // Use exact calibrated character-space quaternion of Bip01_Pelvis's parent (e.g. Bip01 root group)
  _qActualRoot.copy(rig.pelvisParentBindWorldQuat);

  // 1. PELVIS & LOWER SPINE BASE (keep Bip01_Spine locked to pelvis so Thigh children stay rock-solid!)
  mat3ToQuaternion(fk.pelvis.rot, _qPelvis);
  mat3ToQuaternion(fk.spine.rot, _qSpine);
  mat3ToQuaternion(fk.chest.rot, _qChest);
  mat3ToQuaternion(fk.neck.rot, _qNeck);
  mat3ToQuaternion(fk.head.rot, _qHead);

  setBoneWorldOrientation(rig, 'Bip01_Pelvis', _qPelvis, _qActualRoot, _qActualPelvis);
  // Keep Bip01_Spine aligned with pelvis so L/R Thigh sockets (parented under Bip01_Spine in Biped!) never shift
  setBoneWorldOrientation(rig, 'Bip01_Spine', _qPelvis, _qActualPelvis, _qActualSpine);

  // 2. SMOOTH MULTI-SEGMENT SPINE DISTRIBUTION (lumbar Spine1 + thoracic Spine2)
  // Spine1 takes 75% lumbar spine + gentle blend into thoracic chest for fluid S-curves (提沉/冲靠/含腆/三道弯)
  _qA.copy(_qPelvis).slerp(_qSpine, 0.85);
  _qB.copy(_qA).slerp(_qChest, 0.28);
  setBoneWorldOrientation(rig, 'Bip01_Spine1', _qB, _qActualSpine, _qActualSpine1);
  setBoneWorldOrientation(rig, 'Bip01_Spine2', _qChest, _qActualSpine1, _qActualSpine2);

  // 3. NECK & HEAD (clavicles are parented under Bip01_Neck in 3dsMax Biped!
  //    Share 42% of local pitch/roll along C7 for an organic swan-neck curve while keeping yaw=0 so head turns never drag shoulders!)
  _qChestInv.copy(_qChest).invert();
  _qA.copy(_qChestInv).multiply(_qNeck); // local neck delta
  _euler.setFromQuaternion(_qA, 'XYZ');
  _euler.set(_euler.x * 0.42, 0, _euler.z * 0.42, 'XYZ'); // zero yaw on C7 base so clavicles stay stationary
  _qB.setFromEuler(_euler);
  _qSrcTmp.copy(_qChest).multiply(_qB);
  setBoneWorldOrientation(rig, 'Bip01_Neck', _qSrcTmp, _qActualSpine2, _qActualNeck);
  setBoneWorldOrientation(rig, 'Bip01_Head', _qHead, _qActualNeck, _qActualHead);

  // 4. LEFT & RIGHT ARM CHAINS (authentic Chinese dance 沉肩坠肘 + overhead scapular rhythm)
  const applyArmChain = (
    side: 'L' | 'R',
    jShoulder: JointName,
    jUpper: JointName,
    jFore: JointName,
    jHand: JointName,
    qClavOut: THREE.Quaternion,
    qUpperOut: THREE.Quaternion,
    qForeOut: THREE.Quaternion,
    qHandOut: THREE.Quaternion,
  ) => {
    const sideSign = side === 'L' ? 1 : -1;
    mat3ToQuaternion(fk[jShoulder].rot, _qA);
    mat3ToQuaternion(fk[jUpper].rot, _qB);

    // Measure upper-arm elevation relative to chest frame (not raw world Y) so forward torso bends
    // like 提沉 don't misread arm height.
    // - Below / at shoulder height (armLiftY <= 0.18): apply authentic 沉肩 (gentle clavicle depression
    //   & subtle collarbone opening) so shoulders never hunch and the swan neck elongates gracefully!
    // - Above shoulder height (armLiftY > 0.22, e.g. 托掌 / 顺风旗): apply gentle scapular elevation
    //   to prevent deltoid mesh pinching.
    _vA.set(0, -1, 0).applyQuaternion(_qB).applyQuaternion(_qChestInv);
    const armLiftY = _vA.y;
    let clavRollDeg = 0;
    let clavRetractDeg = 0;
    if (armLiftY < 0.22) {
      const sinkWeight = 1 - smoothstep01(0.02, 0.22, armLiftY);
      clavRollDeg = -3.4 * sinkWeight;
      clavRetractDeg = -1.8 * sinkWeight;
    } else {
      clavRollDeg = Math.min(11, (armLiftY - 0.22) * 14);
    }
    if (Math.abs(clavRollDeg) > 0.05 || Math.abs(clavRetractDeg) > 0.05) {
      _euler.set(0, sideSign * clavRetractDeg * DEG2RAD, sideSign * clavRollDeg * DEG2RAD, 'XYZ');
      _qC.setFromEuler(_euler);
      // Apply cleanly in chest frame
      _qD.copy(_qChest).multiply(_qC).multiply(_qChestInv);
      _qA.premultiply(_qD);
    }

    setBoneWorldOrientation(rig, `Bip01_${side}_Clavicle`, _qA, _qActualNeck, qClavOut);
    setBoneWorldOrientation(rig, `Bip01_${side}_UpperArm`, _qB, qClavOut, qUpperOut);

    mat3ToQuaternion(fk[jFore].rot, _qC);
    setBoneWorldOrientation(rig, `Bip01_${side}_Forearm`, _qC, qUpperOut, qForeOut);

    mat3ToQuaternion(fk[jHand].rot, _qD);
    setBoneWorldOrientation(rig, `Bip01_${side}_Hand`, _qD, qForeOut, qHandOut);
  };

  applyArmChain('L', 'lShoulder', 'lUpperArm', 'lForearm', 'lHand', _qActualLClav, _qActualLUarm, _qActualLFore, _qActualLHand);
  applyArmChain('R', 'rShoulder', 'rUpperArm', 'rForearm', 'rHand', _qActualRClav, _qActualRUarm, _qActualRFore, _qActualRHand);

  // 5. LEFT & RIGHT LEG CHAINS + ANATOMICAL SIDE-BY-SIDE ANKLE SEPARATION + GROUNDED SOLE LEVELING
  // In deep turned-out pliés (e.g. jx-dun 小八字深蹲), pure Euler XYZ thigh+shin bends can swing
  // the shins inward past midline causing shoes to intersect. Detect side-by-side ankle collisions
  // (leaving staggered front/back steps like 丁字步/踏步 where |dz|>=0.12 completely untouched)
  // and open thighs symmetrically outward around world Z while keeping soles level on the floor.
  let plieOutwardRad = 0;
  const ankleDz = Math.abs(fk.lFoot.pos[2] - fk.rFoot.pos[2]);
  const ankleDy = Math.abs(fk.lFoot.pos[1] - fk.rFoot.pos[1]);
  const ankleDx = fk.lFoot.pos[0] - fk.rFoot.pos[0];
  const MIN_SIDE_BY_SIDE_ANKLE_DX = 0.158;
  if (ankleDz < 0.12 && ankleDy < 0.09 && ankleDx < MIN_SIDE_BY_SIDE_ANKLE_DX) {
    const deficit = MIN_SIDE_BY_SIDE_ANKLE_DX - ankleDx;
    const avgLegSpan = Math.max(
      0.34,
      (Math.hypot(fk.lFoot.pos[0] - fk.lThigh.pos[0], fk.lFoot.pos[1] - fk.lThigh.pos[1]) +
        Math.hypot(fk.rFoot.pos[0] - fk.rThigh.pos[0], fk.rFoot.pos[1] - fk.rThigh.pos[1])) *
        0.5,
    );
    plieOutwardRad = Math.min(23 * DEG2RAD, Math.asin(Math.min(0.68, (deficit * 0.58) / avgLegSpan)));
  }

  // Estimate canonical foot sole heights to distinguish grounded support feet from raised/kicked feet
  const estimateFootSoleY = (jFoot: JointName): number => {
    mat3ToQuaternion(fk[jFoot].rot, _qSrcTmp);
    _vA.set(0, -0.07, -0.05).applyQuaternion(_qSrcTmp);
    const heelY = fk[jFoot].pos[1] + _vA.y;
    _vB.set(0, -0.07, 0.16).applyQuaternion(_qSrcTmp);
    const toeY = fk[jFoot].pos[1] + _vB.y;
    return Math.min(heelY, toeY);
  };
  const lCanonLowY = estimateFootSoleY('lFoot');
  const rCanonLowY = estimateFootSoleY('rFoot');
  const minCanonLowY = Math.min(lCanonLowY, rCanonLowY);
  const lFootClearance = lCanonLowY - minCanonLowY;
  const rFootClearance = rCanonLowY - minCanonLowY;

  const applyLegChain = (
    side: 'L' | 'R',
    jThigh: JointName,
    jShin: JointName,
    jFoot: JointName,
    toeFlexAxis: THREE.Vector3,
    footClearance: number,
    qThighOut: THREE.Quaternion,
    qCalfOut: THREE.Quaternion,
    qFootOut: THREE.Quaternion,
  ) => {
    const sideSign = side === 'L' ? 1 : -1;
    mat3ToQuaternion(fk[jThigh].rot, _qA);
    mat3ToQuaternion(fk[jShin].rot, _qB);
    if (plieOutwardRad > 1e-4) {
      _qD.setFromAxisAngle(_zAxis, sideSign * plieOutwardRad);
      _qA.premultiply(_qD);
      _qB.premultiply(_qD);
    }

    setBoneWorldOrientation(rig, `Bip01_${side}_Thigh`, _qA, _qActualSpine, qThighOut);
    setBoneWorldOrientation(rig, `Bip01_${side}_Calf`, _qB, qThighOut, qCalfOut);

    // Level grounded support foot soles flat onto the floor plane (eliminates outer-edge ankle roll!)
    const footPitchDeg = pose[jFoot]?.[0] ?? 0;
    mat3ToQuaternion(fk[jFoot].rot, _qC);
    if (enableGroundLock) {
      levelGroundedFootOrientation(_qC, footClearance, footPitchDeg);
    }
    setBoneWorldOrientation(rig, `Bip01_${side}_Foot`, _qC, qCalfOut, qFootOut);

    // Articulate Toe0 gracefully for 绷脚 (+X foot pitch) and 勾脚 (-X foot pitch)
    const toeName = `Bip01_${side}_Toe0`;
    const toeBone = rig.bones[toeName];
    const bindToeQ = rig.bindLocalQuats[toeName];
    if (toeBone && bindToeQ) {
      let toeAngleDeg = 0;
      if (footPitchDeg > 8) {
        // Pointing foot (绷脚): gently arch toes down into dancer instep
        toeAngleDeg = Math.min(28, (footPitchDeg - 8) * 0.54);
      } else if (footPitchDeg < -10 && footClearance > 0.04) {
        // Flexing raised foot (勾脚): subtle toe lift (keep flat grounded plié toes flush!)
        toeAngleDeg = Math.max(-14, (footPitchDeg + 10) * 0.32);
      }
      _qD.setFromAxisAngle(toeFlexAxis, toeAngleDeg * DEG2RAD);
      toeBone.quaternion.copy(bindToeQ).multiply(_qD);
    }
  };

  applyLegChain('L', 'lThigh', 'lShin', 'lFoot', rig.lToeFlexAxis, lFootClearance, _qActualLThigh, _qActualLCalf, _qActualLFoot);
  applyLegChain('R', 'rThigh', 'rShin', 'rFoot', rig.rToeFlexAxis, rFootClearance, _qActualRThigh, _qActualRCalf, _qActualRFoot);

  // 6. AUTOMATIC SLIPPER-SOLE GROUNDING (zero floating or floor-clipping across all 64 motions!)
  if (enableGroundLock && rig.leftFootContact && rig.rightFootContact) {
    rig.rootObject.updateMatrixWorld(true);

    const sampleFootLowestY = (fc: FootContactRef): number => {
      _vB.copy(fc.heelLocal).applyMatrix4(fc.footBone.matrixWorld);
      const heelY = _vB.y;
      if (fc.toeBone) {
        _vC.copy(fc.toeLocal).applyMatrix4(fc.toeBone.matrixWorld);
      } else {
        _vC.copy(fc.toeLocal).applyMatrix4(fc.footBone.matrixWorld);
      }
      return Math.min(heelY, _vC.y);
    };

    const lowestMeshY = Math.min(
      sampleFootLowestY(rig.leftFootContact),
      sampleFootLowestY(rig.rightFootContact),
    );

    // Preserve intentional airborne height (jumps / lifts where sampled.root.pos[1] > idealGroundY)
    const idealCanonRootY = getGroundOffsetY(pose, { pos: sampled.root.pos, rotY: sampled.root.rotY });
    const intendedAirHeight = Math.max(0, sampled.root.pos[1] - idealCanonRootY);

    const deltaY = intendedAirHeight - lowestMeshY;
    if (Number.isFinite(deltaY) && Math.abs(deltaY) < 0.65) {
      rig.rootObject.position.y += deltaY;
      rig.rootObject.updateMatrixWorld(true);
    }
  } else {
    rig.rootObject.updateMatrixWorld(true);
  }
}

const _qFingerSplay = new THREE.Quaternion();
const _qFingerOppose = new THREE.Quaternion();
const _qFingerCurl = new THREE.Quaternion();

/**
 * Smoothly articulates all 30 real human finger phalanx bones (5 fingers x 3 joints x 2 hands)
 * into authentic Chinese dance hand shapes (兰花掌, 兰花指, 虎口掌, 拳, 剑指, 孔雀手, 自然手),
 * with subtle staggered finger wave follow-through so hands flow like silk.
 */
export function applyHandShapesToBip01(
  rig: Bip01Rig,
  leftShape: HandShape,
  rightShape: HandShape,
  state: FingerAnimState,
  dt: number,
  immediate = false,
  leftWave = 0,
  rightWave = 0,
): void {
  const safeDt = Math.min(Math.max(dt, 0), 0.05);

  const updateSide = (
    chains: Record<FingerName, FingerBoneChain>,
    targetShape: HandShape,
    curMap: Record<FingerName, [number, number, number, number, number]>,
    waveScalar: number,
  ) => {
    const spec = HAND_SHAPE_POSES[targetShape] ?? HAND_SHAPE_POSES.natural;
    const clampedWave = Math.max(-1, Math.min(1, waveScalar));

    for (let i = 0; i < FINGER_NAMES.length; i++) {
      const fname = FINGER_NAMES[i];
      const chain = chains[fname];
      const tgt = spec[fname];
      const cur = curMap[fname];

      // Subtle staggered damping (index leads slightly, pinky trails softly for organic wave!)
      const speed = 15 - i * 1.1;
      const alpha = immediate ? 1 : 1 - Math.exp(-speed * safeDt);

      cur[0] += (tgt.mcp - cur[0]) * alpha;
      cur[1] += (tgt.pip - cur[1]) * alpha;
      cur[2] += (tgt.dip - cur[2]) * alpha;
      cur[3] += (tgt.splay - cur[3]) * alpha;
      cur[4] += ((tgt.oppose ?? 0) - cur[4]) * alpha;

      // Delicate proximal-to-distal silk finger ripple during active wrist motion (手腕带动手指)
      const fingerWaveDeg =
        fname === 'thumb' || Math.abs(clampedWave) < 0.01
          ? 0
          : clampedWave * (5.2 + i * 1.4);

      // Proximal phalanx (MCP): splay + thumb opposition + curl
      const b0 = chain.bones[0];
      if (b0) {
        b0.quaternion.copy(chain.bindLocalQuats[0]);
        if (Math.abs(cur[3]) > 0.01) {
          _qFingerSplay.setFromAxisAngle(chain.splayAxis, cur[3] * DEG2RAD);
          b0.quaternion.multiply(_qFingerSplay);
        }
        if (fname === 'thumb' && Math.abs(cur[4]) > 0.01) {
          _qFingerOppose.setFromAxisAngle(chain.opposeAxis, cur[4] * DEG2RAD);
          b0.quaternion.multiply(_qFingerOppose);
        }
        const mcpCurl = cur[0] + fingerWaveDeg * 0.45;
        if (Math.abs(mcpCurl) > 0.01) {
          _qFingerCurl.setFromAxisAngle(chain.curlAxes[0], mcpCurl * DEG2RAD);
          b0.quaternion.multiply(_qFingerCurl);
        }
      }

      // Middle phalanx (PIP)
      const b1 = chain.bones[1];
      if (b1) {
        b1.quaternion.copy(chain.bindLocalQuats[1]);
        const pipCurl = cur[1] + fingerWaveDeg * 0.72;
        if (Math.abs(pipCurl) > 0.01) {
          _qFingerCurl.setFromAxisAngle(chain.curlAxes[1], pipCurl * DEG2RAD);
          b1.quaternion.multiply(_qFingerCurl);
        }
      }

      // Distal fingertip phalanx (DIP)
      const b2 = chain.bones[2];
      if (b2) {
        b2.quaternion.copy(chain.bindLocalQuats[2]);
        const dipCurl = cur[2] + fingerWaveDeg * 0.9;
        if (Math.abs(dipCurl) > 0.01) {
          _qFingerCurl.setFromAxisAngle(chain.curlAxes[2], dipCurl * DEG2RAD);
          b2.quaternion.multiply(_qFingerCurl);
        }
      }
    }
  };

  updateSide(rig.leftFingers, leftShape, state.left, leftWave);
  updateSide(rig.rightFingers, rightShape, state.right, rightWave);
}

/**
 * Utility: returns key world positions from the posed Bip01 rig (for testing & gaze calculation).
 */
export function getBip01JointWorldPos(
  rig: Bip01Rig,
  boneName: string,
  out = new THREE.Vector3(),
): THREE.Vector3 | null {
  const b = rig.bones[boneName];
  if (!b) return null;
  return b.getWorldPosition(out);
}
