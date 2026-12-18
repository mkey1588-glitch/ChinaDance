import type { Pose } from '@/core/types';

/**
 * Shallow-merge partial poses from left to right.
 * Later pose entries override earlier ones per joint.
 */
export function mergePose(...parts: Pose[]): Pose {
  const out: Pose = {};
  for (const part of parts) {
    for (const key of Object.keys(part) as (keyof Pose)[]) {
      const val = part[key];
      if (val) {
        out[key] = [val[0], val[1], val[2]];
      }
    }
  }
  return out;
}

/** Classical erect upper-body alignment: 沉肩、立腰、拔背 */
export const TORSO_UPRIGHT: Pose = {
  pelvis: [0, 0, 0],
  spine: [-2, 0, 0],
  chest: [-3, 0, 0],
  neck: [1, 0, 0],
  head: [0, 0, 0],
  lShoulder: [0, -2, -5],
  rShoulder: [0, 2, 5],
};

/** 正步位下肢 (feet parallel facing +Z) */
export const LEGS_ZHENGBU: Pose = {
  lThigh: [0, 2, 0],
  lShin: [0, 0, 0],
  lFoot: [0, 0, 0],
  rThigh: [0, -2, 0],
  rShin: [0, 0, 0],
  rFoot: [0, 0, 0],
};

/** 小八字步下肢 (heels together, toes turned out ~42° to 2点/8点) */
export const LEGS_XIAOBAZI: Pose = {
  lThigh: [0, 32, 2],
  lShin: [0, 0, 0],
  lFoot: [0, 10, -2],
  rThigh: [0, -32, -2],
  rShin: [0, 0, 0],
  rFoot: [0, -10, 2],
};

/** 大八字步下肢 (wide turned-out stance, ~shoulder-width + half foot) */
export const LEGS_DABAZI: Pose = {
  lThigh: [0, 34, 12],
  lShin: [0, 0, 0],
  lFoot: [0, 8, -11],
  rThigh: [0, -34, -12],
  rShin: [0, 0, 0],
  rFoot: [0, -8, 11],
};

/** 丁字步下肢 (right foot front toward 2点, heel near left arch turned to 8点) */
export const LEGS_DINGZI: Pose = {
  lThigh: [8, 36, -2],
  lShin: [2, 0, 0],
  lFoot: [-10, 8, 2],
  rThigh: [-10, -40, 4],
  rShin: [2, 0, 0],
  rFoot: [8, -10, -3],
};

/** Natural soft classical low-arc arms (下弧位准备) */
export const ARMS_LOW_ARC: Pose = {
  lShoulder: [0, -3, -5],
  lUpperArm: [-8, -12, 16],
  lForearm: [-22, 0, -10],
  lHand: [6, 0, 8],
  rShoulder: [0, 3, 5],
  rUpperArm: [-8, 12, -16],
  rForearm: [-22, 0, 10],
  rHand: [6, 0, -8],
};

/** Hands softly on hips (扶胯/叉腰，用于热身、移颈、硬肩等基础练习) */
export const ARMS_ON_HIPS: Pose = {
  lShoulder: [0, -2, -5],
  lUpperArm: [4, -10, 36],
  lForearm: [-58, -15, -42],
  lHand: [0, 0, 12],
  rShoulder: [0, 2, 5],
  rUpperArm: [4, 10, -36],
  rForearm: [-58, 15, 42],
  rHand: [0, 0, -12],
};

/** Left 山膀 (horizontal side arc at shoulder height) */
export const ARM_SHANBANG_L: Pose = {
  lShoulder: [0, -4, -5],
  lUpperArm: [-8, -18, 82],
  lForearm: [-32, 0, 8],
  lHand: [0, -10, 16],
};

/** Right 山膀 */
export const ARM_SHANBANG_R: Pose = {
  rShoulder: [0, 4, 5],
  rUpperArm: [-8, 18, -82],
  rForearm: [-32, 0, -8],
  rHand: [0, 10, -16],
};

/** Left 按掌 (rounded front low-chest/stomach level) */
export const ARM_ANZHANG_L: Pose = {
  lShoulder: [0, -6, -6],
  lUpperArm: [-24, -28, 42],
  lForearm: [-76, -18, -18],
  lHand: [12, 8, -14],
};

/** Right 按掌 */
export const ARM_ANZHANG_R: Pose = {
  rShoulder: [0, 6, 6],
  rUpperArm: [-24, 28, -42],
  rForearm: [-76, 18, 18],
  rHand: [12, -8, 14],
};

/** Left 托掌 (arched gracefully above forehead) */
export const ARM_TUOZHANG_L: Pose = {
  lShoulder: [0, -4, -4],
  lUpperArm: [-24, -14, 134],
  lForearm: [-36, 0, 56],
  lHand: [14, 0, 18],
};

/** Right 托掌 */
export const ARM_TUOZHANG_R: Pose = {
  rShoulder: [0, 4, 4],
  rUpperArm: [-24, 14, -134],
  rForearm: [-36, 0, -56],
  rHand: [14, 0, -18],
};

/** Left 提襟 (curved arm with loose fist ~1 chi beside hip) */
export const ARM_TIJIN_L: Pose = {
  lShoulder: [0, 0, -6],
  lUpperArm: [6, -10, 32],
  lForearm: [-52, 0, -28],
  lHand: [0, 0, 8],
};

/** Right 提襟 */
export const ARM_TIJIN_R: Pose = {
  rShoulder: [0, 0, 6],
  rUpperArm: [6, 10, -32],
  rForearm: [-52, 0, 28],
  rHand: [0, 0, -8],
};
