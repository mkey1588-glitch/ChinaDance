import type { Motion } from '@/core/types';
import { poseToLandmarks, samplePose } from '@/features/motion3d';
import { ALL_LANDMARKS, fromLandmarkMap, mirrorLandmarks } from './scoring';
import type { DetectedLandmarks, LandmarkMap, Normalized2DLandmarks, Vec3 } from './types';
import { projectLandmarksTo2D } from './vision/landmarkAdapter';

export interface DemoSimulationOptions {
  /** Perturbation intensity from 0 (exact reference) to 100 (large realistic dance flaws). */
  noiseLevel: number;
  /** Whether mirror follow-along mode is enabled. */
  mirror: boolean;
  /** Continuous elapsed time in seconds for smooth realistic breathing/sway variation. */
  elapsedSec: number;
  /** Optional simulated timing drift in beats. */
  timingOffsetBeats?: number;
}

export interface DemoFrame {
  landmarks3D: DetectedLandmarks;
  rawMap: LandmarkMap;
  referenceMap: LandmarkMap;
  landmarks2D: Normalized2DLandmarks;
  reference2D: Normalized2DLandmarks;
}

function addOffset(v: Vec3, dx: number, dy: number, dz: number): Vec3 {
  return [v[0] + dx, v[1] + dy, v[2] + dz];
}

/** Rotates point `p` around `pivot` in the XY plane by `deg` degrees and in the YZ plane by `pitchDeg`. */
function rotateAround(p: Vec3, pivot: Vec3, rollDeg: number, pitchDeg = 0): Vec3 {
  const dx = p[0] - pivot[0];
  const dy = p[1] - pivot[1];
  const dz = p[2] - pivot[2];

  const r1 = (rollDeg * Math.PI) / 180;
  const c1 = Math.cos(r1);
  const s1 = Math.sin(r1);
  const x1 = dx * c1 - dy * s1;
  const y1 = dx * s1 + dy * c1;

  const r2 = (pitchDeg * Math.PI) / 180;
  const c2 = Math.cos(r2);
  const s2 = Math.sin(r2);
  const y2 = y1 * c2 - dz * s2;
  const z2 = y1 * s2 + dz * c2;

  return [pivot[0] + x1, pivot[1] + y2, pivot[2] + z2];
}

/**
 * Generates deterministic, realistic simulated dancer landmarks derived from the motion's
 * reference pose + tunable perturbation (`noiseLevel` 0..100).
 *
 * - noiseLevel 0..8  (标准示范): scores ~92–100 (S 级, 3★)
 * - noiseLevel 30..35 (常见微偏): scores ~74–85  (A/B 级, 2★, subtle cues)
 * - noiseLevel 68..80 (明显偏差): scores ~42–62  (C 级, 0–1★, clear cues & red heatmap)
 */
