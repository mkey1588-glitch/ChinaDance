import { describe, expect, it } from 'vitest';
import type { HandShape, JointName, Meter, Motion } from '@/core/types';
import {
  ALL_JOINTS,
  getGroundOffsetY,
  poseToLandmarks,
  samplePose,
} from '@/features/motion3d';
import { allMotions, getMotion, motions } from './index';

const REQUIRED_SPEC_IDS = [
  // Positions (14)
  'pos-zhengbu',
  'pos-xiaobazi',
  'pos-dabazi',
  'pos-dingzi',
  'pos-tabu',
  'pos-gongjian',
  'pos-xubu',
  'pos-dayebu',
  'arm-shanbang',
  'arm-anzhang',
  'arm-tijin',
  'arm-tuozhang',
  'arm-shunfengqi',
  'arm-tuoanzhang',
  // Shenyun (10)
  'sy-tichen',
  'sy-chongkao',
  'sy-hantian',
  'sy-yi',
  'sy-yunshou',
  'sy-huangshou',
  'sy-panwan',
  'sy-xiaowuhua',
  'sy-fenghuolun',
  'sy-yaobi',
  // Jixun (10)
  'jx-goubeng',
  'jx-yatui',
  'jx-dun',
  'jx-cadi',
  'jx-xiaotitui',
  'jx-datitui',
  'jx-kongzhi',
  'jx-pingzhuan',
  'jx-tanhai',
  'jx-dianbu-fanshen',
  // Folk (14)
  'fk-db-qiantibu',
  'fk-db-raohua',
  'fk-jz-niu',
  'fk-hd-wai',
  'fk-zang-xianzi',
  'fk-zang-guozhuang',
  'fk-meng-yingjian',
  'fk-meng-roubi',
  'fk-wei-yijing',
  'fk-wei-dianbu',
  'fk-chx-huxi',
  'fk-chx-gugeli',
  'fk-dai-sandaowan',
  'fk-dai-kongque',
  // Warmup (4)
  'wu-neck',
  'wu-shoulder',
  'wu-hip',
  'wu-ankle',
] as const;

const EXTENSION_IDS = [
  'ht-ziwuxiang',
  'ht-shunbian',
  'ht-xieta',
  'dh-sandaowan',
  'dh-fantanpipa',
  'dh-jiyuetian',
  'sy-pangti',
  'jx-sheyan',
  'jx-yuanchang',
  'fk-gz-ning',
  'fk-hy-paoniu',
  'fk-hgd-fengliu',
] as const;

const VALID_JOINTS = new Set<string>(ALL_JOINTS);

const VALID_HAND_SHAPES = new Set<HandShape>([
  'lanhuazhang',
  'lanhuazhi',
  'hukouzhang',
  'quan',
  'jianzhi',
  'kongque',
  'natural',
]);

const VALID_CATEGORIES = new Set<Motion['category']>([
  'position',
  'jixun',
  'shenyun',
  'hantang',
  'dunhuang',
  'folk',
  'warmup',
]);

const VALID_METERS = new Set<Meter>(['2/4', '3/4', '4/4', '6/8', '12/8']);

/**
 * Sane anatomical Euler angle bounds (degrees) per joint [min, max] for X, Y, Z.
 * Upper arm X permits [-365, 90] to support continuous 360° circumduction (摇臂).
 */
const JOINT_BOUNDS: Record<
  JointName,
  [[number, number], [number, number], [number, number]]
> = {
  pelvis: [[-30, 55], [-45, 45], [-35, 35]],
  spine: [[-35, 45], [-40, 40], [-35, 35]],
  chest: [[-35, 45], [-45, 45], [-35, 35]],
  neck: [[-30, 35], [-45, 45], [-35, 35]],
  head: [[-35, 35], [-55, 55], [-35, 35]],
  lShoulder: [[-25, 25], [-35, 35], [-25, 30]],
  rShoulder: [[-25, 25], [-35, 35], [-30, 25]],
  lUpperArm: [[-365, 90], [-75, 75], [-45, 175]],
  rUpperArm: [[-365, 90], [-75, 75], [-175, 45]],
  lForearm: [[-145, 0], [-90, 90], [-60, 60]],
  rForearm: [[-145, 0], [-90, 90], [-60, 60]],
  lHand: [[-75, 75], [-75, 75], [-60, 60]],
  rHand: [[-75, 75], [-75, 75], [-60, 60]],
  lThigh: [[-140, 75], [-60, 75], [-45, 105]],
  rThigh: [[-140, 75], [-75, 60], [-105, 45]],
  lShin: [[0, 140], [-25, 25], [-15, 15]],
  rShin: [[0, 140], [-25, 25], [-15, 15]],
  lFoot: [[-48, 65], [-35, 35], [-35, 35]],
  rFoot: [[-48, 65], [-35, 35], [-35, 35]],
};

describe('motions registry completeness', () => {
  it('contains all 52 required SPEC motion IDs and 12 extension IDs with no duplicates', () => {
    const ids = allMotions.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(motions).length).toBe(ids.length);

    for (const id of REQUIRED_SPEC_IDS) {
      expect(motions[id], `missing required SPEC motion: ${id}`).toBeDefined();
      expect(getMotion(id)).toBe(motions[id]);
    }
    for (const id of EXTENSION_IDS) {
      expect(motions[id], `missing extension motion: ${id}`).toBeDefined();
      expect(getMotion(id)).toBe(motions[id]);
    }
  });

  it('uses authentic 12/8 compound meter for fk-chx-gugeli', () => {
    const gugeli = getMotion('fk-chx-gugeli');
    expect(gugeli).toBeDefined();
    expect(gugeli?.meter).toBe('12/8');
    expect(gugeli?.description).toContain('12/8');
  });

  it('matches BDA hand-shape and terminology conventions (pos-tabu 提襟拳, jx-sheyan 射雁)', () => {
    const tabu = getMotion('pos-tabu');
    expect(tabu).toBeDefined();
    for (const key of tabu?.keys ?? []) {
      expect(key.hands?.l).toBe('quan');
      expect(key.hands?.r).toBe('lanhuazhang');
    }
    const sheyan = getMotion('jx-sheyan');
    expect(sheyan?.name).toBe('射雁');
  });
});

