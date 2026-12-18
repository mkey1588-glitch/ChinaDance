import { describe, expect, it } from 'vitest';
import type { Motion, Pose, SampledPose } from '@/core/types';
import { mirrorPose, poseToLandmarks, samplePose } from '@/features/motion3d';
import { generateDemoFrame } from './demoSimulator';
import { FALLBACK_MOTIONS } from './fallbackMotion';
import {
  aggregateSessionScores,
  classifyHitTier,
  computeHoldStability,
  createComboState,
  fromLandmarkMap,
  getRhythmTargetKeys,
  mirrorLandmarks,
  scoreFrameAgainstMotion,
  scorePose,
  scoreToGrade,
  scoreToStars,
  updateCombo,
} from './scoring';
import type { LandmarkMap, Vec3 } from './types';
import { mirror2DLandmarks, projectLandmarksTo2D } from './vision/landmarkAdapter';
import { classifyCameraError } from './vision/poseTracker';

/** Realistic standing classical dance "顺风旗" asymmetric pose (right arm high, left arm out to side). */
const ASYMMETRIC_REFERENCE: LandmarkMap = {
  nose: [0, 1.58, 0.08],
  l_shoulder: [0.18, 1.4, 0],
  r_shoulder: [-0.18, 1.4, 0],
  // Left arm extended horizontally to +X (山膀)
  l_elbow: [0.44, 1.38, 0.05],
  l_wrist: [0.68, 1.4, 0.1],
  // Right arm raised gracefully overhead (托掌)
  r_elbow: [-0.24, 1.66, 0.04],
  r_wrist: [-0.1, 1.88, 0.08],
  l_hip: [0.1, 0.94, 0],
  r_hip: [-0.1, 0.94, 0],
  l_knee: [0.14, 0.52, 0.04],
  r_knee: [-0.14, 0.52, 0.04],
  l_ankle: [0.12, 0.09, 0],
  r_ankle: [-0.12, 0.09, 0],
  l_foot_index: [0.18, 0.02, 0.16],
  r_foot_index: [-0.18, 0.02, 0.16],
};

function cloneLandmarks(src: LandmarkMap): LandmarkMap {
  return {
    nose: [...src.nose],
    l_shoulder: [...src.l_shoulder],
    r_shoulder: [...src.r_shoulder],
    l_elbow: [...src.l_elbow],
    r_elbow: [...src.r_elbow],
    l_wrist: [...src.l_wrist],
    r_wrist: [...src.r_wrist],
    l_hip: [...src.l_hip],
    r_hip: [...src.r_hip],
    l_knee: [...src.l_knee],
    r_knee: [...src.r_knee],
    l_ankle: [...src.l_ankle],
    r_ankle: [...src.r_ankle],
    l_foot_index: [...src.l_foot_index],
    r_foot_index: [...src.r_foot_index],
  };
}

