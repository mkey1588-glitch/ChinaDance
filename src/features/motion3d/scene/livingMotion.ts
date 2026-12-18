import * as THREE from 'three';
import type { JointName, Pose, SampledPose } from '@/core/types';
import { ALL_JOINTS } from '../kinematics';
import type { Bip01Rig } from './retargetBip01';

const DEG2RAD = Math.PI / 180;

/**
 * Per-joint smoothing rates (1/s) expressing proximal-to-distal Chinese dance wave dynamics:
 * 以腰带臂、以臂带肘、以肘带腕 (tight core for beat accuracy, silk-smooth distal follow-through).
 */
const JOINT_FOLLOW_RATE: Record<JointName, number> = {
  pelvis: 28,
  spine: 26,
  chest: 24,
  neck: 20,
  head: 17,
  lShoulder: 22,
  lUpperArm: 22,
  lForearm: 18,
  lHand: 14,
  rShoulder: 22,
  rUpperArm: 22,
  rForearm: 18,
  rHand: 14,
  lThigh: 28,
  lShin: 28,
  lFoot: 28,
  rThigh: 28,
  rShin: 28,
  rFoot: 28,
};

export interface LivingMotionState {
  initialized: boolean;
  smoothedPose: Record<JointName, [number, number, number]>;
  smoothedRootPos: [number, number, number];
  smoothedRootRotY: number;
  outputPose: Pose;
  outputSampled: SampledPose;
}

export function createLivingMotionState(): LivingMotionState {
  const smoothedPose = {} as Record<JointName, [number, number, number]>;
  const outputPose: Pose = {};
  for (const j of ALL_JOINTS) {
    smoothedPose[j] = [0, 0, 0];
    outputPose[j] = [0, 0, 0];
  }
  return {
    initialized: false,
    smoothedPose,
    smoothedRootPos: [0, 0, 0],
    smoothedRootRotY: 0,
    outputPose,
    outputSampled: {
      pose: outputPose,
      root: { pos: [0, 0, 0], rotY: 0 },
      hands: { l: 'natural', r: 'natural' },
    },
  };
}

/**
 * Steps the living-human motion layer (zero per-frame heap allocations).
 * - Smooths mechanical keyframe transitions with proximal-to-distal follow-through while playing.
 * - Snaps cleanly when paused, scrubbing, or crossing a large loop/seek discontinuity.
 * - Adds subtle continuous diaphragmatic breathing & living poise so the dancer never freezes like a mannequin.
 */
