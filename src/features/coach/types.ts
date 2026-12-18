import type { JointName, LandmarkName, PracticeGrade, PracticeMode } from '@/core/types';

export type Vec3 = [number, number, number];

export type LandmarkMap = Record<LandmarkName, Vec3>;

export interface LandmarkPoint {
  pos: Vec3;
  visibility?: number;
}

export type DetectedLandmarks = Partial<Record<LandmarkName, LandmarkPoint>>;

export interface Point2D {
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  visibility?: number;
}

export type Normalized2DLandmarks = Partial<Record<LandmarkName, Point2D>>;

export type CueCode =
  | 'sink-shoulders'
  | 'level-shoulders'
  | 'raise-arm'
  | 'lower-arm'
  | 'round-elbow'
  | 'extend-arm'
  | 'upright-waist'
  | 'level-hips'
  | 'knee-over-toe'
  | 'deeper-bend'
  | 'straight-head'
  | 'low-visibility'
  | 'great-form';

export interface CoachingCue {
  code: CueCode;
  label: string;
  detail: string;
  joint?: JointName;
  severity: 'high' | 'medium' | 'positive';
  /** Internal numeric error score used to prioritize cues */
  priority?: number;
}

export type HitTier = 'perfect' | 'great' | 'good' | 'miss';

export interface FrameScoreResult {
  score: number; // 0-100
  grade: PracticeGrade;
  stars: 0 | 1 | 2 | 3;
  jointScores: Partial<Record<JointName, number>>;
  cues: CoachingCue[];
  matchedBeat?: number;
  timingOffsetBeats?: number;
  lowVisibility: boolean;
  visibleRatio: number;
}

export interface ComboState {
  combo: number;
  maxCombo: number;
  lastTier: HitTier | null;
  counts: Record<HitTier, number>;
}

export interface ReplayFrame {
  tSec: number;
  beat: number;
  score: number;
  jointScores: Partial<Record<JointName, number>>;
  detected2D: Normalized2DLandmarks;
  reference2D: Normalized2DLandmarks;
  cues: CoachingCue[];
}

export interface SessionRecording {
  sessionId: string;
  motionId: string;
  mode: PracticeMode;
  mirror: boolean;
  createdAt: number;
  frames: ReplayFrame[];
  worstFrameIndex: number;
  rhythmCounts?: Record<HitTier, number>;
  stabilityScore?: number;
}

export interface CoachSettings {
  mirrorDefault: boolean;
  cameraFacing: 'user' | 'environment';
  audioEnabled: boolean;
  autoDemoFallback: boolean;
  llmEnabled: boolean;
  llmEndpoint: string;
  llmModel: string;
  llmApiKey: string;
}

export const JOINT_LABELS_ZH: Record<JointName, string> = {
  pelvis: '骨盆/胯部',
  spine: '腰腹/脊柱',
  chest: '胸腔/上身',
  neck: '颈部',
  head: '头部',
  lShoulder: '左肩',
  lUpperArm: '左上臂',
  lForearm: '左前臂',
  lHand: '左手',
  rShoulder: '右肩',
  rUpperArm: '右上臂',
  rForearm: '右前臂',
  rHand: '右手',
  lThigh: '左大腿',
  lShin: '左小腿/膝',
  lFoot: '左脚',
  rThigh: '右大腿',
  rShin: '右小腿/膝',
  rFoot: '右脚',
};

export const MODE_META: Record<
  PracticeMode,
  { title: string; shortTitle: string; subtitle: string; badge: string }
> = {
  follow: {
    title: '跟练模式',
    shortTitle: '跟练',
    subtitle: '3D 教师同步带练，按节拍实时评分与连击激励',
    badge: '节拍跟练',
  },
  hold: {
    title: '定点定格',
    shortTitle: '定点',
    subtitle: '锁定经典舞姿造型，检验定格时长与重心稳定度',
    badge: '造型稳定',
  },
  rhythm: {
    title: '节奏闯关',
    shortTitle: '节奏',
    subtitle: '踩准节拍窗口命中关键帧，挑战 Perfect 满连击',
    badge: '音游闯关',
  },
  diagnose: {
    title: '镜面诊断',
    shortTitle: '诊断',
    subtitle: '录制完整乐句，生成关节热力图与逐帧对照回放',
    badge: '深度体检',
  },
};
