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
  pelvis: 26,
  spine: 23,
  chest: 20,
  neck: 17,
  head: 15,
  lShoulder: 21,
  lUpperArm: 19,
  lForearm: 15,
  lHand: 11.5,
  rShoulder: 21,
  rUpperArm: 19,
  rForearm: 15,
  rHand: 11.5,
  lThigh: 27,
  lShin: 27,
  lFoot: 27,
  rThigh: 27,
  rShin: 27,
  rFoot: 27,
};

export interface LivingMotionState {
  initialized: boolean;
  smoothedPose: Record<JointName, [number, number, number]>;
  smoothedRootPos: [number, number, number];
  smoothedRootRotY: number;
  prevLForeX: number;
  prevLForeZ: number;
  prevRForeX: number;
  prevRForeZ: number;
  lWristLagX: number;
  lWristLagZ: number;
  rWristLagX: number;
  rWristLagZ: number;
  /** Normalized left/right dynamic finger silk-wave scalar in [-1, 1] for applyHandShapesToBip01. */
  lFingerWave: number;
  rFingerWave: number;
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
    prevLForeX: 0,
    prevLForeZ: 0,
    prevRForeX: 0,
    prevRForeZ: 0,
    lWristLagX: 0,
    lWristLagZ: 0,
    rWristLagX: 0,
    rWristLagZ: 0,
    lFingerWave: 0,
    rFingerWave: 0,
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

  // Unwrap continuous 360°/720° spin loop resets (e.g. jx-pingzhuan -720° -> 0°) seamlessly
  if (state.initialized && playing) {
    const rotDiff = target.root.rotY - state.smoothedRootRotY;
    const nearestTurns = Math.round(rotDiff / 360);
    if (nearestTurns !== 0 && Math.abs(rotDiff - nearestTurns * 360) < 40) {
      state.smoothedRootRotY += nearestTurns * 360;
    }
  }

  // Detect seek / motion switch / large pose jump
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

  const shouldSnap = !state.initialized || !playing || maxDeltaDeg > 60 || safeDt <= 1e-6;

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
    state.prevLForeX = state.smoothedPose.lUpperArm[0] + state.smoothedPose.lForearm[0];
    state.prevLForeZ = state.smoothedPose.lUpperArm[2] + state.smoothedPose.lForearm[2];
    state.prevRForeX = state.smoothedPose.rUpperArm[0] + state.smoothedPose.rForearm[0];
    state.prevRForeZ = state.smoothedPose.rUpperArm[2] + state.smoothedPose.rForearm[2];
    state.lWristLagX = 0;
    state.lWristLagZ = 0;
    state.rWristLagX = 0;
    state.rWristLagZ = 0;
    state.lFingerWave = 0;
    state.rFingerWave = 0;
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

    // Proximal-to-distal Chinese dance wrist & finger silk follow-through (以臂带肘、以腕领手、手腕带动手指)
    const curLForeX = state.smoothedPose.lUpperArm[0] + state.smoothedPose.lForearm[0];
    const curLForeZ = state.smoothedPose.lUpperArm[2] + state.smoothedPose.lForearm[2];
    const curRForeX = state.smoothedPose.rUpperArm[0] + state.smoothedPose.rForearm[0];
    const curRForeZ = state.smoothedPose.rUpperArm[2] + state.smoothedPose.rForearm[2];

    const invDt = 1 / Math.max(safeDt, 0.008);
    const lVelX = (curLForeX - state.prevLForeX) * invDt;
    const lVelZ = (curLForeZ - state.prevLForeZ) * invDt;
    const rVelX = (curRForeX - state.prevRForeX) * invDt;
    const rVelZ = (curRForeZ - state.prevRForeZ) * invDt;

    state.prevLForeX = curLForeX;
    state.prevLForeZ = curLForeZ;
    state.prevRForeX = curRForeX;
    state.prevRForeZ = curRForeZ;

