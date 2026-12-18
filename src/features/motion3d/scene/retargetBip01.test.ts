import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { beforeAll, describe, expect, it } from 'vitest';
import type { HandShape, Pose, SampledPose } from '@/core/types';
import { allMotions, getMotion } from '@/content/motions';
import { getActiveGaze, samplePose } from '../kinematics';
import {
  stripCasualCostumeOverlayTriangles,
  stripWristBraceletTriangles,
  tailorClassicalHeadGeometry,
  taperDanceLeggingsGeometry,
  trimLowBobHairCards,
} from './avatarAppearance';
import { createDancerCostumeRig } from './dancerCostume';
import { stepWaterSleeveSimulation, upsampleWaterSleeveCurve } from './RibbonTrail';
import {
  applyLivingFaceToBip01,
  createLivingFaceState,
  createLivingMotionState,
  stepLivingPose,
} from './livingMotion';
import {
  applyHandShapesToBip01,
  applyPoseToBip01,
  calibrateBip01Rig,
  createFingerAnimState,
  getBip01JointWorldPos,
  type Bip01Rig,
} from './retargetBip01';

function makeSampled(
  pose: Pose,
  root: { pos?: [number, number, number]; rotY?: number } = {},
  hands: { l?: HandShape; r?: HandShape } = {},
): SampledPose {
  return {
    pose,
    root: {
      pos: root.pos ? [root.pos[0], root.pos[1], root.pos[2]] : [0, 0, 0],
      rotY: root.rotY ?? 0,
    },
    hands: {
      l: hands.l ?? 'natural',
      r: hands.r ?? 'natural',
    },
  };
}

let rig: Bip01Rig;

beforeAll(async () => {
  // Minimal browser shims so GLTFLoader parses embedded WebP buffers cleanly in Vitest Node env
  const g = globalThis as Record<string, unknown>;
  if (!g.self) g.self = globalThis;
  if (!g.createImageBitmap) {
    g.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
  }

  await MeshoptDecoder.ready;
  const glbPath = path.resolve(process.cwd(), 'public/models/dancer-female.glb');
  const buf = fs.readFileSync(glbPath);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(ab, '', resolve, reject);
  });

  rig = calibrateBip01Rig(gltf.scene);
});