describe.each(allMotions.map((m) => [m.id, m] as const))(
  'motion validation: %s',
  (_id, motion) => {
    it('has valid metadata, bpm, meter, beats, description, and scoringJoints', () => {
      expect(motion.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(motion.name.trim().length).toBeGreaterThan(0);
      expect(motion.description.trim().length).toBeGreaterThan(10);
      expect(VALID_CATEGORIES.has(motion.category)).toBe(true);
      expect(VALID_METERS.has(motion.meter)).toBe(true);
      expect(motion.bpm).toBeGreaterThanOrEqual(40);
      expect(motion.bpm).toBeLessThanOrEqual(180);
      expect(motion.beats).toBeGreaterThan(0);
      expect(Number.isFinite(motion.beats)).toBe(true);

      expect(motion.scoringJoints && motion.scoringJoints.length).toBeGreaterThan(0);
      for (const j of motion.scoringJoints ?? []) {
        expect(VALID_JOINTS.has(j), `invalid scoringJoint ${j}`).toBe(true);
      }
    });

    it('has strictly monotonic keyframes within [0, beats] and valid JointName/HandShape keys', () => {
      expect(motion.keys.length).toBeGreaterThanOrEqual(2);
      let prevT = -Infinity;

      for (const key of motion.keys) {
        expect(Number.isFinite(key.t)).toBe(true);
        expect(key.t).toBeGreaterThanOrEqual(0);
        expect(key.t).toBeLessThanOrEqual(motion.beats);
        expect(key.t).toBeGreaterThan(prevT);
        prevT = key.t;

        if (key.ease !== undefined) {
          expect(['linear', 'inOut', 'hold']).toContain(key.ease);
        }

        if (key.hands?.l !== undefined) {
          expect(VALID_HAND_SHAPES.has(key.hands.l)).toBe(true);
        }
        if (key.hands?.r !== undefined) {
          expect(VALID_HAND_SHAPES.has(key.hands.r)).toBe(true);
        }

        if (key.root?.pos) {
          for (const v of key.root.pos) {
            expect(Number.isFinite(v)).toBe(true);
          }
          expect(key.root.pos[1]).toBeGreaterThanOrEqual(-0.95);
          expect(key.root.pos[1]).toBeLessThanOrEqual(0.3);
        }
        if (key.root?.rotY !== undefined) {
          expect(Number.isFinite(key.root.rotY)).toBe(true);
        }

        for (const [joint, angles] of Object.entries(key.pose)) {
          expect(VALID_JOINTS.has(joint), `invalid joint ${joint}`).toBe(true);
          expect(angles).toHaveLength(3);
          const bounds = JOINT_BOUNDS[joint as JointName];
          for (let axis = 0; axis < 3; axis++) {
            const deg = angles![axis];
            expect(Number.isFinite(deg)).toBe(true);
            expect(
              deg,
              `${motion.id}@t=${key.t} ${joint}[${axis}]=${deg} out of [${bounds[axis][0]}, ${bounds[axis][1]}]`,
            ).toBeGreaterThanOrEqual(bounds[axis][0]);
            expect(
              deg,
              `${motion.id}@t=${key.t} ${joint}[${axis}]=${deg} out of [${bounds[axis][0]}, ${bounds[axis][1]}]`,
            ).toBeLessThanOrEqual(bounds[axis][1]);
          }
        }
      }
    });

    it('has non-empty cues within [0, beats] in non-decreasing order', () => {
      expect(motion.cues.length).toBeGreaterThanOrEqual(2);
      let prevT = -Infinity;
      for (const cue of motion.cues) {
        expect(cue.text.trim().length).toBeGreaterThan(0);
        expect(cue.t).toBeGreaterThanOrEqual(0);
        expect(cue.t).toBeLessThanOrEqual(motion.beats);
        expect(cue.t).toBeGreaterThanOrEqual(prevT);
        prevT = cue.t;
      }
    });

    it('samples cleanly via kinematics engine with plausible floor contact', () => {
      for (const frac of [0, 0.25, 0.5, 0.75, 0.99]) {
        const sampled = samplePose(motion, motion.beats * frac);
        const landmarks = poseToLandmarks(sampled.pose, sampled.root);
        for (const [lm, pos] of Object.entries(landmarks)) {
          for (const c of pos) {
            expect(Number.isFinite(c), `${motion.id} ${lm} non-finite`).toBe(true);
          }
        }
        // Ground check: lowest foot point should sit close to floor y=0
        const idealRootY = getGroundOffsetY(sampled.pose, sampled.root);
        const floorError = sampled.root.pos[1] - idealRootY;
        expect(
          Math.abs(floorError),
          `${motion.id} at frac=${frac} rootY=${sampled.root.pos[1].toFixed(3)} idealY=${idealRootY.toFixed(3)} err=${floorError.toFixed(3)}m`,
        ).toBeLessThan(0.08);
      }
    });
  },
);