export function stepLivingPose(
  target: SampledPose,
  state: LivingMotionState,
  dt: number,
  playing: boolean,
  elapsedSec: number,
): SampledPose {
  const safeDt = Math.min(Math.max(dt, 0), 0.05);

  // Detect seek / motion switch / large wrap jump (e.g. 360->0 spin loop reset)
  let maxDeltaDeg = Math.abs(target.root.rotY - state.smoothedRootRotY);
  if (state.initialized) {
    for (const j of ALL_JOINTS) {
      const tRot = target.pose[j];
      const cRot = state.smoothedPose[j];
      const tx = tRot ? tRot[0] : 0;
      const ty = tRot ? tRot[1] : 0;
      const tz = tRot ? tRot[2] : 0;
      const d = Math.max(Math.abs(tx - cRot[0]), Math.abs(ty - cRot[1]), Math.abs(tz - cRot[2]));
      if (d > maxDeltaDeg) maxDeltaDeg = d;
    }
  }

  const shouldSnap = !state.initialized || !playing || maxDeltaDeg > 55 || safeDt <= 1e-6;

  if (shouldSnap) {
    for (const j of ALL_JOINTS) {
      const tRot = target.pose[j];
      const s = state.smoothedPose[j];
      s[0] = tRot ? tRot[0] : 0;
      s[1] = tRot ? tRot[1] : 0;
      s[2] = tRot ? tRot[2] : 0;
    }
    state.smoothedRootPos[0] = target.root.pos[0];
    state.smoothedRootPos[1] = target.root.pos[1];
    state.smoothedRootPos[2] = target.root.pos[2];
    state.smoothedRootRotY = target.root.rotY;
    state.initialized = true;
  } else {
    const rootAlpha = 1 - Math.exp(-26 * safeDt);
    state.smoothedRootPos[0] += (target.root.pos[0] - state.smoothedRootPos[0]) * rootAlpha;
    state.smoothedRootPos[1] += (target.root.pos[1] - state.smoothedRootPos[1]) * rootAlpha;
    state.smoothedRootPos[2] += (target.root.pos[2] - state.smoothedRootPos[2]) * rootAlpha;
    state.smoothedRootRotY += (target.root.rotY - state.smoothedRootRotY) * rootAlpha;

    for (const j of ALL_JOINTS) {
      const tRot = target.pose[j];
      const tx = tRot ? tRot[0] : 0;
      const ty = tRot ? tRot[1] : 0;
      const tz = tRot ? tRot[2] : 0;
      const s = state.smoothedPose[j];
      const alpha = 1 - Math.exp(-JOINT_FOLLOW_RATE[j] * safeDt);
      s[0] += (tx - s[0]) * alpha;
      s[1] += (ty - s[1]) * alpha;
      s[2] += (tz - s[2]) * alpha;
    }
  }

  // Copy smoothed base into outputPose
  for (const j of ALL_JOINTS) {
    const s = state.smoothedPose[j];
    const out = state.outputPose[j]!;
    out[0] = s[0];
    out[1] = s[1];
    out[2] = s[2];
  }

  // Subtle living diaphragmatic breath (气韵呼吸, ~14 breaths/min) + poise micro-life
  // Gentle enough (~0.6–0.9°) to feel authentically alive without altering keyframe teaching accuracy
  const breath = Math.sin(elapsedSec * 1.48) + 0.18 * Math.sin(elapsedSec * 2.96 - 0.6);
  const calmSway = Math.sin(elapsedSec * 0.68);
  const breathScale = playing ? 0.72 : 1.0;

  state.outputPose.chest![0] -= 0.78 * breath * breathScale;
  state.outputPose.spine![0] -= 0.32 * breath * breathScale;
  state.outputPose.lShoulder![2] += 0.42 * breath * breathScale;
  state.outputPose.rShoulder![2] -= 0.42 * breath * breathScale;
  // Subtle vestibulo-ocular head poise counter-pitch during breathing
  state.outputPose.head![0] += 0.35 * breath * breathScale;
  // Tiny serene balance micro-sway when paused or holding a static pose
  if (!playing) {
    state.outputPose.spine![2] += 0.28 * calmSway;
    state.outputPose.head![2] -= 0.18 * calmSway;
  }

  state.outputSampled.root.pos[0] = state.smoothedRootPos[0];
  state.outputSampled.root.pos[1] = state.smoothedRootPos[1];
  state.outputSampled.root.pos[2] = state.smoothedRootPos[2];
  state.outputSampled.root.rotY = state.smoothedRootRotY;
  state.outputSampled.hands.l = target.hands.l;
  state.outputSampled.hands.r = target.hands.r;

  return state.outputSampled;
}

export interface LivingFaceState {
  blinkTimer: number;
  nextBlinkInterval: number;
  blinkPhase: number; // -1 when not blinking, [0..1] during blink
  blinkIndex: number;
  eyeYawDeg: number;
  eyePitchDeg: number;
  smileWeight: number;
  browLiftWeight: number;
}

const BLINK_INTERVALS = [3.6, 4.4, 2.9, 5.1, 3.8, 4.7, 3.2] as const;

export function createLivingFaceState(): LivingFaceState {
  return {
    blinkTimer: 1.4,
    nextBlinkInterval: BLINK_INTERVALS[0],
    blinkPhase: -1,
    blinkIndex: 0,
    eyeYawDeg: 0,
    eyePitchDeg: 0,
    smileWeight: 0.2,
    browLiftWeight: 0.06,
  };
}

function setMorph(meshes: readonly THREE.SkinnedMesh[], name: string, value: number): void {
  const clamped = Math.max(0, Math.min(1, value));
  for (let i = 0; i < meshes.length; i++) {
    const m = meshes[i];
    const idx = m.morphTargetDictionary?.[name];
    if (idx !== undefined && m.morphTargetInfluences) {
      m.morphTargetInfluences[idx] = clamped;
    }
  }
}

const _vHeadPos = new THREE.Vector3();
const _vLHandPos = new THREE.Vector3();
const _vRHandPos = new THREE.Vector3();
const _vTargetLocal = new THREE.Vector3();
const _qHeadWorld = new THREE.Quaternion();
const _qHeadBindInv = new THREE.Quaternion();
const _qHeadFacing = new THREE.Quaternion();
const _qEyeYaw = new THREE.Quaternion();
const _qEyePitch = new THREE.Quaternion();

