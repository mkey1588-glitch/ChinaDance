import type { Motion } from '@/core/types';
import { extensionMotions } from './extensions';
import { folkMotions } from './folk';
import { jixunMotions } from './jixun';
import { positionMotions } from './positions';
import { shenyunMotions } from './shenyun';
import { warmupMotions } from './warmup';

export const allMotions: Motion[] = [
  ...positionMotions,
  ...shenyunMotions,
  ...jixunMotions,
  ...folkMotions,
  ...warmupMotions,
  ...extensionMotions,
];

export const motions: Record<string, Motion> = Object.fromEntries(
  allMotions.map((motion) => [motion.id, motion]),
);

export function getMotion(id: string): Motion | undefined {
  return motions[id];
}

export {
  positionMotions,
  shenyunMotions,
  jixunMotions,
  folkMotions,
  warmupMotions,
  extensionMotions,
};
