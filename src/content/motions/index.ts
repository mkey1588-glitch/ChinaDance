import type { Motion } from '@/core/types';

export const motions: Record<string, Motion> = {};

export function getMotion(id: string): Motion | undefined {
  return motions[id];
}