describe('retargetBip01: calibration & canonical coordinate conventions', () => {
  it('calibrates the 80-bone Rocketbox rig, 30 finger bones, ARKit morphs, and non-identity Bip01 parent', () => {
    expect(Object.keys(rig.bones).length).toBeGreaterThanOrEqual(75);
    expect(rig.avatarScale).toBeGreaterThan(0.9);
    expect(rig.avatarScale).toBeLessThan(1.02);
    expect(rig.leftFootContact).not.toBeNull();
    expect(rig.rightFootContact).not.toBeNull();
    expect(rig.lHandBone).not.toBeNull();
    expect(rig.rHandBone).not.toBeNull();
    expect(rig.headBone).not.toBeNull();
    expect(rig.morphMeshes.length).toBeGreaterThan(0);

    // Ensure Bip01's -90° Y parent rotation is captured so the dancer faces +Z (never sideways!)
    expect(Math.abs(rig.pelvisParentBindWorldQuat.y)).toBeGreaterThan(0.5);

    // All 5 fingers x 3 phalanges on both hands present
    for (const side of [rig.leftFingers, rig.rightFingers]) {
      for (const chain of Object.values(side)) {
        expect(chain.bones[0]).not.toBeNull();
        expect(chain.bones[1]).not.toBeNull();
        expect(chain.bones[2]).not.toBeNull();
      }
    }
  });

  it('produces symmetric upright canonical I-pose facing +Z with arms straight down and feet grounded', () => {
    applyPoseToBip01(rig, makeSampled({}), true);

    const head = getBip01JointWorldPos(rig, 'Bip01_Head')!;
    const nose = getBip01JointWorldPos(rig, 'Bip01_MNose')!;
    const lSh = getBip01JointWorldPos(rig, 'Bip01_L_UpperArm')!;
    const rSh = getBip01JointWorldPos(rig, 'Bip01_R_UpperArm')!;
    const lElb = getBip01JointWorldPos(rig, 'Bip01_L_Forearm')!;
    const lWr = getBip01JointWorldPos(rig, 'Bip01_L_Hand')!;
    const lFoot = getBip01JointWorldPos(rig, 'Bip01_L_Foot')!;
    const lToe = getBip01JointWorldPos(rig, 'Bip01_L_Toe0')!;
    const rToe = getBip01JointWorldPos(rig, 'Bip01_R_Toe0')!;

    // Faces +Z: nose and toes are strictly forward (+Z) of head/ankle
    expect(nose.z).toBeGreaterThan(head.z + 0.08);
    expect(lToe.z).toBeGreaterThan(lFoot.z + 0.08);
    expect(rToe.z).toBeGreaterThan(lFoot.z + 0.08);
    // Symmetric left (+X) vs right (-X)
    expect(lSh.x).toBeGreaterThan(0.12);
    expect(rSh.x).toBeCloseTo(-lSh.x, 2);

    // Arms hang straight down along -Y in rest I-pose (NOT stuck out in A-pose!)
    expect(Math.abs(lElb.x - lSh.x)).toBeLessThan(0.03);
    expect(lElb.y).toBeLessThan(lSh.y - 0.2);
    expect(Math.abs(lWr.x - lElb.x)).toBeLessThan(0.03);
    expect(lWr.y).toBeLessThan(lElb.y - 0.18);

    // Feet sit close to floor y = 0 and point straight forward (+Z)
    expect(lToe.y).toBeGreaterThan(-0.02);
    expect(lToe.y).toBeLessThan(0.04);
    expect(Math.abs(lToe.x - lFoot.x)).toBeLessThan(0.03);
  });

  it('obeys exact ChinaDance Euler XYZ sign conventions for limbs, spine, turnout, and head isolation', () => {
    // 1. Forward left arm raise (-X swings toward +Z)
    applyPoseToBip01(rig, makeSampled({ lUpperArm: [-90, 0, 0] }), true);
    const lShFwd = getBip01JointWorldPos(rig, 'Bip01_L_UpperArm')!;
    const lElbFwd = getBip01JointWorldPos(rig, 'Bip01_L_Forearm')!;
    expect(lElbFwd.z - lShFwd.z).toBeGreaterThan(0.2);
    expect(Math.abs(lElbFwd.y - lShFwd.y)).toBeLessThan(0.06);

    // 2. Side abduction (+Z lifts left arm +X; -Z lifts right arm -X)
    applyPoseToBip01(rig, makeSampled({ lUpperArm: [0, 0, 90], rUpperArm: [0, 0, -90] }), true);
    const lShSide = getBip01JointWorldPos(rig, 'Bip01_L_UpperArm')!;
    const lElbSide = getBip01JointWorldPos(rig, 'Bip01_L_Forearm')!;
    const rShSide = getBip01JointWorldPos(rig, 'Bip01_R_UpperArm')!;
    const rElbSide = getBip01JointWorldPos(rig, 'Bip01_R_Forearm')!;
    expect(lElbSide.x - lShSide.x).toBeGreaterThan(0.2);
    expect(rShSide.x - rElbSide.x).toBeGreaterThan(0.2);

    // 3. Elbow bend (-X folds forearm toward +Z)
    applyPoseToBip01(rig, makeSampled({ lForearm: [-90, 0, 0] }), true);
    const lElbBend = getBip01JointWorldPos(rig, 'Bip01_L_Forearm')!;
    const lWrBend = getBip01JointWorldPos(rig, 'Bip01_L_Hand')!;
    expect(lWrBend.z - lElbBend.z).toBeGreaterThan(0.18);

    // 4. Knee bend (+X folds shin backward -Z)
    applyPoseToBip01(rig, makeSampled({ rShin: [90, 0, 0] }), true);
    const rKnee = getBip01JointWorldPos(rig, 'Bip01_R_Calf')!;
    const rAnk = getBip01JointWorldPos(rig, 'Bip01_R_Foot')!;
    expect(rKnee.z - rAnk.z).toBeGreaterThan(0.3);

    // 5. Hip turnout (八字步: +Y left thigh -> toes +X, -Y right thigh -> toes -X)
    applyPoseToBip01(rig, makeSampled({}), true);
    const restLToeX = getBip01JointWorldPos(rig, 'Bip01_L_Toe0')!.x;
    const restRToeX = getBip01JointWorldPos(rig, 'Bip01_R_Toe0')!.x;
    applyPoseToBip01(rig, makeSampled({ lThigh: [0, 45, 0], rThigh: [0, -45, 0] }), true);
    expect(getBip01JointWorldPos(rig, 'Bip01_L_Toe0')!.x).toBeGreaterThan(restLToeX + 0.05);
    expect(getBip01JointWorldPos(rig, 'Bip01_R_Toe0')!.x).toBeLessThan(restRToeX - 0.05);

    // 6. Head yaw isolation: turning head 45° left must NOT drag shoulders sideways
    applyPoseToBip01(rig, makeSampled({}), true);
    const shRestL = getBip01JointWorldPos(rig, 'Bip01_L_UpperArm')!.clone();
    const noseRestX = getBip01JointWorldPos(rig, 'Bip01_MNose')!.x;
    applyPoseToBip01(rig, makeSampled({ neck: [0, 20, 0], head: [0, 35, 0] }), true);
    const shTurnL = getBip01JointWorldPos(rig, 'Bip01_L_UpperArm')!;
    const noseTurnX = getBip01JointWorldPos(rig, 'Bip01_MNose')!.x;
    expect(noseTurnX).toBeGreaterThan(noseRestX + 0.04);
    expect(shTurnL.distanceTo(shRestL)).toBeLessThan(0.015);

    // 7. Root rotY: -90 faces 3点 (-X); +90 faces 7点 (+X)
    applyPoseToBip01(rig, makeSampled({}, { rotY: -90 }), true);
    expect(getBip01JointWorldPos(rig, 'Bip01_MNose')!.x).toBeLessThan(-0.04);
    applyPoseToBip01(rig, makeSampled({}, { rotY: 90 }), true);
    expect(getBip01JointWorldPos(rig, 'Bip01_MNose')!.x).toBeGreaterThan(0.04);
  });
});

