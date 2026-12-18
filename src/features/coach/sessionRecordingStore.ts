import type { SessionRecording } from './types';

const SESSION_STORAGE_KEY = 'wuyun_coach_recordings_v1';
const MAX_RECORDINGS = 4;
const MAX_FRAMES_PER_RECORDING = 180;

const memoryStore = new Map<string, SessionRecording>();

function safeLoadFromSession(): Map<string, SessionRecording> {
  if (typeof window === 'undefined') return new Map();
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return new Map();
    const parsed = JSON.parse(raw) as SessionRecording[];
    const map = new Map<string, SessionRecording>();
    for (const item of parsed) {
      if (item && typeof item.sessionId === 'string') {
        map.set(item.sessionId, item);
      }
    }
    return map;
  } catch {
    return new Map();
  }
}

function safePersistToSession(): void {
  if (typeof window === 'undefined') return;
  try {
    const sorted = Array.from(memoryStore.values())
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, MAX_RECORDINGS);
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sorted));
  } catch {
    // Quota exceeded in sessionStorage: keep in-memory copy silently
  }
}

export function saveSessionRecording(recording: SessionRecording): void {
  const frames =
    recording.frames.length > MAX_FRAMES_PER_RECORDING
      ? downsampleFrames(recording.frames, MAX_FRAMES_PER_RECORDING)
      : recording.frames;

  let worstIdx = 0;
  let worstScore = Infinity;
  for (let i = 0; i < frames.length; i++) {
    if (frames[i].score < worstScore) {
      worstScore = frames[i].score;
      worstIdx = i;
    }
  }

  const trimmed: SessionRecording = {
    ...recording,
    frames,
    worstFrameIndex: frames.length > 0 ? worstIdx : 0,
  };

  memoryStore.set(trimmed.sessionId, trimmed);
  if (memoryStore.size > MAX_RECORDINGS) {
    const oldest = Array.from(memoryStore.values()).sort(
      (a, b) => a.createdAt - b.createdAt,
    )[0];
    if (oldest) {
      memoryStore.delete(oldest.sessionId);
    }
  }
  safePersistToSession();
}

export function getSessionRecording(sessionId: string): SessionRecording | undefined {
  const cached = memoryStore.get(sessionId);
  if (cached) return cached;
  const loaded = safeLoadFromSession();
  for (const [k, v] of loaded.entries()) {
    memoryStore.set(k, v);
  }
  return memoryStore.get(sessionId);
}

function downsampleFrames<T>(frames: T[], maxCount: number): T[] {
  if (frames.length <= maxCount) return frames;
  const result: T[] = [];
  const step = (frames.length - 1) / (maxCount - 1);
  for (let i = 0; i < maxCount; i++) {
    result.push(frames[Math.round(i * step)]);
  }
  return result;
}
