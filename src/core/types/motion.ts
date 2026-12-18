export type JointName =
  | 'pelvis'
  | 'spine'
  | 'chest'
  | 'neck'
  | 'head'
  | 'lShoulder'
  | 'lUpperArm'
  | 'lForearm'
  | 'lHand'
  | 'rShoulder'
  | 'rUpperArm'
  | 'rForearm'
  | 'rHand'
  | 'lThigh'
  | 'lShin'
  | 'lFoot'
  | 'rThigh'
  | 'rShin'
  | 'rFoot';

export type HandShape =
  | 'lanhuazhang' // 兰花掌
  | 'lanhuazhi' // 兰花指
  | 'hukouzhang' // 虎口掌
  | 'quan' // 拳
  | 'jianzhi' // 剑指
  | 'kongque' // 孔雀手
  | 'natural';

export type Pose = Partial<Record<JointName, [number, number, number]>>;

export interface PoseKey {
  t: number; // beats
  pose: Pose;
  root?: { pos?: [number, number, number]; rotY?: number };
  hands?: { l?: HandShape; r?: HandShape };
  gaze?: string;
  ease?: 'linear' | 'inOut' | 'hold';
}

/**
 * Musical meter supported across motions and lesson music blocks.
 * Convention: for compound meters (`6/8`, `12/8`), one "beat" is a dotted quarter
 * (`6/8` = 2 beats per bar, `12/8` = 4 beats per bar), and `bpm` counts dotted-quarter beats.
 */
export type Meter = '2/4' | '3/4' | '4/4' | '6/8' | '12/8';

export interface Motion {
  id: string;
  name: string;
  pinyin?: string;
  category: 'position' | 'jixun' | 'shenyun' | 'hantang' | 'dunhuang' | 'folk' | 'warmup';
  style?: string;
  meter: Meter;
  bpm: number;
  beats: number;
  loop: boolean;
  keys: PoseKey[];
  cues: { t: number; text: string }[];
  scoringJoints?: JointName[];
  mirrorable: boolean;
  description: string;
}

export type LandmarkName =
  | 'nose'
  | 'l_shoulder'
  | 'r_shoulder'
  | 'l_elbow'
  | 'r_elbow'
  | 'l_wrist'
  | 'r_wrist'
  | 'l_hip'
  | 'r_hip'
  | 'l_knee'
  | 'r_knee'
  | 'l_ankle'
  | 'r_ankle'
  | 'l_foot_index'
  | 'r_foot_index';

export interface SampledPose {
  pose: Pose;
  root: { pos: [number, number, number]; rotY: number };
  hands: { l: HandShape; r: HandShape };
}