describe('retargetBip01: Chinese dance hand shapes & 64-motion grounding stress test', () => {
  it('articulates all 7 Chinese dance hand shapes distinctly on real finger phalanges', () => {
    const fState = createFingerAnimState();
    applyPoseToBip01(rig, makeSampled({}), true);

    const fingerCurlDist = (shape: HandShape, fingerIdx: number): number => {
      applyHandShapesToBip01(rig, shape, shape, fState, 0.016, true);
      rig.rootObject.updateMatrixWorld(true);
      const hand = getBip01JointWorldPos(rig, 'Bip01_L_Hand')!;
      const tip = getBip01JointWorldPos(rig, `Bip01_L_Finger${fingerIdx}2`)!;
      return hand.distanceTo(tip);
    };

    // Fist (拳) curls index/middle/ring/pinky closer to palm than straight 虎口掌
    expect(fingerCurlDist('quan', 1)).toBeLessThan(fingerCurlDist('hukouzhang', 1) - 0.02);
    expect(fingerCurlDist('quan', 2)).toBeLessThan(fingerCurlDist('hukouzhang', 2) - 0.02);

    // Sword finger (剑指): index stays extended while ring curls tightly
    const jianzhiIdx = fingerCurlDist('jianzhi', 1);
    const jianzhiRing = fingerCurlDist('jianzhi', 3);
    expect(jianzhiIdx).toBeGreaterThan(jianzhiRing + 0.02);

    // Peacock hand (孔雀手): index curls toward thumb while middle extends back
    const kongqueIdx = fingerCurlDist('kongque', 1);
    const kongqueMid = fingerCurlDist('kongque', 2);
    expect(kongqueMid).toBeGreaterThan(kongqueIdx + 0.015);
  });

  it('pinches thumb cleanly inward toward palm/index on BOTH left and right hands (no inverted thumb axis)', () => {
    const fState = createFingerAnimState();
    applyPoseToBip01(rig, makeSampled({}), true);

    const tipDist = (side: 'L' | 'R', shape: HandShape, fingerIdx: number): number => {
      applyHandShapesToBip01(rig, shape, shape, fState, 0.016, true);
      rig.rootObject.updateMatrixWorld(true);
      const thumbTip = getBip01JointWorldPos(rig, `Bip01_${side}_Finger02`)!;
      const otherTip = getBip01JointWorldPos(rig, `Bip01_${side}_Finger${fingerIdx}2`)!;
      return thumbTip.distanceTo(otherTip);
    };

    // On BOTH L and R hands, kongque pinches thumb+index MUCH closer than open hukouzhang
    for (const side of ['L', 'R'] as const) {
      const kqPinch = tipDist(side, 'kongque', 1);
      const hkOpen = tipDist(side, 'hukouzhang', 1);
      expect(kqPinch, `${side} kongque thumb-index pinch`).toBeLessThan(hkOpen - 0.03);

      // On BOTH L and R hands, lanhuazhi draws thumb+middle closer than open hukouzhang
      const lhzPinch = tipDist(side, 'lanhuazhi', 2);
      const hkMid = tipDist(side, 'hukouzhang', 2);
      expect(lhzPinch, `${side} lanhuazhi thumb-middle pinch`).toBeLessThan(hkMid - 0.03);
    }
  });

  it('prevents ankle/foot self-collision in deep turned-out plié (jx-dun) while preserving staggered steps', () => {
    const dun = getMotion('jx-dun')!;
    applyPoseToBip01(rig, samplePose(dun, 4), true);
    const lFootDun = getBip01JointWorldPos(rig, 'Bip01_L_Foot')!;
    const rFootDun = getBip01JointWorldPos(rig, 'Bip01_R_Foot')!;
    // Heels sit cleanly side-by-side (lFoot.x strictly left/+X of rFoot.x by >= 8cm, NEVER crossed!)
    expect(lFootDun.x - rFootDun.x).toBeGreaterThan(0.08);

    // Staggered front/back steps like pos-dingzi keep their natural front/back depth separation
    const dingzi = getMotion('pos-dingzi')!;
    applyPoseToBip01(rig, samplePose(dingzi, 0), true);
    const lFootDz = getBip01JointWorldPos(rig, 'Bip01_L_Foot')!;
    const rFootDz = getBip01JointWorldPos(rig, 'Bip01_R_Foot')!;
    expect(Math.abs(rFootDz.z - lFootDz.z)).toBeGreaterThan(0.15);
  });

  it('strips isolated casual wrist bracelet triangles cleanly while preserving body geometry', () => {
    let bodyMesh: THREE.SkinnedMesh | null = null;
    rig.rootObject.traverse((o) => {
      const sm = o as THREE.SkinnedMesh;
      if (sm.isSkinnedMesh && (sm.material as THREE.Material)?.name?.toLowerCase().includes('body')) {
        bodyMesh = sm;
      }
    });
    expect(bodyMesh).not.toBeNull();
    const geomClone = bodyMesh!.geometry.clone();
    const beforeTris = geomClone.getIndex()!.count / 3;
    const removed = stripWristBraceletTriangles(geomClone);
    const afterTris = geomClone.getIndex()!.count / 3;
    expect(removed).toBeGreaterThan(80);
    expect(afterTris).toBeGreaterThan(beforeTris * 0.9);
    geomClone.dispose();
  });

  it('tailors casual tank straps, hip bow, jeans cuffs, and choppy bob hair safely without corrupting Meshopt buffers', async () => {
    // Load a fresh clone of the GLB so we test all geometry tailoring transforms on real Meshopt quantized buffers
    const glbPath = path.resolve(process.cwd(), 'public/models/dancer-female.glb');
    const buf = fs.readFileSync(glbPath);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
      loader.parse(ab, '', resolve, reject);
    });
    gltf.scene.updateMatrixWorld(true);

    let strippedOverlays = 0;
    let taperedLegVerts = 0;
    let strippedNapeTris = 0;
    let tuckedShellVerts = 0;
    let trimmedBobCards = 0;

    gltf.scene.traverse((o) => {
      const sm = o as THREE.SkinnedMesh;
      if (!sm.isSkinnedMesh) return;
      sm.skeleton?.update();
      const mname = ((sm.material as THREE.Material)?.name || '').toLowerCase();
      if (mname.includes('body')) {
        stripWristBraceletTriangles(sm.geometry);
        strippedOverlays = stripCasualCostumeOverlayTriangles(sm.geometry);
        taperedLegVerts = taperDanceLeggingsGeometry(sm);
      } else if (mname.includes('head')) {
        const res = tailorClassicalHeadGeometry(sm);
        strippedNapeTris = res.strippedNapeTris;
        tuckedShellVerts = res.tuckedShellVerts;
      } else if (mname.includes('opacity')) {
        trimmedBobCards = trimLowBobHairCards(sm);
      }
    });

    expect(strippedOverlays).toBeGreaterThan(280); // 317 detached hip bow tris (watertight shoulder panels preserved!)
    expect(taperedLegVerts).toBeGreaterThan(100);
    expect(strippedNapeTris).toBeGreaterThan(320); // all 4 detached nape bob chunks including rear Z < -0.02 tris
    expect(tuckedShellVerts).toBeGreaterThan(50);
    expect(trimmedBobCards).toBeGreaterThan(280); // strips all choppy nape & jaw-dangling bob cards while preserving eyelashes & bangs!

    // Verify ZERO neck-side dangling hair slivers protrude past her slender neck (Y in 1.47..1.545, |X| > 0.055)
    // and ZERO detached rear nape triangles remain below Y=1.50 behind her neck!
    gltf.scene.traverse((o) => {
      const sm = o as THREE.SkinnedMesh;
      if (!sm.isSkinnedMesh) return;
      const mname = ((sm.material as THREE.Material)?.name || '').toLowerCase();
      if (!mname.includes('head')) return;
      const pos = sm.geometry.getAttribute('position');
      const uv = sm.geometry.getAttribute('uv');
      const idx = sm.geometry.getIndex()!;
      const used = new Set<number>();
      for (let i = 0; i < idx.count; i++) used.add(idx.getX(i));
      const vTmp = new THREE.Vector3();
      let neckSlivers = 0;
      let rearDangling = 0;
      for (const vi of used) {
        vTmp.fromBufferAttribute(pos, vi);
        sm.applyBoneTransform(vi, vTmp);
        vTmp.applyMatrix4(sm.matrixWorld);
        if (vTmp.y >= 1.47 && vTmp.y <= 1.545 && Math.abs(vTmp.x) > 0.055) neckSlivers++;
        if (vTmp.y < 1.5 && vTmp.z < -0.115 && uv.getY(vi) > 0.65) rearDangling++;
      }
      expect(neckSlivers, 'zero neck-side hair slivers').toBe(0);
      expect(rearDangling, 'zero detached rear nape tris').toBe(0);
    });

    // Verify eyelashes (z > 0.038, y ~ 1.60..1.62) remained 100% intact on f003_opacity while jaw spikes (minY < 1.58, z < 0.02) were removed
    gltf.scene.traverse((o) => {
      const sm = o as THREE.SkinnedMesh;
      if (!sm.isSkinnedMesh) return;
      const mname = ((sm.material as THREE.Material)?.name || '').toLowerCase();
      if (!mname.includes('opacity')) return;
      const pos = sm.geometry.getAttribute('position');
      const idx = sm.geometry.getIndex()!;
      const vTmp = new THREE.Vector3();
      let eyelashVerts = 0;
      for (let i = 0; i < idx.count; i++) {
        const vi = idx.getX(i);
        vTmp.fromBufferAttribute(pos, vi);
        sm.applyBoneTransform(vi, vTmp);
        vTmp.applyMatrix4(sm.matrixWorld);
        if (vTmp.z > 0.036 && vTmp.y > 1.595 && vTmp.y < 1.626) eyelashVerts++;
      }
      expect(eyelashVerts).toBeGreaterThan(100);
    });

    // Verify sleek tapered dance tights with ZERO bell-bottom ankle cuff flare (y in 0.04..0.10: maxR < 5.2cm, no heel drag < 4.5cm)
    gltf.scene.traverse((o) => {
      const sm = o as THREE.SkinnedMesh;
      if (!sm.isSkinnedMesh) return;
      const mname = ((sm.material as THREE.Material)?.name || '').toLowerCase();
      if (!mname.includes('body')) return;
      const pos = sm.geometry.getAttribute('position');
      const uv = sm.geometry.getAttribute('uv');
      const lFootBone = sm.skeleton.bones.find((b) => b.name === 'Bip01_L_Foot')!;
      const pLF = new THREE.Vector3();
      lFootBone.getWorldPosition(pLF);
      const vTmp = new THREE.Vector3();
      let maxAnkleR = 0;
      let minPantsY = Infinity;
      for (let i = 0; i < pos.count; i++) {
        const u = uv.getX(i);
        const v = uv.getY(i);
        if (!(u > 0.695 && v > 0.6)) continue;
        vTmp.fromBufferAttribute(pos, i);
        sm.applyBoneTransform(i, vTmp);
        vTmp.applyMatrix4(sm.matrixWorld);
        if (vTmp.y < minPantsY) minPantsY = vTmp.y;
        if (vTmp.y >= 0.04 && vTmp.y <= 0.1) {
          maxAnkleR = Math.max(maxAnkleR, Math.hypot(vTmp.x - pLF.x, vTmp.z - pLF.z));
        }
      }
      expect(maxAnkleR, 'zero bell-bottom ankle cuff flare').toBeLessThan(0.052);
      expect(minPantsY, 'zero floor-dragging heel cuff').toBeGreaterThan(0.048);
    });

    // Crucial invariant: every skinned vertex stays cleanly within realistic human body bounds (zero exploded spikes!)
    const v3 = new THREE.Vector3();
    gltf.scene.traverse((o) => {
      const sm = o as THREE.SkinnedMesh;
      if (!sm.isSkinnedMesh) return;
      const pos = sm.geometry.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        v3.fromBufferAttribute(pos, i);
        sm.applyBoneTransform(i, v3);
        v3.applyMatrix4(sm.matrixWorld);
        expect(Number.isFinite(v3.x) && Number.isFinite(v3.y) && Number.isFinite(v3.z)).toBe(true);
        expect(Math.abs(v3.x)).toBeLessThan(0.95);
        expect(v3.y).toBeGreaterThan(-0.08);
        expect(v3.y).toBeLessThan(1.9);
        expect(Math.abs(v3.z)).toBeLessThan(0.45);
      }
    });
  });

  it('levels grounded support foot soles flat (eliminating ankle roll) and balances fk-dai-sandaowan S-curve over planted feet', () => {
    const checkFlatFoot = (motionId: string, t: number, side: 'L' | 'R') => {
      const m = getMotion(motionId)!;
      applyPoseToBip01(rig, samplePose(m, t), true);
      const fc = side === 'L' ? rig.leftFootContact! : rig.rightFootContact!;
      const pHeel = fc.heelLocal.clone().applyMatrix4(fc.footBone.matrixWorld);
      const pToe = fc.toeLocal.clone().applyMatrix4((fc.toeBone ?? fc.footBone).matrixWorld);
      // Both heel and toe rest close to floor (level sole, zero hovering!)
      expect(Math.abs(pHeel.y - pToe.y), `${motionId}@${t} ${side} heel-toe level`).toBeLessThan(0.032);
      expect(Math.min(pHeel.y, pToe.y), `${motionId}@${t} ${side} grounded`).toBeLessThan(0.04);

      // Lateral ankle roll check: foot world-up aligns tightly with +Y (not rolling onto shoe outer edge!)
      const footQ = new THREE.Quaternion();
      fc.footBone.getWorldQuaternion(footQ);
      const iPoseInv = rig.iPoseWorldQuats[`Bip01_${side}_Foot`].clone().invert();
      const canonFootQ = footQ.multiply(iPoseInv);
      const footUp = new THREE.Vector3(0, 1, 0).applyQuaternion(canonFootQ);
      expect(footUp.y, `${motionId}@${t} ${side} sole flat upright`).toBeGreaterThan(0.95);
    };

    // Demi-plié (t=2 脚跟踩实), Dai S-curve, Dai peacock spread, Yunshou weight shift, Tanhai support leg
    checkFlatFoot('jx-dun', 2, 'L');
    checkFlatFoot('jx-dun', 2, 'R');
    checkFlatFoot('fk-dai-sandaowan', 2, 'L');
    checkFlatFoot('fk-dai-sandaowan', 2, 'R');
    checkFlatFoot('fk-dai-kongque', 4, 'L');
    checkFlatFoot('fk-dai-kongque', 4, 'R');
    checkFlatFoot('sy-yunshou', 0, 'L');
    checkFlatFoot('sy-yunshou', 0, 'R');
    checkFlatFoot('jx-tanhai', 4, 'L'); // standing support leg flat on floor

    // Grand plié (jx-dun t=4): authentic slight heel release on balls of feet with ZERO lateral ankle sprain roll!
    const dun = getMotion('jx-dun')!;
    applyPoseToBip01(rig, samplePose(dun, 4), true);
    for (const side of ['L', 'R'] as const) {
      const fc = side === 'L' ? rig.leftFootContact! : rig.rightFootContact!;
      const footQ = new THREE.Quaternion();
      fc.footBone.getWorldQuaternion(footQ);
      const iPoseInv = rig.iPoseWorldQuats[`Bip01_${side}_Foot`].clone().invert();
      const canonFootQ = footQ.multiply(iPoseInv);
      const footRight = new THREE.Vector3(1, 0, 0).applyQuaternion(canonFootQ);
      // Lateral axis stays horizontal (|footRight.y| < 0.08 -> zero outer-edge ankle roll!)
      expect(Math.abs(footRight.y), `jx-dun@4 ${side} zero lateral ankle roll`).toBeLessThan(0.08);
    }

    // Authentic Dai S-curve balance: pelvis shifts laterally right (-X), while chest counter-curves back over planted feet
    const sdw = getMotion('fk-dai-sandaowan')!;
    applyPoseToBip01(rig, samplePose(sdw, 2), true);
    const lFoot = getBip01JointWorldPos(rig, 'Bip01_L_Foot')!;
    const rFoot = getBip01JointWorldPos(rig, 'Bip01_R_Foot')!;
    const pelvis = getBip01JointWorldPos(rig, 'Bip01_Pelvis')!;
    const chest = getBip01JointWorldPos(rig, 'Bip01_Spine2')!;
    const feetMidX = (lFoot.x + rFoot.x) * 0.5;
    // Pelvis shifted clearly right of feet center, while ribcage counter-balances back toward/over center!
    expect(pelvis.x).toBeLessThan(feetMidX - 0.03);
    expect(Math.abs(chest.x - feetMidX)).toBeLessThan(0.08);
    expect(lFoot.x - rFoot.x).toBeGreaterThan(0.1);
  });

  it('builds and updates 3D classical chignon bun + dual-layer dynamic gauze skirt cleanly across extreme poses', () => {
    const costume = createDancerCostumeRig(rig, false);
    expect(costume.hairGroup).not.toBeNull();
    expect(costume.worldGroup.children.length).toBeGreaterThanOrEqual(4); // sash + 2 skirts + 2 streamers

    for (const [id, t] of [
      ['arm-shanbang', 0],
      ['jx-dun', 4],
      ['jx-datitui', 1.8],
      ['jx-tanhai', 4],
      ['fk-dai-sandaowan', 2],
    ] as const) {
      applyPoseToBip01(rig, samplePose(getMotion(id)!, t), true);
      costume.update(rig, 0.016, 1.0);

      // Every skirt & streamer vertex must stay finite and clear of floor
      costume.worldGroup.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.name.includes('Skirt')) return;
        const pos = mesh.geometry.getAttribute('position');
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const z = pos.getZ(i);
          expect(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z), `${id} skirt finite`).toBe(true);
          expect(y, `${id} skirt above floor`).toBeGreaterThanOrEqual(0.025);
        }
      });

      // Crucial regression check: in grand plié (jx-dun@t=4), the outer gauze skirt MUST drape over the wide open knees
      // (max |x| >= knee |x| + 0.05m), NEVER collapsing inward between the thighs!
      if (id === 'jx-dun') {
        const lKnee = getBip01JointWorldPos(rig, 'Bip01_L_Calf')!;
        const rKnee = getBip01JointWorldPos(rig, 'Bip01_R_Calf')!;
        const outer = costume.worldGroup.getObjectByName('ClassicalGauzeSkirtOuter') as THREE.Mesh;
        expect(outer).toBeTruthy();
        const pos = outer.geometry.getAttribute('position');
        let maxX = -Infinity;
        let minX = Infinity;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          if (x > maxX) maxX = x;
          if (x < minX) minX = x;
        }
        expect(maxX, 'jx-dun@4 outer skirt covers left knee').toBeGreaterThan(lKnee.x + 0.04);
        expect(minX, 'jx-dun@4 outer skirt covers right knee').toBeLessThan(rKnee.x - 0.04);
      }
    }
    costume.dispose();
  });

  it('keeps chest balanced over planted feet across all 64 motions (zero falling-mannequin leans)', () => {
    const vHeel = new THREE.Vector3();
    const vToe = new THREE.Vector3();
    for (const motion of allMotions) {
      for (let s = 0; s <= 8; s++) {
        const t = (motion.beats * s) / 8;
        const sp = samplePose(motion, t);
        applyPoseToBip01(rig, sp, true);
        if (Math.abs(sp.root.rotY) >= 20) continue;

        const fcL = rig.leftFootContact!;
        const fcR = rig.rightFootContact!;
        const lMinY = Math.min(
          vHeel.copy(fcL.heelLocal).applyMatrix4(fcL.footBone.matrixWorld).y,
          vToe.copy(fcL.toeLocal).applyMatrix4((fcL.toeBone ?? fcL.footBone).matrixWorld).y,
        );
        const rMinY = Math.min(
          vHeel.copy(fcR.heelLocal).applyMatrix4(fcR.footBone.matrixWorld).y,
          vToe.copy(fcR.toeLocal).applyMatrix4((fcR.toeBone ?? fcR.footBone).matrixWorld).y,
        );
        if (lMinY < 0.05 && rMinY < 0.05) {
          const lF = getBip01JointWorldPos(rig, 'Bip01_L_Foot')!;
          const rF = getBip01JointWorldPos(rig, 'Bip01_R_Foot')!;
          const ch = getBip01JointWorldPos(rig, 'Bip01_Spine2')!;
          const minBase = Math.min(lF.x, rF.x) - 0.14;
          const maxBase = Math.max(lF.x, rF.x) + 0.14;
          expect(
            ch.x >= minBase && ch.x <= maxBase,
            `${motion.id}@${t.toFixed(2)} chestX=${ch.x.toFixed(2)} outside [${minBase.toFixed(2)}, ${maxBase.toFixed(2)}]`,
          ).toBe(true);
        }
      }
    }
  });

  it('retargets all 64 production motions with finite transforms and clean floor grounding', () => {
    const fState = createFingerAnimState();
    const vHeel = new THREE.Vector3();
    const vToe = new THREE.Vector3();

    for (const motion of allMotions) {
      for (const frac of [0, 0.25, 0.5, 0.75, 0.99]) {
        const sampled = samplePose(motion, motion.beats * frac);
        applyPoseToBip01(rig, sampled, true);
        applyHandShapesToBip01(rig, sampled.hands.l, sampled.hands.r, fState, 0.016, true);

        // Verify all key bones remain finite
        for (const name of ['Bip01_Pelvis', 'Bip01_Spine2', 'Bip01_Head', 'Bip01_L_Hand', 'Bip01_R_Hand']) {
          const p = getBip01JointWorldPos(rig, name)!;
          expect(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z), `${motion.id} ${name}`).toBe(true);
        }

        // Verify lowest slipper contact does not sink below floor
        const fcL = rig.leftFootContact!;
        const fcR = rig.rightFootContact!;
        const minL = Math.min(
          vHeel.copy(fcL.heelLocal).applyMatrix4(fcL.footBone.matrixWorld).y,
          vToe.copy(fcL.toeLocal).applyMatrix4((fcL.toeBone ?? fcL.footBone).matrixWorld).y,
        );
        const minR = Math.min(
          vHeel.copy(fcR.heelLocal).applyMatrix4(fcR.footBone.matrixWorld).y,
          vToe.copy(fcR.toeLocal).applyMatrix4((fcR.toeBone ?? fcR.footBone).matrixWorld).y,
        );
        const lowestY = Math.min(minL, minR);
        expect(lowestY, `${motion.id}@${frac} sank below floor`).toBeGreaterThan(-0.015);
        expect(lowestY, `${motion.id}@${frac} floated too high`).toBeLessThan(0.35);
      }
    }
  });
});