export function generateDemoFrame(
  motion: Motion,
  beat: number,
  options: DemoSimulationOptions,
): DemoFrame {
  const { noiseLevel, mirror, elapsedSec, timingOffsetBeats = 0 } = options;
  const normalizedNoise = Math.max(0, Math.min(100, noiseLevel)) / 100;

  const evalBeat = motion.loop
    ? (((beat + timingOffsetBeats) % motion.beats) + motion.beats) % motion.beats
    : Math.max(0, Math.min(motion.beats, beat + timingOffsetBeats));

  const sampled = samplePose(motion, evalBeat);
  const rawReference = poseToLandmarks(sampled.pose, sampled.root);
  // In mirror mode, a dancer mimicking the screen performs mirrorLandmarks(reference)
  const expectedDancerPose = mirror ? mirrorLandmarks(rawReference) : rawReference;

  const simulated = {} as LandmarkMap;
  for (const key of ALL_LANDMARKS) {
    simulated[key] = [...expectedDancerPose[key]] as Vec3;
  }

  if (normalizedNoise > 0.001) {
    const waveA = 0.8 + 0.2 * Math.sin(elapsedSec * 1.8);
    const waveB = 0.82 + 0.18 * Math.cos(elapsedSec * 1.35 + 0.7);
    const n = normalizedNoise;

    const hipCenter: Vec3 = [
      (simulated.l_hip[0] + simulated.r_hip[0]) * 0.5,
      (simulated.l_hip[1] + simulated.r_hip[1]) * 0.5,
      (simulated.l_hip[2] + simulated.r_hip[2]) * 0.5,
    ];

    // 1. Torso slouch / lateral lean around pelvis (triggers 立腰 + 头部放正)
    const torsoRoll = n * 28 * waveA;
    const torsoPitch = n * 22 * waveB;
    for (const k of [
      'nose',
      'l_shoulder',
      'r_shoulder',
      'l_elbow',
      'r_elbow',
      'l_wrist',
      'r_wrist',
    ] as const) {
      simulated[k] = rotateAround(simulated[k], hipCenter, torsoRoll, torsoPitch);
    }

    // 2. Shoulder shrug & asymmetry (triggers 沉肩 / 双肩放平)
    simulated.l_shoulder = addOffset(simulated.l_shoulder, 0, n * 0.12 * waveB, 0);
    simulated.r_shoulder = addOffset(simulated.r_shoulder, 0, n * 0.04 * waveA, 0);
    simulated.nose = addOffset(simulated.nose, n * 0.09 * waveA, -n * 0.04, n * 0.08);

    // 3. Arm droop & elbow collapse rotated around shoulders (triggers 抬臂 / 手臂留圆)
    const rArmDropDeg = n * 62 * waveA;
    const lArmDropDeg = -n * 54 * waveB;
    simulated.r_elbow = rotateAround(simulated.r_elbow, simulated.r_shoulder, rArmDropDeg, n * 18);
    simulated.r_wrist = rotateAround(simulated.r_wrist, simulated.r_shoulder, rArmDropDeg, n * 18);
    simulated.r_wrist = rotateAround(simulated.r_wrist, simulated.r_elbow, n * 48 * waveB, -n * 24);

    simulated.l_elbow = rotateAround(simulated.l_elbow, simulated.l_shoulder, lArmDropDeg, n * 16);
    simulated.l_wrist = rotateAround(simulated.l_wrist, simulated.l_shoulder, lArmDropDeg, n * 16);
    simulated.l_wrist = rotateAround(simulated.l_wrist, simulated.l_elbow, -n * 44 * waveA, -n * 20);

    // 4. Hip tilt & knee valgus / leg misalignment (triggers 膝盖对脚尖 / 重心居中)
    simulated.l_hip = addOffset(simulated.l_hip, 0, n * 0.05 * waveA, 0);
    simulated.r_hip = addOffset(simulated.r_hip, 0, -n * 0.05 * waveA, 0);

    simulated.l_knee = rotateAround(simulated.l_knee, simulated.l_hip, -n * 26 * waveB, n * 24);
    simulated.l_ankle = rotateAround(simulated.l_ankle, simulated.l_knee, n * 32 * waveA, -n * 18);
    simulated.l_foot_index = addOffset(simulated.l_foot_index, -n * 0.14, 0, -n * 0.08);

    simulated.r_knee = rotateAround(simulated.r_knee, simulated.r_hip, n * 26 * waveA, n * 24);
    simulated.r_ankle = rotateAround(simulated.r_ankle, simulated.r_knee, -n * 32 * waveB, -n * 18);
    simulated.r_foot_index = addOffset(simulated.r_foot_index, n * 0.14, 0, -n * 0.08);
  }

  // Project both detected & expected target to 2D for canvas drawing.
  const landmarks2D = projectLandmarksTo2D(simulated, { mirrorVisual: mirror });
  const reference2D = projectLandmarksTo2D(expectedDancerPose, { mirrorVisual: mirror });

  return {
    landmarks3D: fromLandmarkMap(simulated, 0.98),
    rawMap: simulated,
    referenceMap: rawReference,
    landmarks2D,
    reference2D,
  };
}

export const DEMO_PRESETS: ReadonlyArray<{
  id: string;
  label: string;
  noise: number;
  hint: string;
}> = [
  { id: 'master', label: '标准示范', noise: 4, hint: 'S 级高分 · 94–100 分' },
  { id: 'learner', label: '常见微偏', noise: 32, hint: 'A/B 级 · 触发细节微调' },
  { id: 'beginner', label: '明显偏差', noise: 72, hint: 'C 级 · 测试纠偏与红区热力图' },
];
