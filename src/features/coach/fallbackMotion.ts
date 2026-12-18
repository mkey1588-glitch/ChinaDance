import { getMotion, motions } from '@/content/motions';
import type { Motion } from '@/core/types';

/**
 * Fallback classical dance motion used ONLY if `@/content/motions` is still empty.
 * As soon as `@motions` populates `src/content/motions`, real registry motions take precedence.
 */
export const FALLBACK_MOTIONS: Motion[] = [
  {
    id: 'arm-shanbang',
    name: '山膀（基础手位）',
    pinyin: 'shān bǎng',
    category: 'position',
    style: '中国古典舞基本手位',
    meter: '4/4',
    bpm: 76,
    beats: 8,
    loop: true,
    keys: [
      {
        t: 0,
        pose: {
          spine: [0, 0, 0],
          lShoulder: [0, 0, -6],
          rShoulder: [0, 0, 6],
          lUpperArm: [-24, 15, 76],
          lForearm: [-48, 0, 0],
          rUpperArm: [-24, -15, -76],
          rForearm: [-48, 0, 0],
          lThigh: [0, 18, 0],
          rThigh: [0, -18, 0],
        },
        hands: { l: 'lanhuazhang', r: 'lanhuazhang' },
        ease: 'inOut',
      },
      {
        t: 4,
        pose: {
          spine: [-4, 0, 0],
          chest: [-4, 0, 0],
          lShoulder: [0, 0, -8],
          rShoulder: [0, 0, 8],
          lUpperArm: [-28, 18, 84],
          lForearm: [-42, 0, 0],
          rUpperArm: [-28, -18, -84],
          rForearm: [-42, 0, 0],
          lThigh: [-6, 18, 4],
          rThigh: [-6, -18, -4],
          lShin: [12, 0, 0],
          rShin: [12, 0, 0],
        },
        hands: { l: 'lanhuazhang', r: 'lanhuazhang' },
        ease: 'inOut',
      },
    ],
    cues: [
      { t: 0, text: '沉肩立腰，双臂侧起留圆' },
      { t: 4, text: '吸气提气，肘部微曲，眼看前方' },
    ],
    scoringJoints: ['lUpperArm', 'rUpperArm', 'lForearm', 'rForearm', 'lShoulder', 'rShoulder', 'spine'],
    mirrorable: true,
    description: '中国古典舞核心基本手位之一：双臂于体侧略偏前打开，肘微曲留圆，沉肩坠肘，虎口微张。',
  },
];

export function resolveMotion(motionId: string | undefined): Motion | undefined {
  if (!motionId) return getAllAvailableMotions()[0];
  const fromRegistry = getMotion(motionId);
  if (fromRegistry) return fromRegistry;
  return FALLBACK_MOTIONS.find((m) => m.id === motionId);
}

export function getAllAvailableMotions(): Motion[] {
  const list = Object.values(motions);
  return list.length > 0 ? list : FALLBACK_MOTIONS;
}