describe('livingMotion: natural breathing, follow-through, blinking & gaze bounds', () => {
  it('snaps cleanly on pause/seek and smoothly interpolates with bounded breathing during play', () => {
    const state = createLivingMotionState();
    const pA = makeSampled({ chest: [0, 0, 0], lHand: [0, 0, 0] });
    const pB = makeSampled({ chest: [-15, 0, 0], lHand: [25, -15, 10] });

    // Initial paused snap
    const out0 = stepLivingPose(pA, state, 0.016, false, 0);
    expect(Math.abs(out0.pose.chest![0])).toBeLessThan(1.5);

    // Playing smooth follow-through: wrist trails gently behind target on first frame
    const outPlay = stepLivingPose(pB, state, 0.016, true, 0.5);
    expect(outPlay.pose.lHand![0]).toBeGreaterThan(2);
    expect(outPlay.pose.lHand![0]).toBeLessThan(25);

    // After 0.5s playback, converges tightly within breathing envelope (<2 deg)
    let cur = outPlay;
    for (let i = 0; i < 35; i++) {
      cur = stepLivingPose(pB, state, 0.016, true, 0.5 + i * 0.016);
    }
    expect(Math.abs(cur.pose.lHand![0] - 25)).toBeLessThan(1.0);
    expect(Math.abs(cur.pose.chest![0] - -15)).toBeLessThan(2.0);

    // Large seek jump snaps instantaneously even while playing
    const bigJump = makeSampled({ lUpperArm: [-120, 0, 0] }, { rotY: 180 });
    const jumped = stepLivingPose(bigJump, state, 0.016, true, 2.0);
    expect(jumped.root.rotY).toBeCloseTo(180, 5);
    expect(jumped.pose.lUpperArm![0]).toBeCloseTo(-120, 5);
  });

  it('animates natural blinking, serene smile, single-source eyeball gaze (zero EyeLook morph double-rotation), and choreographed gaze', () => {
    const faceState = createLivingFaceState();
    const camPos = new THREE.Vector3(0, 1.3, 3.2);
    const shanbang = getMotion('arm-shanbang')!;
    const sbPose = samplePose(shanbang, 0);
    applyPoseToBip01(rig, sbPose, true);

    // 1. Symmetric front-gaze 山膀 ("平视1点") stays centered & calm (never stares sideways at a random wrist!)
    const frontGaze = getActiveGaze(shanbang, 0);
    expect(frontGaze).toBeTruthy();
    let sawBlink = false;
    for (let i = 0; i < 300; i++) {
      applyLivingFaceToBip01(rig, sbPose, faceState, 0.03, i * 0.03, camPos, frontGaze, false);
      expect(Math.abs(faceState.eyeYawDeg)).toBeLessThan(3.0);
      expect(faceState.eyePitchDeg).toBeGreaterThanOrEqual(-6.01);
      expect(faceState.eyePitchDeg).toBeLessThanOrEqual(7.01);
      expect(faceState.smileWeight).toBeGreaterThan(0.1);
      expect(faceState.smileWeight).toBeLessThan(0.38);
      if (faceState.blinkPhase >= 0) sawBlink = true;
    }
    expect(sawBlink).toBe(true);

    // 2. Verify zero ARKit EyeLook morph double-rotation on eyeball vertices & no sad inner-brow furrow
    const headMesh = rig.morphMeshes[0];
    const getMorph = (name: string) => {
      const idx = headMesh.morphTargetDictionary![name];
      return idx !== undefined ? headMesh.morphTargetInfluences![idx] : 0;
    };
    for (const m of [
      'AK_11_EyeLookDownLeft',
      'AK_12_EyeLookDownRight',
      'AK_13_EyeLookInLeft',
      'AK_14_EyeLookInRight',
      'AK_15_EyeLookOutLeft',
      'AK_16_EyeLookOutRight',
      'AK_17_EyeLookUpLeft',
      'AK_18_EyeLookUpRight',
    ]) {
      expect(getMorph(m), `${m} must stay 0`).toBe(0);
    }
    expect(getMorph('AK_03_BrowInnerUp')).toBeLessThan(0.03);

    // 3. Choreographed "随左手看8点" looks left (+yaw), "随右手看2点" looks right (-yaw), and mirror flips it cleanly
    const raisedPose = makeSampled({ lUpperArm: [-55, 0, 75], rUpperArm: [-55, 0, -75] });
    applyPoseToBip01(rig, raisedPose, true);
    const fsL = createLivingFaceState();
    applyLivingFaceToBip01(rig, raisedPose, fsL, 0, 0, camPos, '随左手看8点', false);
    expect(fsL.eyeYawDeg).toBeGreaterThan(3);

    const fsR = createLivingFaceState();
    applyLivingFaceToBip01(rig, raisedPose, fsR, 0, 0, camPos, '随右手看2点', false);
    expect(fsR.eyeYawDeg).toBeLessThan(-3);

    const fsMirrored = createLivingFaceState();
    applyLivingFaceToBip01(rig, raisedPose, fsMirrored, 0, 0, camPos, '随左手看8点', true);
    expect(fsMirrored.eyeYawDeg).toBeLessThan(-3);
  });

  it('unwraps 720-degree spin loop resets smoothly without snapping arm follow-through', () => {
    const state = createLivingMotionState();
    const preWrap = makeSampled({ lHand: [10, 0, 0] }, { rotY: -718 });
    const postWrap = makeSampled({ lHand: [20, 0, 0] }, { rotY: 2 });
    stepLivingPose(preWrap, state, 0, false, 0);
    const out = stepLivingPose(postWrap, state, 0.016, true, 0.016);
    // Smooth follow-through preserved on wrist (trails gently between 10 and 20, did not hard-snap!)
    expect(out.pose.lHand![0]).toBeGreaterThan(10.5);
    expect(out.pose.lHand![0]).toBeLessThan(19.5);
    // Root rotation smoothly unwrapped near 0 (not jumped 720 deg!)
    expect(Math.abs(out.root.rotY)).toBeLessThan(5);
  });

  it('generates bounded proximal-to-distal wrist/finger silk wave during active arm sweeps and zeros cleanly on pause', () => {
    const state = createLivingMotionState();
    const pStart = makeSampled({ lUpperArm: [-10, 0, 20], lForearm: [-20, 0, 0], lHand: [0, 0, 0] });
    const pSweep = makeSampled({ lUpperArm: [-45, 0, 55], lForearm: [-50, 0, 0], lHand: [0, 0, 0] });

    stepLivingPose(pStart, state, 0, false, 0);
    expect(state.lFingerWave).toBe(0);

    // Sweep arm rapidly during active playback -> finger silk wave activates smoothly within [-1, 1]
    let peakWave = 0;
    for (let i = 1; i <= 6; i++) {
      stepLivingPose(pSweep, state, 0.016, true, i * 0.016);
      expect(Math.abs(state.lFingerWave)).toBeLessThanOrEqual(1);
      peakWave = Math.max(peakWave, Math.abs(state.lFingerWave));
    }
    expect(peakWave).toBeGreaterThan(0.15);

    // Pausing snaps cleanly & zeroes dynamic wave
    stepLivingPose(pSweep, state, 0.016, false, 0.2);
    expect(state.lFingerWave).toBe(0);
    expect(state.rFingerWave).toBe(0);
  });

  it('keeps ALL skirt rings (0..10) continuous without kite spikes and waist streamers free of U-hooks across all 64 motions', () => {
    const costume = createDancerCostumeRig(rig, false);
    const cols = 52;
    const rings = 11;
    for (const motion of allMotions) {
      for (let s = 0; s <= 8; s++) {
        const t = (motion.beats * s) / 8;
        applyPoseToBip01(rig, samplePose(motion, t), true);
        costume.update(rig, 0, 0);
        const outer = costume.worldGroup.getObjectByName('ClassicalGauzeSkirtOuter') as THREE.Mesh;
        const pos = outer.geometry.getAttribute('position');
        for (let r = 0; r < rings; r++) {
          for (let c = 0; c < cols; c++) {
            const i0 = r * (cols + 1) + c;
            const i1 = (r + 1) * (cols + 1) + c;
            const step = Math.hypot(
              pos.getX(i1) - pos.getX(i0),
              pos.getY(i1) - pos.getY(i0),
              pos.getZ(i1) - pos.getZ(i0),
            );
            expect(step, `${motion.id}@${t.toFixed(2)} r=${r} c=${c}`).toBeLessThan(0.11);
          }
        }
        // Waist streamers must cascade monotonically downward (zero upward U-hooks on deep lunges like fk-hgd-fengliu!)
        for (const sn of ['WaistStreamerA', 'WaistStreamerB']) {
          const sm = costume.worldGroup.getObjectByName(sn) as THREE.Mesh;
          const sp = sm.geometry.getAttribute('position');
          for (let i = 1; i < 14; i++) {
            const yPrev = (sp.getY((i - 1) * 2) + sp.getY((i - 1) * 2 + 1)) * 0.5;
            const yCur = (sp.getY(i * 2) + sp.getY(i * 2 + 1)) * 0.5;
            if (yPrev > 0.1) {
              expect(yCur, `${motion.id}@${t.toFixed(2)} ${sn} seg ${i}`).toBeLessThanOrEqual(yPrev + 0.005);
            }
          }
        }
      }
    }
    costume.dispose();
  });

  it('drapes water-sleeves smoothly without upward butterfly-wing flings, low-FPS spikes, centerline snaps, or polyline kinks', () => {
    const simN = 18;
    const renderN = 44;
    const pts = Array.from({ length: simN }, () => new THREE.Vector3());
    const prevPts = Array.from({ length: simN }, () => new THREE.Vector3());
    const ctrlPts = Array.from({ length: simN }, () => new THREE.Vector3());
    const tmpPts = Array.from({ length: simN }, () => new THREE.Vector3());
    const smoothPts = Array.from({ length: renderN }, () => new THREE.Vector3());

    // 1. Initialize at raised shoulder-level wrist (like sy-tichen lift) then drop rapidly to hip level at BOTH 60fps & 15fps
    for (const fps of [60, 15] as const) {
      const dt = 1 / fps;
      const frames = Math.round(0.55 * fps);
      const head = new THREE.Vector3(0.45, 1.32, 0.12);
      let init = stepWaterSleeveSimulation(pts, prevPts, head, dt, 0, false, 1);
      expect(init).toBe(true);

      for (let f = 1; f <= frames; f++) {
        const frac = f / frames;
        head.set(0.45 - 0.32 * frac, 1.32 - 0.44 * frac, 0.12 + 0.06 * frac);
        init = stepWaterSleeveSimulation(pts, prevPts, head, dt, f * dt, init, 1);
        for (let i = 1; i < simN; i++) {
          expect(pts[i].y, `${fps}fps frame ${f} node ${i} must not soar above wrist`).toBeLessThan(head.y + 0.09);
          expect(pts[i].y).toBeGreaterThanOrEqual(0.027);
        }
      }
    }

    // 2. Smooth centerline crossing across x=0 (like sy-yunshou) produces zero abrupt lateral snap
    const headCross = new THREE.Vector3(0.18, 1.12, 0.24);
    let initCross = stepWaterSleeveSimulation(pts, prevPts, headCross, 1 / 60, 0, false, 1);
    let prevMidX = pts[9].x;
    for (let f = 1; f <= 30; f++) {
      const frac = f / 30;
      headCross.set(0.18 - 0.36 * frac, 1.12, 0.24);
      initCross = stepWaterSleeveSimulation(pts, prevPts, headCross, 1 / 60, f / 60, initCross, 1);
      expect(Math.abs(pts[9].x - prevMidX), `frame ${f} smooth x=0 crossing`).toBeLessThan(0.03);
      prevMidX = pts[9].x;
    }

    // 3. After poised hold (40 frames), sleeve hangs smoothly below wrist with small Catmull-Rom bend angles
    const headHold = new THREE.Vector3(0.13, 0.88, 0.18);
    let initHold = stepWaterSleeveSimulation(pts, prevPts, headHold, 1 / 60, 0, false, 1);
    for (let f = 1; f <= 40; f++) {
      initHold = stepWaterSleeveSimulation(pts, prevPts, headHold, 1 / 60, 0.6 + f / 60, initHold, 1);
    }
    expect(pts[simN - 1].y).toBeLessThan(headHold.y - 0.4);

    upsampleWaterSleeveCurve(pts, ctrlPts, tmpPts, smoothPts);
    const v1 = new THREE.Vector3();
    const v2 = new THREE.Vector3();
    let maxTurnRad = 0;
    for (let i = 1; i < renderN - 1; i++) {
      v1.subVectors(smoothPts[i], smoothPts[i - 1]).normalize();
      v2.subVectors(smoothPts[i + 1], smoothPts[i]).normalize();
      const dot = Math.max(-1, Math.min(1, v1.dot(v2)));
      maxTurnRad = Math.max(maxTurnRad, Math.acos(dot));
    }
    expect(maxTurnRad, 'upsampled water-sleeve has no sharp origami creases').toBeLessThan(0.22);

    // 4. Large teleport / stall resets cleanly downward instead of injecting upward velocity
    headHold.set(-0.4, 0.9, 0.1);
    stepWaterSleeveSimulation(pts, prevPts, headHold, 0.2, 2.0, initHold, 1);
    expect(pts[0].distanceTo(headHold)).toBeLessThan(1e-5);
    expect(pts[simN - 1].y).toBeLessThan(headHold.y - 0.4);
  });
});