/**
 * Animates realistic living facial expression, natural blinking, soft eyelid follow-down,
 * and classical Chinese dance "眼随手动" (eye gaze tracking active hands / audience)
 * using Microsoft Rocketbox's 175 ARKit blendshapes + real eyeball bones.
 */
export function applyLivingFaceToBip01(
  rig: Bip01Rig,
  sampled: SampledPose,
  faceState: LivingFaceState,
  dt: number,
  elapsedSec: number,
  cameraWorldPos?: THREE.Vector3,
): void {
  const safeDt = Math.min(Math.max(dt, 0), 0.05);

  // 1. Natural human blink cycle (fast 85ms close, soft 155ms open)
  let blinkVal = 0;
  if (faceState.blinkPhase < 0) {
    faceState.blinkTimer += safeDt;
    if (faceState.blinkTimer >= faceState.nextBlinkInterval) {
      faceState.blinkTimer = 0;
      faceState.blinkPhase = 0;
      faceState.blinkIndex = (faceState.blinkIndex + 1) % BLINK_INTERVALS.length;
      faceState.nextBlinkInterval = BLINK_INTERVALS[faceState.blinkIndex];
    }
  } else {
    const blinkDuration = 0.24;
    faceState.blinkPhase += safeDt / blinkDuration;
    if (faceState.blinkPhase >= 1) {
      faceState.blinkPhase = -1;
      blinkVal = 0;
    } else if (faceState.blinkPhase < 0.36) {
      // Smooth quick close
      const u = faceState.blinkPhase / 0.36;
      blinkVal = u * u * (3 - 2 * u);
    } else {
      // Gentle natural open
      const u = (faceState.blinkPhase - 0.36) / 0.64;
      blinkVal = 1 - u * u * (3 - 2 * u);
    }
  }

  // 2. Serene Chinese classical dance poise expression modulated subtly by 提/沉 breath posture
  const chestPitch = sampled.pose.chest?.[0] ?? 0; // negative = lifted/expanded 提; positive = sunken 沉
  const headPitch = sampled.pose.head?.[0] ?? 0;
  const liftMood = Math.max(-1, Math.min(1, -chestPitch / 18));

  const targetSmile = 0.19 + liftMood * 0.07 + 0.02 * Math.sin(elapsedSec * 0.55);
  const targetBrow = 0.06 + Math.max(0, liftMood) * 0.09;
  const moodAlpha = 1 - Math.exp(-5 * safeDt);
  faceState.smileWeight += (targetSmile - faceState.smileWeight) * moodAlpha;
  faceState.browLiftWeight += (targetBrow - faceState.browLiftWeight) * moodAlpha;

  // Natural upper-eyelid lowering when gazing downward ("呼气沉、眼睑缓垂")
  const lidDroop = Math.max(0, Math.min(0.28, (headPitch - 4) * 0.014));
  const totalBlink = Math.min(0.96, Math.max(blinkVal, lidDroop));

  // 3. Soulful "眼随手动" eye gaze tracking
  let targetEyeYawDeg = 0;
  let targetEyePitchDeg = 0;

  if (rig.headBone && rig.lHandBone && rig.rHandBone) {
    rig.headBone.getWorldPosition(_vHeadPos);
    rig.lHandBone.getWorldPosition(_vLHandPos);
    rig.rHandBone.getWorldPosition(_vRHandPos);

    // Choose focal point: if either hand is raised expressively (> 1.08 m), let eyes softly follow it
    const lScore = _vLHandPos.y - 1.02 + Math.max(0, _vLHandPos.z) * 0.35;
    const rScore = _vRHandPos.y - 1.02 + Math.max(0, _vRHandPos.z) * 0.35;
    const bestScore = Math.max(lScore, rScore);

    let hasGazeTarget = false;
    if (bestScore > 0.12) {
      // Blend toward the active raised hand (soft 45% eye pull so gaze feels poised, never shifty)
      const activeHand = lScore >= rScore ? _vLHandPos : _vRHandPos;
      _vTargetLocal.copy(activeHand);
      hasGazeTarget = true;
    } else if (cameraWorldPos) {
      // Soft calm eye contact with the audience/viewer when standing or doing symmetrical low moves
      _vTargetLocal.copy(cameraWorldPos);
      hasGazeTarget = true;
    }

    if (hasGazeTarget) {
      _vTargetLocal.sub(_vHeadPos);
      // Transform world offset into head's canonical +Z facing frame (invariant to Biped local axes)
      rig.headBone.getWorldQuaternion(_qHeadWorld);
      const qHeadBind = rig.bindWorldQuats.Bip01_Head;
      if (qHeadBind) {
        _qHeadBindInv.copy(qHeadBind).invert();
        _qHeadFacing.copy(_qHeadWorld).multiply(_qHeadBindInv).invert();
        _vTargetLocal.applyQuaternion(_qHeadFacing);
        if (_vTargetLocal.z > 0.15) {
          const pull = bestScore > 0.12 ? 0.38 : 0.28;
          const rawYaw = (Math.atan2(_vTargetLocal.x, _vTargetLocal.z) / DEG2RAD) * pull;
          const rawPitch = (Math.atan2(-_vTargetLocal.y, Math.hypot(_vTargetLocal.x, _vTargetLocal.z)) / DEG2RAD) * pull;
          targetEyeYawDeg = Math.max(-11, Math.min(11, rawYaw));
          targetEyePitchDeg = Math.max(-7, Math.min(8, rawPitch));
        }
      }
    }
  }

  const eyeAlpha = 1 - Math.exp(-10 * safeDt);
  faceState.eyeYawDeg += (targetEyeYawDeg - faceState.eyeYawDeg) * eyeAlpha;
  faceState.eyePitchDeg += (targetEyePitchDeg - faceState.eyePitchDeg) * eyeAlpha;

  // Apply eyeball bone rotations cleanly around calibrated local eye axes
  const applyEyeBone = (
    name: 'Bip01_LEye' | 'Bip01_REye',
    yawAxis: THREE.Vector3,
    pitchAxis: THREE.Vector3,
  ) => {
    const bone = rig.bones[name];
    const bindQ = rig.bindLocalQuats[name];
    if (!bone || !bindQ) return;
    _qEyeYaw.setFromAxisAngle(yawAxis, faceState.eyeYawDeg * DEG2RAD);
    _qEyePitch.setFromAxisAngle(pitchAxis, faceState.eyePitchDeg * DEG2RAD);
    bone.quaternion.copy(bindQ).multiply(_qEyeYaw).multiply(_qEyePitch);
  };

  applyEyeBone('Bip01_LEye', rig.lEyeYawAxis, rig.lEyePitchAxis);
  applyEyeBone('Bip01_REye', rig.rEyeYawAxis, rig.rEyePitchAxis);

  // Apply ARKit facial morph targets (subtle, natural, living)
  const meshes = rig.morphMeshes;
  if (meshes.length > 0) {
    setMorph(meshes, 'AK_09_EyeBlinkLeft', totalBlink);
    setMorph(meshes, 'AK_10_EyeBlinkRight', totalBlink);

    // Subtle eyelid tracking for eye gaze
    const lookUp = Math.max(0, -faceState.eyePitchDeg / 14);
    const lookDown = Math.max(0, faceState.eyePitchDeg / 14);
    const lookLeft = Math.max(0, faceState.eyeYawDeg / 18); // +X is avatar left
    const lookRight = Math.max(0, -faceState.eyeYawDeg / 18);

    setMorph(meshes, 'AK_17_EyeLookUpLeft', lookUp * 0.45);
    setMorph(meshes, 'AK_18_EyeLookUpRight', lookUp * 0.45);
    setMorph(meshes, 'AK_11_EyeLookDownLeft', lookDown * 0.45);
    setMorph(meshes, 'AK_12_EyeLookDownRight', lookDown * 0.45);
    setMorph(meshes, 'AK_15_EyeLookOutLeft', lookLeft * 0.35);
    setMorph(meshes, 'AK_14_EyeLookInRight', lookLeft * 0.35);
    setMorph(meshes, 'AK_13_EyeLookInLeft', lookRight * 0.35);
    setMorph(meshes, 'AK_16_EyeLookOutRight', lookRight * 0.35);

    // Gentle classical dancer warm serene smile + matching warm cheek lift (Duchenne smile)
    setMorph(meshes, 'AK_44_MouthSmileLeft', faceState.smileWeight);
    setMorph(meshes, 'AK_45_MouthSmileRight', faceState.smileWeight);
    setMorph(meshes, 'AK_07_CheekSquintLeft', faceState.smileWeight * 0.36);
    setMorph(meshes, 'AK_08_CheekSquintRight', faceState.smileWeight * 0.36);
    setMorph(meshes, 'AK_28_MouthDimpleLeft', faceState.smileWeight * 0.18);
    setMorph(meshes, 'AK_29_MouthDimpleRight', faceState.smileWeight * 0.18);
    setMorph(meshes, 'AK_03_BrowInnerUp', faceState.browLiftWeight);
  }
}