    // Gentle bounded inertial drag (wrist trails opposite arm acceleration smoothly, <= 4.5 deg)
    const clampLag = (v: number) => Math.max(-4.5, Math.min(4.5, v));
    const lagAlpha = 1 - Math.exp(-9.5 * safeDt);
    state.lWristLagX += (clampLag(-lVelX * 0.032) - state.lWristLagX) * lagAlpha;
    state.lWristLagZ += (clampLag(-lVelZ * 0.028) - state.lWristLagZ) * lagAlpha;
    state.rWristLagX += (clampLag(-rVelX * 0.032) - state.rWristLagX) * lagAlpha;
    state.rWristLagZ += (clampLag(-rVelZ * 0.028) - state.rWristLagZ) * lagAlpha;

    const waveAlpha = 1 - Math.exp(-7.5 * safeDt);
    const lWaveTarget = Math.max(-1, Math.min(1, (-lVelX * 0.007 - lVelZ * 0.006)));
    const rWaveTarget = Math.max(-1, Math.min(1, (-rVelX * 0.007 + rVelZ * 0.006)));
    state.lFingerWave += (lWaveTarget - state.lFingerWave) * waveAlpha;
    state.rFingerWave += (rWaveTarget - state.rFingerWave) * waveAlpha;
  }

  // Copy smoothed base into outputPose
  for (const j of ALL_JOINTS) {
    const s = state.smoothedPose[j];
    const out = state.outputPose[j]!;
    out[0] = s[0];
    out[1] = s[1];
    out[2] = s[2];
  }

  // Inject delicate wrist silk drag while actively dancing
  if (playing) {
    state.outputPose.lHand![0] += state.lWristLagX;
    state.outputPose.lHand![2] += state.lWristLagZ;
    state.outputPose.rHand![0] += state.rWristLagX;
    state.outputPose.rHand![2] += state.rWristLagZ;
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

const _vEyeCenter = new THREE.Vector3();
const _vLEyePos = new THREE.Vector3();
const _vREyePos = new THREE.Vector3();
const _vLHandPos = new THREE.Vector3();
const _vRHandPos = new THREE.Vector3();
const _vTargetWorld = new THREE.Vector3();
const _vTargetLocal = new THREE.Vector3();
const _qHeadWorld = new THREE.Quaternion();
const _qHeadBindInv = new THREE.Quaternion();
const _qHeadFacing = new THREE.Quaternion();
const _qEyeYaw = new THREE.Quaternion();
const _qEyePitch = new THREE.Quaternion();

interface ParsedGazeIntent {
  mode: 'front' | 'spotFront' | 'lHand' | 'rHand' | 'bothHands' | 'auto';
  yawBiasDeg: number;
  pitchBiasDeg: number;
  lidDroopBias: number;
  radiantLift: boolean;
}

function parseGazeIntent(activeGaze: string | undefined, mirror: boolean): ParsedGazeIntent {
  if (!activeGaze) {
    return { mode: 'auto', yawBiasDeg: 0, pitchBiasDeg: 0, lidDroopBias: 0, radiantLift: false };
  }

  const g = activeGaze;
  const isDown = /低眉|视地|眼睑|向下|下方|右下方|左下方|勾脚|脚背|胸前地面/.test(g);
  const isUp = /仰|望天|上方|放神|远望|扬眉/.test(g);
  const isSpot = /留头|甩头|盯.*1点|找1点/.test(g);

  // Swap left/right semantic references when viewer mirrors the dance
  const wantsLHandRaw = /左手|左腕|左臂|左山膀/.test(g);
  const wantsRHandRaw = /右手|右腕|右臂|右山膀|雀首/.test(g);
  const wantsBothHands = /双手|手花/.test(g);
  const wantsRightDirRaw = /2点|3点|向右|右前|右下|右上/.test(g);
  const wantsLeftDirRaw = /8点|7点|向左|左前|左下|左上/.test(g);
  const wantsFront = /1点|平视|前方|正前/.test(g);

  const wantsLHand = mirror ? wantsRHandRaw : wantsLHandRaw;
  const wantsRHand = mirror ? wantsLHandRaw : wantsRHandRaw;
  const wantsRightDir = mirror ? wantsLeftDirRaw : wantsRightDirRaw;
  const wantsLeftDir = mirror ? wantsRightDirRaw : wantsLeftDirRaw;

  let mode: ParsedGazeIntent['mode'] = 'front';
  if (isSpot) {
    mode = 'spotFront';
  } else if (wantsLHand && !wantsRHand) {
    mode = 'lHand';
  } else if (wantsRHand && !wantsLHand) {
    mode = 'rHand';
  } else if (wantsBothHands) {
    mode = 'bothHands';
  } else if (wantsFront && !wantsLeftDir && !wantsRightDir) {
    mode = 'front';
  } else if (!wantsFront && !wantsLeftDir && !wantsRightDir) {
    mode = 'auto';
  }

  // Subtle horizontal glance bias for diagonal points (in canonical frame: +yaw = look left/+X, -yaw = look right/-X)
  let yawBiasDeg = 0;
  if (mode === 'front' || mode === 'auto') {
    if (wantsLeftDir && !wantsRightDir) yawBiasDeg = 5.5;
    else if (wantsRightDir && !wantsLeftDir) yawBiasDeg = -5.5;
  }

  const pitchBiasDeg = isDown ? 5.5 : isUp ? -3.5 : 0;
  const lidDroopBias = isDown ? 0.18 : 0;

  return {
    mode,
    yawBiasDeg,
    pitchBiasDeg,
    lidDroopBias,
    radiantLift: isUp,
  };
}

/**
 * Animates realistic living facial expression, natural blinking, upper-eyelid gaze follow,
 * and choreographed Chinese classical dance "手眼相随 / 留头甩头" eye gaze.
 *
 * Eyeballs are driven strictly by calibrated `Bip01_LEye`/`Bip01_REye` bones (rigid spherical
 * rotation with zero ARKit `EyeLook` morph double-rotation/distortion), while eyelids, serene
 * Duchenne smile, and subtle poised brow warmth use ARKit facial morph targets.
 */
export function applyLivingFaceToBip01(
  rig: Bip01Rig,
  sampled: SampledPose,
  faceState: LivingFaceState,
  dt: number,
  elapsedSec: number,
  cameraWorldPos?: THREE.Vector3,
  activeGaze?: string,
  mirror = false,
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
      const u = faceState.blinkPhase / 0.36;
      blinkVal = u * u * (3 - 2 * u);
    } else {
      const u = (faceState.blinkPhase - 0.36) / 0.64;
      blinkVal = 1 - u * u * (3 - 2 * u);
    }
  }

  // 2. Choreographed Chinese dance gaze ("手眼相随 / 留头甩头 / 平视1点")
  const intent = parseGazeIntent(activeGaze, mirror);
  let targetEyeYawDeg = intent.yawBiasDeg;
  let targetEyePitchDeg = intent.pitchBiasDeg;

  if (rig.headBone && rig.lHandBone && rig.rHandBone) {
    // Compute exact midpoint between the two eyeballs (never neck-base headBone!)
    if (rig.lEyeBone && rig.rEyeBone) {
      rig.lEyeBone.getWorldPosition(_vLEyePos);
      rig.rEyeBone.getWorldPosition(_vREyePos);
      _vEyeCenter.copy(_vLEyePos).add(_vREyePos).multiplyScalar(0.5);
    } else {
      rig.headBone.getWorldPosition(_vEyeCenter);
      _vEyeCenter.y += 0.09;
    }

    rig.lHandBone.getWorldPosition(_vLHandPos);
    rig.rHandBone.getWorldPosition(_vRHandPos);

    let hasWorldTarget = false;
    let pull = 0.42;

    if (intent.mode === 'spotFront') {
      // Spotting 1点 (+Z world front) during turns/flips
      _vTargetWorld.set(0, _vEyeCenter.y - 0.02, 3.0);
      hasWorldTarget = true;
      pull = 0.55;
    } else if (intent.mode === 'lHand') {
      _vTargetWorld.copy(_vLHandPos);
      hasWorldTarget = true;
      pull = 0.45;
    } else if (intent.mode === 'rHand') {
      _vTargetWorld.copy(_vRHandPos);
      hasWorldTarget = true;
      pull = 0.45;
    } else if (intent.mode === 'bothHands') {
      _vTargetWorld.copy(_vLHandPos).add(_vRHandPos).multiplyScalar(0.5);
      hasWorldTarget = true;
      pull = 0.42;
    } else if (intent.mode === 'front') {
      // Serene poised direct gaze at audience / 1点
      if (cameraWorldPos && cameraWorldPos.z > 0.6) {
        _vTargetWorld.set(cameraWorldPos.x * 0.35, _vEyeCenter.y - 0.04, cameraWorldPos.z);
        hasWorldTarget = true;
        pull = 0.25;
      }
    } else {
      // Auto mode: ONLY follow a hand when one hand is clearly asymmetrically dominant
      const lScore = _vLHandPos.y - 1.05 + Math.max(0, _vLHandPos.z) * 0.3;
      const rScore = _vRHandPos.y - 1.05 + Math.max(0, _vRHandPos.z) * 0.3;
      const bestScore = Math.max(lScore, rScore);
      const asym = Math.abs(lScore - rScore);
      if (bestScore > 0.16 && asym > 0.14) {
        _vTargetWorld.copy(lScore > rScore ? _vLHandPos : _vRHandPos);
        hasWorldTarget = true;
        pull = 0.38;
      } else if (cameraWorldPos && cameraWorldPos.z > 0.6) {
        _vTargetWorld.set(cameraWorldPos.x * 0.35, _vEyeCenter.y - 0.04, cameraWorldPos.z);
        hasWorldTarget = true;
        pull = 0.24;
      }
    }

    if (hasWorldTarget) {
      _vTargetLocal.copy(_vTargetWorld).sub(_vEyeCenter);
      rig.headBone.getWorldQuaternion(_qHeadWorld);
      const qHeadBind = rig.bindWorldQuats.Bip01_Head;
      if (qHeadBind) {
        _qHeadBindInv.copy(qHeadBind).invert();
        _qHeadFacing.copy(_qHeadWorld).multiply(_qHeadBindInv).invert();
        _vTargetLocal.applyQuaternion(_qHeadFacing);
        if (_vTargetLocal.z > -0.15 && Math.hypot(_vTargetLocal.x, _vTargetLocal.z) > 0.12) {
          const effZ = Math.max(0.15, _vTargetLocal.z);
          const rawYaw = (Math.atan2(_vTargetLocal.x, effZ) / DEG2RAD) * pull;
          const rawPitch =
            (Math.atan2(-_vTargetLocal.y, Math.hypot(_vTargetLocal.x, effZ)) / DEG2RAD) * pull;
          targetEyeYawDeg = Math.max(-10, Math.min(10, rawYaw + intent.yawBiasDeg * 0.5));
          targetEyePitchDeg = Math.max(-6, Math.min(7, rawPitch + intent.pitchBiasDeg * 0.6));
        }
      }
    }
  }

  targetEyeYawDeg = Math.max(-10, Math.min(10, targetEyeYawDeg));
  targetEyePitchDeg = Math.max(-6, Math.min(7, targetEyePitchDeg));

  const eyeAlpha = safeDt <= 1e-6 ? 1 : 1 - Math.exp(-9 * safeDt);
  faceState.eyeYawDeg += (targetEyeYawDeg - faceState.eyeYawDeg) * eyeAlpha;
  faceState.eyePitchDeg += (targetEyePitchDeg - faceState.eyePitchDeg) * eyeAlpha;

  // 3. Serene warm classical dancer expression (端庄温婉、含笑微扬 — never sad inner-brow crease)
  const chestPitch = sampled.pose.chest?.[0] ?? 0; // negative = lifted 提; positive = sunken 沉
  const headPitch = sampled.pose.head?.[0] ?? 0;
  const liftMood = Math.max(-1, Math.min(1, -chestPitch / 18));

  const targetSmile = 0.22 + liftMood * 0.06 + (intent.radiantLift ? 0.03 : 0) + 0.015 * Math.sin(elapsedSec * 0.55);
  const targetBrow = Math.max(0, liftMood) * 0.06 + (intent.radiantLift ? 0.05 : 0);
  const moodAlpha = safeDt <= 1e-6 ? 1 : 1 - Math.exp(-5 * safeDt);
  faceState.smileWeight += (targetSmile - faceState.smileWeight) * moodAlpha;
  faceState.browLiftWeight += (targetBrow - faceState.browLiftWeight) * moodAlpha;

  // Natural upper-eyelid poise + downward gaze eyelid follow (zero staring white sclera gap!)
  const headLidDroop = Math.max(0, Math.min(0.24, (headPitch - 4) * 0.014));
  const gazeLidDroop = Math.max(0, Math.min(0.26, faceState.eyePitchDeg * 0.032));
  const sereneBaseLid = 0.06;
  const restingLid = Math.min(0.36, Math.max(sereneBaseLid, headLidDroop + gazeLidDroop + intent.lidDroopBias));
  const totalBlink = Math.min(0.96, Math.max(blinkVal, restingLid));

  // Apply eyeball bone rotations cleanly around calibrated local eye axes (single-source spherical rotation!)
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

  // Apply ARKit facial morph targets (zero EyeLook morphs to prevent double-rotation of eyeball vertices!)
  const meshes = rig.morphMeshes;
  if (meshes.length > 0) {
    setMorph(meshes, 'AK_09_EyeBlinkLeft', totalBlink);
    setMorph(meshes, 'AK_10_EyeBlinkRight', totalBlink);

    // Explicitly zero ARKit eyeball-moving morphs so bones are the sole eyeball driver
    setMorph(meshes, 'AK_11_EyeLookDownLeft', 0);
    setMorph(meshes, 'AK_12_EyeLookDownRight', 0);
    setMorph(meshes, 'AK_13_EyeLookInLeft', 0);
    setMorph(meshes, 'AK_14_EyeLookInRight', 0);
    setMorph(meshes, 'AK_15_EyeLookOutLeft', 0);
    setMorph(meshes, 'AK_16_EyeLookOutRight', 0);
    setMorph(meshes, 'AK_17_EyeLookUpLeft', 0);
    setMorph(meshes, 'AK_18_EyeLookUpRight', 0);

    // Gentle classical dancer warm serene Duchenne smile + soft cheek & lower-lid eye smile warmth
    setMorph(meshes, 'AK_44_MouthSmileLeft', faceState.smileWeight);
    setMorph(meshes, 'AK_45_MouthSmileRight', faceState.smileWeight);
    setMorph(meshes, 'AK_07_CheekSquintLeft', faceState.smileWeight * 0.42);
    setMorph(meshes, 'AK_08_CheekSquintRight', faceState.smileWeight * 0.42);
    setMorph(meshes, 'AK_19_EyeSquintLeft', faceState.smileWeight * 0.18);
    setMorph(meshes, 'AK_20_EyeSquintRight', faceState.smileWeight * 0.18);
    setMorph(meshes, 'AK_28_MouthDimpleLeft', faceState.smileWeight * 0.16);
    setMorph(meshes, 'AK_29_MouthDimpleRight', faceState.smileWeight * 0.16);

    // Balanced radiant outer+inner brow poise ONLY on lifted 提/仰 moments (never sad inner-only AU1!)
    setMorph(meshes, 'AK_04_BrowOuterUpLeft', faceState.browLiftWeight);
    setMorph(meshes, 'AK_05_BrowOuterUpRight', faceState.browLiftWeight);
    setMorph(meshes, 'AK_03_BrowInnerUp', faceState.browLiftWeight * 0.25);
  }
}