describe('Coach Pure Scoring Engine', () => {
  it('scores an exact reference pose >= 90 (100 with S grade & 3 stars)', () => {
    const res = scorePose(ASYMMETRIC_REFERENCE, ASYMMETRIC_REFERENCE, {
      scoringJoints: ['lUpperArm', 'rUpperArm', 'spine'],
    });

    expect(res.score).toBeGreaterThanOrEqual(90);
    expect(res.score).toBe(100);
    expect(res.grade).toBe('S');
    expect(res.stars).toBe(3);
    expect(res.lowVisibility).toBe(false);
    expect(res.cues.some((c) => c.severity === 'positive')).toBe(true);
  });

  it('scores a visibly perturbed pose noticeably lower and generates relevant Chinese cues', () => {
    const perturbed = cloneLandmarks(ASYMMETRIC_REFERENCE);
    // Drop both arms down by the sides + lean torso noticeably + shrug shoulders
    perturbed.l_elbow = [0.22, 1.12, 0];
    perturbed.l_wrist = [0.22, 0.85, 0];
    perturbed.r_elbow = [-0.22, 1.12, 0];
    perturbed.r_wrist = [-0.22, 0.85, 0];
    // Lean upper body rightward & shrug
    perturbed.l_shoulder = [0.32, 1.44, 0.05];
    perturbed.r_shoulder = [-0.04, 1.42, 0.05];
    perturbed.nose = [0.15, 1.54, 0.12];

    const res = scorePose(perturbed, ASYMMETRIC_REFERENCE, {
      scoringJoints: ['lUpperArm', 'rUpperArm', 'lForearm', 'rForearm', 'spine'],
    });

    expect(res.score).toBeLessThan(65);
    expect(res.grade).toBe('C');
    expect(res.cues.length).toBeGreaterThan(0);
    // Should include arm raising or waist/shoulder cues
    const cueCodes = res.cues.map((c) => c.code);
    expect(
      cueCodes.includes('raise-arm') ||
        cueCodes.includes('upright-waist') ||
        cueCodes.includes('sink-shoulders'),
    ).toBe(true);
  });

  it('scores mirrored landmarks accurately (>= 90) when mirror mode is on, and lower when off', () => {
    const mirroredUserPose = mirrorLandmarks(ASYMMETRIC_REFERENCE);

    // Double-mirror returns original
    expect(mirrorLandmarks(mirroredUserPose)).toEqual(ASYMMETRIC_REFERENCE);

    // With mirror mode ON: mirrored pose matches reference cleanly
    const withMirror = scorePose(mirroredUserPose, ASYMMETRIC_REFERENCE, {
      mirror: true,
      scoringJoints: ['lUpperArm', 'rUpperArm', 'lForearm', 'rForearm'],
    });
    expect(withMirror.score).toBeGreaterThanOrEqual(95);
    expect(withMirror.grade).toBe('S');

    // With mirror mode OFF on an asymmetric pose: noticeably lower than mirrored match
    const withoutMirror = scorePose(mirroredUserPose, ASYMMETRIC_REFERENCE, {
      mirror: false,
      scoringJoints: ['lUpperArm', 'rUpperArm', 'lForearm', 'rForearm'],
    });
    expect(withoutMirror.score).toBeLessThan(withMirror.score - 15);
  });

  it('is scale and translation invariant (works for different body heights and camera distances)', () => {
    const scaled = cloneLandmarks(ASYMMETRIC_REFERENCE);
    for (const key of Object.keys(scaled) as (keyof LandmarkMap)[]) {
      const [x, y, z] = scaled[key];
      scaled[key] = [x * 1.25 + 0.4, y * 1.25 - 0.3, z * 1.25 + 1.2];
    }

    const res = scorePose(scaled, ASYMMETRIC_REFERENCE);
    expect(res.score).toBeGreaterThanOrEqual(98);
  });

  it('handles timing tolerance (±0.5 beat window) in scoreFrameAgainstMotion', () => {
    const motion: Motion = {
      id: 'test-wave',
      name: '测试提沉',
      category: 'shenyun',
      meter: '4/4',
      bpm: 80,
      beats: 4,
      loop: true,
      keys: [
        { t: 0, pose: { rUpperArm: [0, 0, 0] } },
        { t: 2, pose: { rUpperArm: [0, 0, 120] } },
      ],
      cues: [{ t: 0, text: '吸气提' }],
      scoringJoints: ['rUpperArm', 'rForearm'],
      mirrorable: true,
      description: 'timing window test motion',
    };

    const mockSample = (_m: Motion, t: number): SampledPose => ({
      pose: { rUpperArm: [0, 0, t * 40] },
      root: { pos: [0, 0, 0], rotY: 0 },
      hands: { l: 'natural', r: 'natural' },
    });

    const mockFK = (pose: Pose): LandmarkMap => {
      const lm = cloneLandmarks(ASYMMETRIC_REFERENCE);
      const deg = pose.rUpperArm?.[2] ?? 0;
      const rad = (deg * Math.PI) / 180;
      const len = 0.28;
      lm.r_elbow = [
        lm.r_shoulder[0] - Math.sin(rad) * len,
        lm.r_shoulder[1] - Math.cos(rad) * len,
        0,
      ];
      lm.r_wrist = [
        lm.r_elbow[0] - Math.sin(rad) * len,
        lm.r_elbow[1] - Math.cos(rad) * len,
        0,
      ];
      return lm;
    };

    // Dancer performs the exact pose from beat 2.35 when clock is at beat 2.0 (+0.35 beat early)
    const dancerPose = mockFK(mockSample(motion, 2.35).pose);

    const tolerantScore = scoreFrameAgainstMotion(dancerPose, motion, 2.0, {
      windowBeats: 0.5,
      samples: 5,
      kinematics: { samplePose: mockSample, poseToLandmarks: mockFK },
    });
    const strictScore = scoreFrameAgainstMotion(dancerPose, motion, 2.0, {
      windowBeats: 0,
      samples: 1,
      kinematics: { samplePose: mockSample, poseToLandmarks: mockFK },
    });

    expect(tolerantScore.score).toBeGreaterThanOrEqual(92);
    expect(tolerantScore.score).toBeGreaterThanOrEqual(strictScore.score);
  });

  it('flags low visibility gracefully when fewer than 5 landmarks are detected', () => {
    const sparse = fromLandmarkMap(ASYMMETRIC_REFERENCE, 0.1);
    sparse.nose = { pos: ASYMMETRIC_REFERENCE.nose, visibility: 0.9 };
    const res = scorePose(sparse, ASYMMETRIC_REFERENCE);

    expect(res.lowVisibility).toBe(true);
    expect(res.score).toBe(0);
    expect(res.cues[0]?.code).toBe('low-visibility');
  });

  it('tracks grade, stars, combo, stability, and session aggregation accurately', () => {
    expect(scoreToGrade(92)).toBe('S');
    expect(scoreToGrade(82)).toBe('A');
    expect(scoreToGrade(68)).toBe('B');
    expect(scoreToGrade(50)).toBe('C');

    expect(scoreToStars(90)).toBe(3);
    expect(scoreToStars(75)).toBe(2);
    expect(scoreToStars(58)).toBe(1);
    expect(scoreToStars(40)).toBe(0);

    expect(classifyHitTier(92, 0.1)).toBe('perfect');
    expect(classifyHitTier(80, 0.2)).toBe('great');
    expect(classifyHitTier(66, 0.3)).toBe('good');
    expect(classifyHitTier(50, 0)).toBe('miss');

    let combo = createComboState();
    combo = updateCombo(combo, 93, 0.05);
    combo = updateCombo(combo, 82, 0.1);
    combo = updateCombo(combo, 70, 0.2);
    expect(combo.combo).toBe(3);
    expect(combo.maxCombo).toBe(3);
    combo = updateCombo(combo, 45, 0.4);
    expect(combo.combo).toBe(0);
    expect(combo.maxCombo).toBe(3);
    expect(combo.counts).toEqual({ perfect: 1, great: 1, good: 1, miss: 1 });

    // Hold stability: identical snapshots => 100, large random jumps => much lower
    expect(computeHoldStability([ASYMMETRIC_REFERENCE, ASYMMETRIC_REFERENCE])).toBe(100);
    const shaky = cloneLandmarks(ASYMMETRIC_REFERENCE);
    const shift: Vec3 = [0.1, 0.1, 0];
    shaky.l_wrist = [
      shaky.l_wrist[0] + shift[0],
      shaky.l_wrist[1] + shift[1],
      shaky.l_wrist[2],
    ];
    shaky.r_wrist = [
      shaky.r_wrist[0] - shift[0],
      shaky.r_wrist[1] - shift[1],
      shaky.r_wrist[2],
    ];
    expect(computeHoldStability([ASYMMETRIC_REFERENCE, shaky])).toBeLessThan(85);

    const frameA = scorePose(ASYMMETRIC_REFERENCE, ASYMMETRIC_REFERENCE);
    const agg = aggregateSessionScores([frameA, frameA]);
    expect(agg.score).toBe(100);
    expect(agg.grade).toBe('S');
    expect(agg.stars).toBe(3);
  });

  it('integrates cleanly with @avatar3d real FK kinematics (poseToLandmarks + mirrorPose) and Demo Simulator', () => {
    const motion = FALLBACK_MOTIONS[0];
    // Test asymmetric pose through real avatar3d kinematics
    const asymPose: Pose = {
      lShoulder: [0, 0, -6],
      rShoulder: [0, 0, 6],
      lUpperArm: [-20, 15, 85],
      lForearm: [-45, 0, 0],
      rUpperArm: [-150, -10, -25],
      rForearm: [-35, 0, 0],
      spine: [0, -12, 0],
    };

    const refFK = poseToLandmarks(asymPose);
    const mirroredFK = poseToLandmarks(mirrorPose(asymPose));

    // Exact match via real FK >= 95
    expect(scorePose(refFK, refFK).score).toBeGreaterThanOrEqual(95);

    // Mirror pose from avatar3d's mirrorPose matches mirrorLandmarks with mirror: true
    const mirroredMatch = scorePose(mirroredFK, refFK, {
      mirror: true,
      scoringJoints: ['lUpperArm', 'rUpperArm', 'lForearm', 'rForearm'],
    });
    const unmirroredMismatch = scorePose(mirroredFK, refFK, {
      mirror: false,
      scoringJoints: ['lUpperArm', 'rUpperArm', 'lForearm', 'rForearm'],
    });
    expect(mirroredMatch.score).toBeGreaterThanOrEqual(95);
    expect(unmirroredMismatch.score).toBeLessThan(mirroredMatch.score - 20);

    // Demo simulator low noise vs high noise with real samplePose + poseToLandmarks
    const sampled = samplePose(motion, 2);
    const refAtBeat2 = poseToLandmarks(sampled.pose, sampled.root);

    const lowNoiseFrame = generateDemoFrame(motion, 2, {
      noiseLevel: 4,
      mirror: true,
      elapsedSec: 1.5,
    });
    const highNoiseFrame = generateDemoFrame(motion, 2, {
      noiseLevel: 75,
      mirror: true,
      elapsedSec: 1.5,
    });

    const lowScore = scorePose(lowNoiseFrame.landmarks3D, refAtBeat2, {
      mirror: true,
      scoringJoints: motion.scoringJoints,
    });
    const highScore = scorePose(highNoiseFrame.landmarks3D, refAtBeat2, {
      mirror: true,
      scoringJoints: motion.scoringJoints,
    });

    expect(lowScore.score).toBeGreaterThanOrEqual(90);
    expect(highScore.score).toBeLessThan(lowScore.score - 20);
  });

  it('classifies standard browser DOMException errors properly instead of leaking raw English messages (AI-01)', () => {
    const domDenied = new DOMException('Permission denied', 'NotAllowedError');
    const classified = classifyCameraError(domDenied);
    expect(classified.code).toBe('permission-denied');
    expect(classified.message).toContain('未获得摄像头权限');

    const domNotFound = new DOMException('Requested device not found', 'NotFoundError');
    expect(classifyCameraError(domNotFound).code).toBe('no-camera');

    const alreadyClassified = classifyCameraError({
      code: 'unsupported',
      message: 'custom msg',
    });
    expect(alreadyClassified).toEqual({ code: 'unsupported', message: 'custom msg' });
  });

  it('aligns mirrored 2D camera landmarks and mirrored reference projection to the same screen side (AI-02)', () => {
    // Reference has left arm extended far out on viewer-right (+X = +0.68).
    // In mirror mode, the dancer mimics viewer-right by extending their anatomical RIGHT arm:
    // - mirroredRef.r_wrist is at x = -0.68; projected with mirrorVisual=true -> screen-right (~0.79).
    // - In an unflipped camera frame, dancer's extended right arm is on camera-left (~0.21);
    //   mirror2DLandmarks flips it ONCE into CSS-mirrored screen space -> screen-right (~0.79)!
    const mirroredRef = mirrorLandmarks(ASYMMETRIC_REFERENCE);
    const ref2D = projectLandmarksTo2D(mirroredRef, { mirrorVisual: true });
    const rawCamera2D = {
      r_wrist: { x: 0.21, y: 0.31, visibility: 1 },
      l_wrist: { x: 0.54, y: 0.1, visibility: 1 },
    };
    const alignedCamera2D = mirror2DLandmarks(rawCamera2D);

    expect(ref2D.r_wrist!.x).toBeGreaterThan(0.7);
    expect(alignedCamera2D.r_wrist!.x).toBeCloseTo(0.79, 2);
    expect(Math.abs(alignedCamera2D.r_wrist!.x - ref2D.r_wrist!.x)).toBeLessThan(0.05);

    expect(ref2D.l_wrist!.x).toBeLessThan(0.5);
    expect(alignedCamera2D.l_wrist!.x).toBeLessThan(0.5);
    expect(Math.abs(alignedCamera2D.l_wrist!.x - ref2D.l_wrist!.x)).toBeLessThan(0.05);
  });

  it('deduplicates boundary keyframe t === beats on looping motions for Rhythm mode (AI-03)', () => {
    const loopMotion: Motion = {
      id: 'test-yunshou',
      name: '测试云手',
      category: 'shenyun',
      meter: '4/4',
      bpm: 72,
      beats: 8,
      loop: true,
      keys: [
        { t: 0, pose: {} },
        { t: 2, pose: {} },
        { t: 4, pose: {} },
        { t: 6, pose: {} },
        { t: 8, pose: {} },
      ],
      cues: [{ t: 0, text: '云手' }],
      mirrorable: true,
      description: 'loop boundary dedupe test',
    };

    const targets = getRhythmTargetKeys(loopMotion);
    expect(targets.map((k) => k.t)).toEqual([0, 2, 4, 6]);

    // Non-looping motions keep their closing keyframe at t === beats
    const nonLoopTargets = getRhythmTargetKeys({ ...loopMotion, loop: false });
    expect(nonLoopTargets.map((k) => k.t)).toEqual([0, 2, 4, 6, 8]);
  });
});
