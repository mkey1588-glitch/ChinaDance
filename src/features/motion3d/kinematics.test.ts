import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { LandmarkName, Motion, Pose } from '@/core/types';
import {
  ALL_JOINTS,
  ALL_LANDMARKS,
  FOOT_INDEX_LOCAL_OFFSET,
  NOSE_LOCAL_OFFSET,
  SKELETON_DEFS,
  getActiveCue,
  getGroundOffsetY,
  getPeakPoseTime,
  mirrorHands,
  mirrorPose,
  mirrorRoot,
  mirrorSampledPose,
  poseToLandmarks,
  samplePose,
} from './kinematics';

function dist3(a: [number, number, number], b: [number, number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function makeTestMotion(overrides: Partial<Motion> = {}): Motion {
  return {
    id: 'test-motion',
    name: '测试动作',
    category: 'shenyun',
    meter: '4/4',
    bpm: 72,
    beats: 4,
    loop: true,
    mirrorable: true,
    description: '单元测试动作',
    cues: [
      { t: 0, text: '预备起势' },
      { t: 2, text: '提气扬臂' },
      { t: 3, text: '沉气回位' },
    ],
    keys: [
      {
        t: 0,
        pose: { lUpperArm: [0, 0, 0], chest: [0, 0, 0] },
        root: { pos: [0, 0, 0], rotY: 0 },
        hands: { l: 'lanhuazhang', r: 'natural' },
        ease: 'linear',
      },
      {
        t: 2,
        pose: { lUpperArm: [-90, 0, 40], chest: [-15, 20, 0] },
        root: { pos: [0, -0.1, 0.2], rotY: 90 },
        hands: { r: 'lanhuazhi' },
        ease: 'inOut',
      },
      {
        t: 4,
        pose: { lUpperArm: [0, 0, 0], chest: [0, 0, 0] },
        root: { pos: [0, 0, 0], rotY: 360 },
        ease: 'hold',
      },
    ],
    ...overrides,
  };
}

describe('kinematics: poseToLandmarks & skeleton conventions', () => {
  it('produces symmetric, anatomically proportioned Y-up rest pose facing +Z on floor y=0', () => {
    const lm = poseToLandmarks({});

    // Every required MediaPipe landmark is present and finite
    expect(Object.keys(lm).sort()).toEqual([...ALL_LANDMARKS].sort());
    for (const key of ALL_LANDMARKS) {
      for (const c of lm[key]) {
        expect(Number.isFinite(c)).toBe(true);
      }
    }

    // Avatar faces +Z: nose and foot toes are at positive Z
    expect(lm.nose[2]).toBeGreaterThan(0.05);
    expect(lm.l_foot_index[2]).toBeGreaterThan(0.1);
    expect(lm.r_foot_index[2]).toBeGreaterThan(0.1);

    // +X is avatar LEFT, -X is avatar RIGHT
    expect(lm.l_shoulder[0]).toBeGreaterThan(0);
    expect(lm.r_shoulder[0]).toBeCloseTo(-lm.l_shoulder[0], 9);
    expect(lm.l_hip[0]).toBeGreaterThan(0);
    expect(lm.r_hip[0]).toBeCloseTo(-lm.l_hip[0], 9);

    // Vertical ordering (Y up)
    expect(lm.nose[1]).toBeGreaterThan(lm.l_shoulder[1]);
    expect(lm.l_shoulder[1]).toBeGreaterThan(lm.l_elbow[1]);
    expect(lm.l_elbow[1]).toBeGreaterThan(lm.l_wrist[1]);
    expect(lm.l_hip[1]).toBeGreaterThan(lm.l_knee[1]);
    expect(lm.l_knee[1]).toBeGreaterThan(lm.l_ankle[1]);
    expect(lm.l_ankle[1]).toBeGreaterThan(lm.l_foot_index[1]);
    expect(lm.l_foot_index[1]).toBeGreaterThan(0);

    // Bone segment lengths match skeleton spec
    expect(dist3(lm.l_shoulder, lm.l_elbow)).toBeCloseTo(0.27, 6);
    expect(dist3(lm.l_elbow, lm.l_wrist)).toBeCloseTo(0.25, 6);
    expect(dist3(lm.l_hip, lm.l_knee)).toBeCloseTo(0.41, 6);
    expect(dist3(lm.l_knee, lm.l_ankle)).toBeCloseTo(0.4, 6);

    // Rest feet sit flush on y = 0
    expect(getGroundOffsetY({})).toBeCloseTo(0, 6);
  });

  it('obeys exact Euler XYZ rotation sign conventions for dance movements', () => {
    const rest = poseToLandmarks({});

    // Forward arm raise: -X swings arm toward +Z
    const fwdArm = poseToLandmarks({ lUpperArm: [-90, 0, 0] });
    expect(fwdArm.l_elbow[1]).toBeCloseTo(fwdArm.l_shoulder[1], 6);
    expect(fwdArm.l_elbow[2]).toBeCloseTo(0.27, 6);

    // Side arm abduction: +Z raises left arm toward +X; -Z raises right arm toward -X
    const sideArms = poseToLandmarks({ lUpperArm: [0, 0, 90], rUpperArm: [0, 0, -90] });
    expect(sideArms.l_elbow[0]).toBeCloseTo(rest.l_shoulder[0] + 0.27, 6);
    expect(sideArms.l_elbow[1]).toBeCloseTo(rest.l_shoulder[1], 6);
    expect(sideArms.r_elbow[0]).toBeCloseTo(rest.r_shoulder[0] - 0.27, 6);
    expect(sideArms.r_elbow[1]).toBeCloseTo(rest.r_shoulder[1], 6);

    // Elbow bend: -X folds forearm forward (+Z)
    const elbowBend = poseToLandmarks({ lForearm: [-90, 0, 0] });
    expect(elbowBend.l_wrist[1]).toBeCloseTo(elbowBend.l_elbow[1], 6);
    expect(elbowBend.l_wrist[2]).toBeCloseTo(0.25, 6);

    // Knee bend: +X folds shin backward (-Z)
    const kneeBend = poseToLandmarks({ rShin: [90, 0, 0] });
    expect(kneeBend.r_ankle[1]).toBeCloseTo(kneeBend.r_knee[1], 6);
    expect(kneeBend.r_ankle[2]).toBeCloseTo(-0.4, 6);

    // 绷脚 (+X) lowers toes, 勾脚 (-X) lifts toes
    const pointFoot = poseToLandmarks({ lFoot: [40, 0, 0] });
    const flexFoot = poseToLandmarks({ lFoot: [-30, 0, 0] });
    expect(pointFoot.l_foot_index[1]).toBeLessThan(rest.l_foot_index[1]);
    expect(flexFoot.l_foot_index[1]).toBeGreaterThan(rest.l_foot_index[1]);

    // Turnout (八字步): +Y on left thigh turns left toes outward (+X); -Y on right thigh turns right toes outward (-X)
    const bazi = poseToLandmarks({ lThigh: [0, 45, 0], rThigh: [0, -45, 0] });
    expect(bazi.l_foot_index[0]).toBeGreaterThan(rest.l_foot_index[0] + 0.08);
    expect(bazi.r_foot_index[0]).toBeLessThan(rest.r_foot_index[0] - 0.08);

    // Torso flexion (+X leans forward +Z); arch (-X leans back -Z)
    const forwardBend = poseToLandmarks({ chest: [30, 0, 0] });
    const backArch = poseToLandmarks({ chest: [-30, 0, 0] });
    expect(forwardBend.nose[2]).toBeGreaterThan(rest.nose[2] + 0.1);
    expect(backArch.nose[2]).toBeLessThan(rest.nose[2] - 0.1);

    // Root rotY: -90 turns dancer to 3点 (dancer's right, -X); +90 turns to 7点 (dancer's left, +X)
    const face3 = poseToLandmarks({}, { rotY: -90 });
    const face7 = poseToLandmarks({}, { rotY: 90 });
    expect(face3.nose[0]).toBeCloseTo(-0.1, 6);
    expect(face3.nose[2]).toBeCloseTo(0, 6);
    expect(face7.nose[0]).toBeCloseTo(0.1, 6);
    expect(face7.nose[2]).toBeCloseTo(0, 6);
  });

  it('matches Three.js Object3D hierarchy with Euler XYZ to floating-point precision', () => {
    const complexPose: Pose = {
      pelvis: [12, -18, 8],
      spine: [-10, 25, -14],
      chest: [15, -30, 11],
      neck: [-8, 16, -6],
      head: [10, -22, 9],
      lShoulder: [4, -12, 18],
      lUpperArm: [-78, 35, 62],
      lForearm: [-64, 28, -12],
      lHand: [18, -15, 22],
      rShoulder: [-5, 14, -10],
      rUpperArm: [-42, -55, -85],
      rForearm: [-95, -20, 15],
      rHand: [-12, 19, -25],
      lThigh: [-38, 32, 18],
      lShin: [54, -8, 4],
      lFoot: [24, 15, -6],
      rThigh: [22, -26, -15],
      rShin: [41, 6, -3],
      rFoot: [-18, -12, 5],
    };
    const root = { pos: [0.25, -0.14, -0.3] as [number, number, number], rotY: -47 };

    const lm = poseToLandmarks(complexPose, root);

    // Build an identical Three.js scene graph
    const DEG2RAD = Math.PI / 180;
    const rootObj = new THREE.Group();
    rootObj.position.set(...root.pos);
    rootObj.rotation.set(0, root.rotY * DEG2RAD, 0, 'XYZ');

    const nodes: Record<string, THREE.Group> = { root: rootObj };
    for (const def of SKELETON_DEFS) {
      const g = new THREE.Group();
      g.position.set(...def.offset);
      const rot = complexPose[def.name];
      if (rot) {
        g.rotation.set(rot[0] * DEG2RAD, rot[1] * DEG2RAD, rot[2] * DEG2RAD, 'XYZ');
      }
      nodes[def.parent].add(g);
      nodes[def.name] = g;
    }

    const addMarker = (parent: string, offset: [number, number, number]): THREE.Object3D => {
      const m = new THREE.Object3D();
      m.position.set(...offset);
      nodes[parent].add(m);
      return m;
    };

    const markers: Record<LandmarkName, THREE.Object3D> = {
      nose: addMarker('head', NOSE_LOCAL_OFFSET),
      l_shoulder: nodes.lUpperArm,
      r_shoulder: nodes.rUpperArm,
      l_elbow: nodes.lForearm,
      r_elbow: nodes.rForearm,
      l_wrist: nodes.lHand,
      r_wrist: nodes.rHand,
      l_hip: nodes.lThigh,
      r_hip: nodes.rThigh,
      l_knee: nodes.lShin,
      r_knee: nodes.rShin,
      l_ankle: nodes.lFoot,
      r_ankle: nodes.rFoot,
      l_foot_index: addMarker('lFoot', FOOT_INDEX_LOCAL_OFFSET),
      r_foot_index: addMarker('rFoot', FOOT_INDEX_LOCAL_OFFSET),
    };

    rootObj.updateMatrixWorld(true);
    const v = new THREE.Vector3();

    for (const name of ALL_LANDMARKS) {
      markers[name].getWorldPosition(v);
      expect(lm[name][0]).toBeCloseTo(v.x, 9);
      expect(lm[name][1]).toBeCloseTo(v.y, 9);
      expect(lm[name][2]).toBeCloseTo(v.z, 9);
    }
  });
});

describe('kinematics: mirrorPose', () => {
  it('swaps L/R joints, negates Y and Z rotations, and is its own inverse', () => {
    const pose: Pose = {
      chest: [10, 25, -15],
      lUpperArm: [-80, 30, 60],
      rForearm: [-45, -10, 5],
      lFoot: [20, 15, 0],
    };

    const mirrored = mirrorPose(pose);
    expect(mirrored.chest).toEqual([10, -25, 15]);
    expect(mirrored.rUpperArm).toEqual([-80, -30, -60]);
    expect(mirrored.lUpperArm).toBeUndefined();
    expect(mirrored.lForearm).toEqual([-45, 10, -5]);
    expect(mirrored.rFoot).toEqual([20, -15, 0]);

    // Involution: mirror(mirror(p)) === p
    expect(mirrorPose(mirrored)).toEqual(pose);
  });

  it('satisfies exact 3D YZ-plane reflection on all 15 landmarks for arbitrary compound poses', () => {
    const pose: Pose = {
      pelvis: [9, -24, 13],
      spine: [-14, 19, -8],
      chest: [21, -33, 17],
      neck: [-7, 28, -11],
      head: [15, -40, 14],
      lShoulder: [6, -15, 20],
      lUpperArm: [-110, 42, 74],
      lForearm: [-72, 31, -18],
      rShoulder: [-4, 18, -12],
      rUpperArm: [-35, -60, -95],
      rForearm: [-88, -22, 14],
      lThigh: [-48, 35, 22],
      lShin: [65, -7, 5],
      lFoot: [30, 18, -9],
      rThigh: [19, -28, -16],
      rShin: [32, 9, -4],
      rFoot: [-22, -14, 7],
    };
    const root = { pos: [0.32, -0.12, 0.45] as [number, number, number], rotY: 53 };

    const orig = poseToLandmarks(pose, root);
    const mirr = poseToLandmarks(mirrorPose(pose), mirrorRoot(root));

    const swapLandmark: Record<LandmarkName, LandmarkName> = {
      nose: 'nose',
      l_shoulder: 'r_shoulder',
      r_shoulder: 'l_shoulder',
      l_elbow: 'r_elbow',
      r_elbow: 'l_elbow',
      l_wrist: 'r_wrist',
      r_wrist: 'l_wrist',
      l_hip: 'r_hip',
      r_hip: 'l_hip',
      l_knee: 'r_knee',
      r_knee: 'l_knee',
      l_ankle: 'r_ankle',
      r_ankle: 'l_ankle',
      l_foot_index: 'r_foot_index',
      r_foot_index: 'l_foot_index',
    };

    for (const name of ALL_LANDMARKS) {
      const target = orig[swapLandmark[name]];
      expect(mirr[name][0]).toBeCloseTo(-target[0], 9);
      expect(mirr[name][1]).toBeCloseTo(target[1], 9);
      expect(mirr[name][2]).toBeCloseTo(target[2], 9);
    }

    // mirrorHands & mirrorSampledPose
    expect(mirrorHands({ l: 'lanhuazhang', r: 'jianzhi' })).toEqual({
      l: 'jianzhi',
      r: 'lanhuazhang',
    });
    const sampled = mirrorSampledPose({
      pose,
      root,
      hands: { l: 'kongque', r: 'quan' },
    });
    expect(sampled.hands).toEqual({ l: 'quan', r: 'kongque' });
    expect(sampled.root).toEqual({ pos: [-0.32, -0.12, 0.45], rotY: -53 });
  });
});

describe('kinematics: samplePose interpolation, easing & looping', () => {
  it('interpolates linear, inOut, and hold easings accurately along with root and hands', () => {
    const motion = makeTestMotion();

    // Linear segment [0, 2] at t = 0.5 (u = 0.25)
    const sLinear = samplePose(motion, 0.5);
    expect(Object.keys(sLinear.pose)).toHaveLength(ALL_JOINTS.length);
    expect(sLinear.pose.lUpperArm?.[0]).toBeCloseTo(-22.5, 6);
    expect(sLinear.pose.lUpperArm?.[2]).toBeCloseTo(10, 6);
    expect(sLinear.root.pos[1]).toBeCloseTo(-0.025, 6);
    expect(sLinear.root.rotY).toBeCloseTo(22.5, 6);
    // Before midpoint -> keeps k0 hands (l: lanhuazhang, r: natural)
    expect(sLinear.hands).toEqual({ l: 'lanhuazhang', r: 'natural' });

    // Linear segment at t = 1.5 (u = 0.75) -> hands switch to k1 (l inherited lanhuazhang, r lanhuazhi)
    const sLinearLate = samplePose(motion, 1.5);
    expect(sLinearLate.hands).toEqual({ l: 'lanhuazhang', r: 'lanhuazhi' });

    // inOut cosine segment [2, 4] at t = 2.5 (u = 0.25 => alpha = (1 - cos(pi/4))/2 ≈ 0.146447)
    const sInOut = samplePose(motion, 2.5);
    const expectedAlpha = 0.5 * (1 - Math.cos(Math.PI * 0.25));
    expect(sInOut.pose.lUpperArm?.[0]).toBeCloseTo(-90 * (1 - expectedAlpha), 6);
    // Continuous spin rotY: 90 -> 360 (does NOT snap shortest path!)
    expect(sInOut.root.rotY).toBeCloseTo(90 + (360 - 90) * expectedAlpha, 6);

    // hold easing test
    const holdMotion = makeTestMotion({
      loop: false,
      keys: [
        { t: 0, pose: { lUpperArm: [-90, 0, 0] }, hands: { l: 'quan' }, ease: 'hold' },
        { t: 2, pose: { lUpperArm: [0, 0, 0] }, hands: { l: 'jianzhi' }, ease: 'linear' },
      ],
    });
    const held = samplePose(holdMotion, 1.99);
    expect(held.pose.lUpperArm?.[0]).toBeCloseTo(-90, 6);
    expect(held.hands.l).toBe('quan');
    const afterHold = samplePose(holdMotion, 2);
    expect(afterHold.pose.lUpperArm?.[0]).toBeCloseTo(0, 6);
    expect(afterHold.hands.l).toBe('jianzhi');
  });

  it('handles looping wrap-around (including open end segment) and non-loop clamping', () => {
    // Looping motion where last key is before beats (wrap interpolation back to key 0)
    const openLoop = makeTestMotion({
      beats: 4,
      loop: true,
      keys: [
        { t: 0, pose: { lUpperArm: [0, 0, 0] }, ease: 'linear' },
        { t: 2, pose: { lUpperArm: [-100, 0, 0] }, ease: 'linear' },
      ],
    });
    // t = 3 is halfway from key(2) -> key(0) across [2..4]
    expect(samplePose(openLoop, 3).pose.lUpperArm?.[0]).toBeCloseTo(-50, 6);
    // Wrapping t = 7 -> t = 3, and negative t = -1 -> t = 3
    expect(samplePose(openLoop, 7).pose.lUpperArm?.[0]).toBeCloseTo(-50, 6);
    expect(samplePose(openLoop, -1).pose.lUpperArm?.[0]).toBeCloseTo(-50, 6);

    // Non-looping motion clamps at 0 and beats
    const nonLoop = makeTestMotion({ loop: false });
    expect(samplePose(nonLoop, -5).root.rotY).toBeCloseTo(0, 6);
    expect(samplePose(nonLoop, 99).root.rotY).toBeCloseTo(360, 6);
  });

  it('handles edge cases: empty keys, unsorted keys, cues, and peak pose selection', () => {
    const empty = makeTestMotion({ keys: [], cues: [] });
    expect(samplePose(empty, 1).root.pos).toEqual([0, 0, 0]);
    expect(getActiveCue(empty, 1)).toBeUndefined();

    const unsorted = makeTestMotion({
      keys: [
        { t: 2, pose: { chest: [-20, 0, 0] }, ease: 'linear' },
        { t: 0, pose: { chest: [0, 0, 0] }, ease: 'linear' },
      ],
      beats: 2,
      loop: false,
    });
    expect(samplePose(unsorted, 1).pose.chest?.[0]).toBeCloseTo(-10, 6);

    const m = makeTestMotion();
    expect(getActiveCue(m, 0)?.text).toBe('预备起势');
    expect(getActiveCue(m, 2.4)?.text).toBe('提气扬臂');
    expect(getActiveCue(m, 3.8)?.text).toBe('沉气回位');
    expect(getPeakPoseTime(m)).toBe(2);
  });
});
