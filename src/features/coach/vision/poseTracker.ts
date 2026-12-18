import { adaptMediaPipeResult, type AdaptedPoseFrame } from './landmarkAdapter';

export type TrackerErrorCode =
  | 'permission-denied'
  | 'no-camera'
  | 'camera-busy'
  | 'model-load-failed'
  | 'unsupported';

export interface TrackerError {
  code: TrackerErrorCode;
  message: string;
}

export interface TrackerInitInfo {
  source: 'local' | 'cdn';
  delegate: 'GPU' | 'CPU';
}

const LOCAL_WASM_BASE = '/mediapipe/wasm';
const CDN_WASM_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm';
const LOCAL_MODEL_URL = '/models/pose_landmarker_lite.task';
const CDN_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

// Minimal structural interface so we never need static runtime imports from @mediapipe/tasks-vision
interface DynamicPoseLandmarker {
  detectForVideo: (
    videoFrame: HTMLVideoElement,
    timestampMs: number,
  ) => {
    landmarks?: Array<Array<{ x: number; y: number; z: number; visibility?: number }>>;
    worldLandmarks?: Array<Array<{ x: number; y: number; z: number; visibility?: number }>>;
  };
  close: () => void;
}

async function isAssetReachable(url: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(url, { method: 'HEAD', signal: controller.signal });
    window.clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Lazy-loaded MediaPipe PoseLandmarker manager.
 * Dynamically imports `@mediapipe/tasks-vision` ONLY when live camera tracking is started.
 */
export class PoseTracker {
  private landmarker: DynamicPoseLandmarker | null = null;
  private lastTimestampMs = 0;
  private closed = false;
  public info: TrackerInitInfo | null = null;

  async init(): Promise<TrackerInitInfo> {
    if (this.landmarker && this.info) return this.info;
    this.closed = false;

    // Strictly dynamic import so @mediapipe/tasks-vision never enters the initial bundle
    const vision = await import('@mediapipe/tasks-vision');
    const { FilesetResolver, PoseLandmarker } = vision;

    const localAvailable =
      (await isAssetReachable(`${LOCAL_WASM_BASE}/vision_wasm_internal.wasm`)) &&
      (await isAssetReachable(LOCAL_MODEL_URL));

    const attempts: Array<{
      source: 'local' | 'cdn';
      wasmBase: string;
      modelUrl: string;
      delegate: 'GPU' | 'CPU';
    }> = [];

    if (localAvailable) {
      attempts.push(
        { source: 'local', wasmBase: LOCAL_WASM_BASE, modelUrl: LOCAL_MODEL_URL, delegate: 'GPU' },
        { source: 'local', wasmBase: LOCAL_WASM_BASE, modelUrl: LOCAL_MODEL_URL, delegate: 'CPU' },
      );
    }
    attempts.push(
      { source: 'cdn', wasmBase: CDN_WASM_BASE, modelUrl: CDN_MODEL_URL, delegate: 'GPU' },
      { source: 'cdn', wasmBase: CDN_WASM_BASE, modelUrl: CDN_MODEL_URL, delegate: 'CPU' },
    );

    let lastErr: unknown;
    for (const attempt of attempts) {
      if (this.closed) {
        throw new Error('PoseTracker closed during initialization');
      }
      try {
        const fileset = await FilesetResolver.forVisionTasks(attempt.wasmBase);
        const instance = await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: attempt.modelUrl,
            delegate: attempt.delegate,
          },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.45,
          minPosePresenceConfidence: 0.45,
          minTrackingConfidence: 0.45,
          outputSegmentationMasks: false,
        });

        if (this.closed) {
          instance.close();
          throw new Error('PoseTracker closed after initialization');
        }

        this.landmarker = instance as unknown as DynamicPoseLandmarker;
        this.info = { source: attempt.source, delegate: attempt.delegate };
        return this.info;
      } catch (err) {
        lastErr = err;
      }
    }

    throw lastErr ?? new Error('PoseLandmarker initialization failed');
  }

  detectVideoFrame(video: HTMLVideoElement, nowMs?: number): AdaptedPoseFrame | null {
    if (!this.landmarker || this.closed) return null;
    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }

    const candidate = Math.floor(nowMs ?? performance.now());
    const timestampMs = candidate > this.lastTimestampMs ? candidate : this.lastTimestampMs + 1;
    this.lastTimestampMs = timestampMs;

    try {
      const result = this.landmarker.detectForVideo(video, timestampMs);
      const norm = result.landmarks?.[0];
      const world = result.worldLandmarks?.[0];
      const aspect = video.videoWidth / Math.max(1, video.videoHeight);
      return adaptMediaPipeResult(norm, world, aspect);
    } catch {
      return null;
    }
  }

  close(): void {
    this.closed = true;
    if (this.landmarker) {
      try {
        this.landmarker.close();
      } catch {
        // Ignore teardown errors
      }
      this.landmarker = null;
    }
    this.info = null;
  }
}

export async function requestCameraStream(
  facingMode: 'user' | 'environment' = 'user',
): Promise<MediaStream> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    const err: TrackerError = {
      code: 'unsupported',
      message: '当前浏览器环境不支持本地摄像头访问，请使用「模拟演示模式」体验全部功能。',
    };
    throw err;
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
      audio: false,
    });
  } catch (rawErr) {
    // Retry with minimal constraints in case ideal facingMode is unsupported (e.g. desktop / fake stream)
    try {
      return await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    } catch (fallbackErr) {
      throw classifyCameraError(fallbackErr ?? rawErr);
    }
  }
}

export function classifyCameraError(err: unknown): TrackerError {
  if (isTrackerError(err)) return err;
  const name = (err as { name?: string })?.name ?? '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return {
      code: 'permission-denied',
      message: '未获得摄像头权限。所有识别均在本地完成不会上传视频；您也可以一键切换「模拟演示模式」立即练习。',
    };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return {
      code: 'no-camera',
      message: '未检测到可用摄像头设备，已为您准备好「模拟演示模式」。',
    };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return {
      code: 'camera-busy',
      message: '摄像头正被其他应用占用，请关闭后重试或切换「模拟演示模式」。',
    };
  }
  return {
    code: 'model-load-failed',
    message: '姿态识别引擎或摄像头启动失败，已支持无缝切换「模拟演示模式」。',
  };
}

const TRACKER_ERROR_CODES: ReadonlySet<string> = new Set<TrackerErrorCode>([
  'permission-denied',
  'no-camera',
  'camera-busy',
  'model-load-failed',
  'unsupported',
]);

function isTrackerError(err: unknown): err is TrackerError {
  if (typeof err !== 'object' || err === null) return false;
  const maybe = err as { code?: unknown; message?: unknown };
  return (
    typeof maybe.code === 'string' &&
    TRACKER_ERROR_CODES.has(maybe.code) &&
    typeof maybe.message === 'string'
  );
}
