/**
 * Local-timezone date helpers for streak tracking, daily/weekly challenges,
 * and activity heatmaps. Avoids UTC date shifts.
 */

export function toLocalDateKey(input: Date | number = Date.now()): string {
  const d = input instanceof Date ? input : new Date(input);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y || 1970, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

/** Returns whole calendar days from `fromKey` to `toKey` (can be negative). */
export function diffDateKeys(fromKey: string, toKey: string): number {
  const a = parseLocalDateKey(fromKey);
  const b = parseLocalDateKey(toKey);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

/** ISO 8601 week key (`YYYY-Www`) computed from local calendar date. */
export function toIsoWeekKey(input: Date | number = Date.now()): string {
  const src = input instanceof Date ? input : new Date(input);
  const d = new Date(Date.UTC(src.getFullYear(), src.getMonth(), src.getDate()));
  const dayNum = d.getUTCDay() || 7; // Monday = 1 .. Sunday = 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/** Returns local YYYY-MM-DD keys for the last `days` calendar days (oldest -> newest). */
export function getRecentDateKeys(days: number, from: Date | number = Date.now()): string[] {
  const base = from instanceof Date ? new Date(from.getTime()) : new Date(from);
  base.setHours(12, 0, 0, 0);
  const out: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(base.getTime() - i * 86400000);
    out.push(toLocalDateKey(d));
  }
  return out;
}

/** Returns Monday..Sunday local YYYY-MM-DD keys for the ISO week containing `input`. */
export function getIsoWeekDateKeys(input: Date | number = Date.now()): string[] {
  const src = input instanceof Date ? new Date(input.getTime()) : new Date(input);
  src.setHours(12, 0, 0, 0);
  const dayOfWeek = src.getDay() || 7; // Monday = 1 .. Sunday = 7
  const monday = new Date(src.getTime() - (dayOfWeek - 1) * 86400000);
  const out: string[] = [];
  for (let i = 0; i < 7; i++) {
    out.push(toLocalDateKey(new Date(monday.getTime() + i * 86400000)));
  }
  return out;
}

/** Deterministic unsigned 32-bit string hash for daily/weekly rotations. */
export function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function formatShortDate(timestamp: number): string {
  const d = new Date(timestamp);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}
