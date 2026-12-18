import { useMemo, useState, type ReactElement } from 'react';
import { CheckCircle2, Eye, Minus, Plus, RotateCcw, Sparkles } from 'lucide-react';
import type { JointName, LandmarkName, Pose } from '@/core/types';
import { poseToLandmarks } from '@/features/motion3d';
import { Badge, Button, cn } from '@/components/ui';
import { playToneCue } from '../audio/rhythmEngine';
import { ScoreBanner } from '../components/ScoreBanner';
import { WidgetShell } from '../components/WidgetShell';
import { useLabStore } from '../store';
import { scoreToStars, type WidgetRuntimeProps } from '../types';

interface SliderControlSpec {
  id: string;
  label: string;
  joint: JointName;
  axis: 0 | 1 | 2;
  min: number;
  max: number;
  step: number;
  initial: number;
  target: number;
  highlightLandmark: LandmarkName;
}

interface PosePuzzleLevel {
  id: string;
  motionId: string;
  name: string;
  tag: string;
  view: 'front' | 'side';
  cue: string;
  basePose: Pose;
  controls: SliderControlSpec[];
}

/**
 * 6 classic Chinese dance poses authored strictly against @avatar3d's Euler XYZ contract (#23):
 * - lUpperArm +Z abducts left, rUpperArm -Z abducts right; -X swings arm forward/up
 * - l/rForearm -X bends elbow (0..-145)
 * - spine/chest +X leans forward, -Z tilts left, +Z tilts right
 * - l/rThigh -X raises leg forward, +X swings back; l/rShin +X bends knee
 */
const PUZZLE_LEVELS: PosePuzzleLevel[] = [
  {
    id: 'shanbang',
    motionId: 'arm-shanbang',
    name: '山膀',
    tag: '古典基础手位',
    view: 'front',
    cue: '双臂自旁侧圆弧打开至略低于肩，沉肩坠肘，前臂微向内合抱。',
    basePose: {
      lShoulder: [0, 0, -6],
      rShoulder: [0, 0, 6],
      lUpperArm: [-18, 0, 0],
      rUpperArm: [-18, 0, 0],
      lThigh: [0, 14, 4],
      rThigh: [0, -14, -4],
    },
    controls: [
      { id: 'lu', label: '左大臂旁开', joint: 'lUpperArm', axis: 2, min: 0, max: 110, step: 5, initial: 15, target: 80, highlightLandmark: 'l_elbow' },
      { id: 'lf', label: '左小臂弧度', joint: 'lForearm', axis: 0, min: -110, max: 0, step: 5, initial: -5, target: -45, highlightLandmark: 'l_wrist' },
      { id: 'ru', label: '右大臂旁开', joint: 'rUpperArm', axis: 2, min: -110, max: 0, step: 5, initial: -15, target: -80, highlightLandmark: 'r_elbow' },
      { id: 'rf', label: '右小臂弧度', joint: 'rForearm', axis: 0, min: -110, max: 0, step: 5, initial: -5, target: -45, highlightLandmark: 'r_wrist' },
    ],
  },
  {
    id: 'anzhang',
    motionId: 'arm-anzhang',
    name: '按掌',
    tag: '古典基础手位',
    view: 'front',
    cue: '双臂在腹前柔和按沉，大臂略斜开、肘部下坠、前臂合抱于丹田前方。',
    basePose: {
      lShoulder: [0, 0, -5],
      rShoulder: [0, 0, 5],
      lUpperArm: [-30, 0, 0],
      rUpperArm: [-30, 0, 0],
      lThigh: [0, 12, 3],
      rThigh: [0, -12, -3],
    },
    controls: [
      { id: 'lu-z', label: '左大臂斜开', joint: 'lUpperArm', axis: 2, min: 0, max: 90, step: 5, initial: 75, target: 35, highlightLandmark: 'l_elbow' },
      { id: 'lf-x', label: '左小臂前按', joint: 'lForearm', axis: 0, min: -110, max: 0, step: 5, initial: -10, target: -60, highlightLandmark: 'l_wrist' },
      { id: 'ru-z', label: '右大臂斜开', joint: 'rUpperArm', axis: 2, min: -90, max: 0, step: 5, initial: -75, target: -35, highlightLandmark: 'r_elbow' },
      { id: 'rf-x', label: '右小臂前按', joint: 'rForearm', axis: 0, min: -110, max: 0, step: 5, initial: -10, target: -60, highlightLandmark: 'r_wrist' },
    ],
  },
  {
    id: 'shunfengqi',
    motionId: 'arm-shunfengqi',
    name: '顺风旗',
    tag: '古典经典手位',
    view: 'front',
    cue: '左臂托掌举于头前上方，右臂旁开成山膀，躯干微微右倾拉出修长弧线。',
    basePose: {
      lShoulder: [0, 0, -4],
      rShoulder: [0, 0, 6],
      lUpperArm: [0, 0, 22],
      lForearm: [-35, 0, 0],
      rUpperArm: [-16, 0, 0],
      rForearm: [-40, 0, 0],
      lThigh: [0, 15, 5],
      rThigh: [0, -15, -5],
    },
    controls: [
      { id: 'lu-x', label: '左臂上托高度', joint: 'lUpperArm', axis: 0, min: -175, max: 0, step: 5, initial: -35, target: -145, highlightLandmark: 'l_wrist' },
      { id: 'ru-z', label: '右臂旁开山膀', joint: 'rUpperArm', axis: 2, min: -110, max: 0, step: 5, initial: -15, target: -85, highlightLandmark: 'r_elbow' },
      { id: 'sp-z', label: '腰部侧倾韵味', joint: 'spine', axis: 2, min: -25, max: 25, step: 5, initial: -10, target: 10, highlightLandmark: 'nose' },
      { id: 'rf-x', label: '右肘柔和微屈', joint: 'rForearm', axis: 0, min: -100, max: 0, step: 5, initial: -5, target: -40, highlightLandmark: 'r_wrist' },
    ],
  },
  {
    id: 'tuoanzhang',
    motionId: 'arm-tuoanzhang',
    name: '托按掌',
    tag: '身韵基础造型',
    view: 'front',
    cue: '左手高托头前、右手柔和下按腹前，双臂一高一低形成上下对拉的圆弧。',
    basePose: {
      lUpperArm: [0, 0, 24],
      lForearm: [-40, 0, 0],
      rUpperArm: [-28, 0, -28],
      chest: [0, -12, 0],
      lThigh: [0, 12, 3],
      rThigh: [0, -12, -3],
    },
    controls: [
      { id: 'lu-x', label: '左臂上托', joint: 'lUpperArm', axis: 0, min: -170, max: 0, step: 5, initial: -40, target: -140, highlightLandmark: 'l_wrist' },
      { id: 'ru-z', label: '右臂内合按掌', joint: 'rUpperArm', axis: 2, min: -90, max: 0, step: 5, initial: -75, target: -25, highlightLandmark: 'r_elbow' },
      { id: 'rf-x', label: '右小臂屈按', joint: 'rForearm', axis: 0, min: -115, max: 0, step: 5, initial: -10, target: -65, highlightLandmark: 'r_wrist' },
      { id: 'ch-z', label: '上身微倾', joint: 'chest', axis: 2, min: -25, max: 25, step: 5, initial: -10, target: 10, highlightLandmark: 'nose' },
    ],
  },
  {
    id: 'gongjian',
    motionId: 'pos-gongjian',
    name: '弓箭步',
    tag: '基础脚位与姿态',
    view: 'side',
    cue: '前腿弓步屈膝对准脚尖，后腿伸直蹬稳地面，上身直立挺拔、双臂开阔。',
    basePose: {
      lUpperArm: [-25, 0, 68],
      lForearm: [-40, 0, 0],
      rUpperArm: [-25, 0, -68],
      rForearm: [-40, 0, 0],
      lThigh: [0, 0, 6],
      rThigh: [0, 0, -6],
    },
    controls: [
      { id: 'lt-x', label: '前腿前跨幅度', joint: 'lThigh', axis: 0, min: -80, max: 10, step: 5, initial: -10, target: -50, highlightLandmark: 'l_knee' },
      { id: 'ls-x', label: '前膝屈弓角度', joint: 'lShin', axis: 0, min: 0, max: 100, step: 5, initial: 10, target: 55, highlightLandmark: 'l_ankle' },
      { id: 'rt-x', label: '后腿向后蹬展', joint: 'rThigh', axis: 0, min: -10, max: 60, step: 5, initial: 0, target: 35, highlightLandmark: 'r_knee' },
      { id: 'sp-x', label: '躯干保持立腰', joint: 'spine', axis: 0, min: -20, max: 45, step: 5, initial: 30, target: 5, highlightLandmark: 'nose' },
    ],
  },
  {
    id: 'tanhai',
    motionId: 'jx-tanhai',
    name: '探海',
    tag: '古典核心控制舞姿',
    view: 'side',
    cue: '单腿主力稳立，上身向前俯探与后腿高抬形成优美杠杆平衡，双臂舒展呼应。',
    basePose: {
      lThigh: [0, 8, 0],
      lShin: [5, 0, 0],
      lUpperArm: [-28, 0, 65],
      lForearm: [-35, 0, 0],
      rUpperArm: [-120, 0, -25],
      rForearm: [-30, 0, 0],
    },
    controls: [
      { id: 'sp-x', label: '上身前俯角度', joint: 'spine', axis: 0, min: 0, max: 75, step: 5, initial: 10, target: 50, highlightLandmark: 'nose' },
      { id: 'rt-x', label: '后腿向后抬升', joint: 'rThigh', axis: 0, min: 0, max: 95, step: 5, initial: 10, target: 70, highlightLandmark: 'r_ankle' },
      { id: 'rs-x', label: '后腿微绷舒展', joint: 'rShin', axis: 0, min: 0, max: 75, step: 5, initial: 50, target: 10, highlightLandmark: 'r_knee' },
      { id: 'ru-x', label: '右臂前延呼应', joint: 'rUpperArm', axis: 0, min: -165, max: -20, step: 5, initial: -45, target: -125, highlightLandmark: 'r_wrist' },
    ],
  },
];

const SKELETON_BONES: [LandmarkName, LandmarkName][] = [
  ['l_shoulder', 'r_shoulder'],
  ['l_hip', 'r_hip'],
  ['l_shoulder', 'l_hip'],
  ['r_shoulder', 'r_hip'],
  ['l_shoulder', 'l_elbow'],
  ['l_elbow', 'l_wrist'],
  ['r_shoulder', 'r_elbow'],
  ['r_elbow', 'r_wrist'],
  ['l_hip', 'l_knee'],
  ['l_knee', 'l_ankle'],
  ['l_ankle', 'l_foot_index'],
  ['r_hip', 'r_knee'],
  ['r_knee', 'r_ankle'],
  ['r_ankle', 'r_foot_index'],
];

function buildPoseFromValues(level: PosePuzzleLevel, values: Record<string, number>): Pose {
  const pose: Pose = {};
  for (const [k, v] of Object.entries(level.basePose)) {
    if (v) pose[k as JointName] = [...v] as [number, number, number];
  }
  for (const ctrl of level.controls) {
    const existing: [number, number, number] = pose[ctrl.joint]
      ? ([...pose[ctrl.joint]!] as [number, number, number])
      : [0, 0, 0];
    existing[ctrl.axis] = values[ctrl.id] ?? ctrl.initial;
    pose[ctrl.joint] = existing;
  }
  return pose;
}

function buildTargetValues(level: PosePuzzleLevel): Record<string, number> {
  const map: Record<string, number> = {};
  for (const c of level.controls) map[c.id] = c.target;
  return map;
}

function buildInitialValues(level: PosePuzzleLevel): Record<string, number> {
  const map: Record<string, number> = {};
  for (const c of level.controls) map[c.id] = c.initial;
  return map;
}

/**
 * Computes similarity 0..100 combining bone-direction 3D cosine similarity
 * and controlled joint proximity.
 */
export function computePoseMatchScore(
  level: PosePuzzleLevel,
  userValues: Record<string, number>,
): number {
  const userPose = buildPoseFromValues(level, userValues);
  const targetPose = buildPoseFromValues(level, buildTargetValues(level));
  const userLm = poseToLandmarks(userPose);
  const targetLm = poseToLandmarks(targetPose);

  // 1. Bone direction cosine similarity on limb & torso bones
  let cosSum = 0;
  let boneCount = 0;
  for (const [a, b] of SKELETON_BONES) {
    const ua = userLm[a];
    const ub = userLm[b];
    const ta = targetLm[a];
    const tb = targetLm[b];
    const uv = [ub[0] - ua[0], ub[1] - ua[1], ub[2] - ua[2]];
    const tv = [tb[0] - ta[0], tb[1] - ta[1], tb[2] - ta[2]];
    const ul = Math.hypot(uv[0], uv[1], uv[2]);
    const tl = Math.hypot(tv[0], tv[1], tv[2]);
    if (ul < 1e-4 || tl < 1e-4) continue;
    const cos = (uv[0] * tv[0] + uv[1] * tv[1] + uv[2] * tv[2]) / (ul * tl);
    cosSum += Math.max(0, (cos + 1) / 2);
    boneCount++;
  }
  const boneSim = boneCount > 0 ? (cosSum / boneCount) * 100 : 100;

  // 2. Direct controlled joint proximity (so small precise adjustments register clearly)
  let jointScoreSum = 0;
  for (const ctrl of level.controls) {
    const span = Math.max(20, ctrl.max - ctrl.min);
    const diff = Math.abs((userValues[ctrl.id] ?? ctrl.initial) - ctrl.target);
    const ratio = Math.max(0, 1 - diff / (span * 0.55));
    jointScoreSum += ratio * 100;
  }
  const jointSim = jointScoreSum / Math.max(1, level.controls.length);

  return Math.max(0, Math.min(100, Math.round(boneSim * 0.45 + jointSim * 0.55)));
}

function projectLandmark(
  pt: [number, number, number],
  view: 'front' | 'side',
): [number, number] {
  const scale = 112;
  const cx = 130;
  const floorY = 212;
  if (view === 'side') {
    // Side view: +Z faces right, +Y up
    return [cx + pt[2] * scale + pt[0] * 14, floorY - pt[1] * scale];
  }
  // Front view (facing viewer): avatar +X is avatar LEFT -> viewer RIGHT
  return [cx + pt[0] * scale, floorY - pt[1] * scale];
}

function SkeletonSvgLayer({
  landmarks,
  view,
  ghost,
  highlightLandmark,
}: {
  landmarks: Record<LandmarkName, [number, number, number]>;
  view: 'front' | 'side';
  ghost: boolean;
  highlightLandmark?: LandmarkName;
}): ReactElement {
  const proj = (name: LandmarkName) => projectLandmark(landmarks[name], view);
  const nose = proj('nose');
  const lSh = proj('l_shoulder');
  const rSh = proj('r_shoulder');
  const neck: [number, number] = [(lSh[0] + rSh[0]) / 2, (lSh[1] + rSh[1]) / 2 - 4];

  return (
    <g
      className={ghost ? 'opacity-35' : 'opacity-100'}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Torso silk dress accent */}
      <polygon
        points={`${lSh[0]},${lSh[1]} ${rSh[0]},${rSh[1]} ${proj('r_hip')[0]},${proj('r_hip')[1]} ${proj('l_hip')[0]},${proj('l_hip')[1]}`}
        className={ghost ? 'fill-indigo/35' : 'fill-vermilion/14'}
      />

      {/* Neck to head */}
      <line
        x1={neck[0]}
        y1={neck[1]}
        x2={nose[0]}
        y2={nose[1]}
        className={ghost ? 'stroke-indigo' : 'stroke-ink'}
        strokeWidth={ghost ? 4.5 : 3.5}
      />

      {/* Bones */}
      {SKELETON_BONES.map(([a, b]) => {
        const pa = proj(a);
        const pb = proj(b);
        return (
          <line
            key={`${a}-${b}`}
            x1={pa[0]}
            y1={pa[1]}
            x2={pb[0]}
            y2={pb[1]}
            className={ghost ? 'stroke-indigo' : 'stroke-ink'}
            strokeWidth={ghost ? 5.5 : 3.6}
          />
        );
      })}

      {/* Head */}
      <circle
        cx={nose[0]}
        cy={nose[1] - 4}
        r={ghost ? 12 : 11}
        className={ghost ? 'fill-indigo/40 stroke-indigo' : 'fill-paper-elevated stroke-ink'}
        strokeWidth="2.4"
      />

      {/* Joint dots (user layer only) */}
      {!ghost &&
        (
          [
            'l_shoulder',
            'r_shoulder',
            'l_elbow',
            'r_elbow',
            'l_wrist',
            'r_wrist',
            'l_hip',
            'r_hip',
            'l_knee',
            'r_knee',
            'l_ankle',
            'r_ankle',
          ] as LandmarkName[]
        ).map((lm) => {
          const p = proj(lm);
          const highlighted = highlightLandmark === lm;
          return (
            <g key={lm}>
              {highlighted && (
                <circle cx={p[0]} cy={p[1]} r="11" className="fill-vermilion/25 stroke-vermilion/60" strokeWidth="1.5" />
              )}
              <circle
                cx={p[0]}
                cy={p[1]}
                r={highlighted ? 5 : 3.4}
                className={highlighted ? 'fill-vermilion stroke-white' : 'fill-gold stroke-paper-elevated'}
                strokeWidth="1.4"
              />
            </g>
          );
        })}
    </g>
  );
}

export function PosePuzzleWidget({
  inline = false,
  config,
  onComplete,
}: WidgetRuntimeProps): ReactElement {
  const initialIdx = useMemo(() => {
    const req = config?.puzzleId ?? config?.motionId;
    if (typeof req === 'string') {
      const idx = PUZZLE_LEVELS.findIndex((l) => l.id === req || l.motionId === req);
      if (idx >= 0) return idx;
    }
    return 0;
  }, [config?.motionId, config?.puzzleId]);

  const [levelIdx, setLevelIdx] = useState(initialIdx);
  const level = PUZZLE_LEVELS[levelIdx] ?? PUZZLE_LEVELS[0];

  const [values, setValues] = useState<Record<string, number>>(() =>
    buildInitialValues(level),
  );
  const [view, setView] = useState<'front' | 'side'>(level.view);
  const [activeControlId, setActiveControlId] = useState<string>(level.controls[0].id);
  const [clearedBanner, setClearedBanner] = useState<{
    score: number;
    xpEarned: number;
    isNewBest: boolean;
  } | null>(null);

  const record = useLabStore((s) => s.records['pose-puzzle']);
  const recordResult = useLabStore((s) => s.recordResult);

  const selectLevel = (idx: number) => {
    const next = PUZZLE_LEVELS[idx] ?? PUZZLE_LEVELS[0];
    setLevelIdx(idx);
    setValues(buildInitialValues(next));
    setView(next.view);
    setActiveControlId(next.controls[0].id);
    setClearedBanner(null);
  };

  const userPose = useMemo(() => buildPoseFromValues(level, values), [level, values]);
  const targetPose = useMemo(
    () => buildPoseFromValues(level, buildTargetValues(level)),
    [level],
  );
  const userLandmarks = useMemo(() => poseToLandmarks(userPose), [userPose]);
  const targetLandmarks = useMemo(() => poseToLandmarks(targetPose), [targetPose]);
  const matchScore = useMemo(() => computePoseMatchScore(level, values), [level, values]);

  const activeControl =
    level.controls.find((c) => c.id === activeControlId) ?? level.controls[0];

  const updateControl = (ctrlId: string, nextVal: number) => {
    const ctrl = level.controls.find((c) => c.id === ctrlId);
    if (!ctrl) return;
    const clamped = Math.max(ctrl.min, Math.min(ctrl.max, nextVal));
    setActiveControlId(ctrlId);
    setValues((prev) => ({ ...prev, [ctrlId]: clamped }));
  };

  const handleLockPose = () => {
    const { xpEarned, isNewBest } = recordResult('pose-puzzle', matchScore, {
      detailKey: matchScore >= 80 ? level.id : undefined,
    });
    playToneCue(matchScore >= 85 ? 'complete' : 'good', 0.45);
    setClearedBanner({ score: matchScore, xpEarned, isNewBest });
    onComplete?.({
      widgetId: 'pose-puzzle',
      score: matchScore,
      stars: scoreToStars(matchScore),
      summary: `姿态拼图「${level.name}」匹配度 ${matchScore}%`,
      detailKey: matchScore >= 80 ? level.id : undefined,
    });
  };

  const clearedCount = PUZZLE_LEVELS.filter((l) => record?.details[l.id]).length;

  return (
    <WidgetShell
      widgetId="pose-puzzle"
      inline={inline}
      headerRight={
        <div className="flex items-center gap-1.5">
          <Badge variant="indigo" size="md">
            已拼成 {clearedCount}/{PUZZLE_LEVELS.length}
          </Badge>
          <button
            type="button"
            onClick={() => setView((v) => (v === 'front' ? 'side' : 'front'))}
            className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-border bg-paper-elevated px-3 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            {view === 'front' ? '正面' : '侧面'}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Level selector pills */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {PUZZLE_LEVELS.map((lv, idx) => {
            const active = idx === levelIdx;
            const done = Boolean(record?.details[lv.id]);
            return (
              <button
                key={lv.id}
                type="button"
                onClick={() => selectLevel(idx)}
                className={cn(
                  'relative flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-medium transition-all cursor-pointer',
                  active
                    ? 'border-vermilion bg-vermilion-soft/75 text-vermilion shadow-xs'
                    : 'border-border bg-paper-subtle/50 text-ink hover:border-ink/25',
                )}
              >
                <span className="font-serif text-sm font-semibold">{lv.name}</span>
                {done && <CheckCircle2 className="h-3.5 w-3.5 text-jade" aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        {/* Stage + Sliders */}
        <div className="grid gap-4 lg:grid-cols-[270px_1fr] lg:items-center">
          {/* Kinematics SVG Stage */}
          <div className="flex flex-col items-center rounded-2xl border border-border bg-paper p-3">
            <div className="mb-1 flex w-full items-center justify-between text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo/40" />
                目标墨影
              </span>
              <span
                className={cn(
                  'font-serif text-sm font-bold',
                  matchScore >= 85
                    ? 'text-jade'
                    : matchScore >= 65
                      ? 'text-gold'
                      : 'text-vermilion',
                )}
              >
                匹配度 {matchScore}%
              </span>
            </div>

            <svg
              viewBox="0 0 260 230"
              className="h-56 w-full max-w-[260px] select-none"
              role="img"
              aria-label={`姿态拼图舞台：${level.name}`}
            >
              {/* Stage floor */}
              <line x1="24" y1="212" x2="236" y2="212" className="stroke-border" strokeWidth="2" />
              <ellipse cx="130" cy="212" rx="68" ry="6" className="fill-ink/6" />

              {/* Target Ghost Silhouette */}
              <SkeletonSvgLayer landmarks={targetLandmarks} view={view} ghost />

              {/* Adjustable User Silhouette */}
              <SkeletonSvgLayer
                landmarks={userLandmarks}
                view={view}
                ghost={false}
                highlightLandmark={activeControl.highlightLandmark}
              />
            </svg>

            <p className="mt-1 text-center text-xs leading-relaxed text-ink-muted">
              {level.cue}
            </p>
          </div>

          {/* Joint Angle Sliders */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-serif text-base font-semibold text-ink">
                  {level.name} · 关节调节
                </h4>
                <p className="text-xs text-ink-muted">拖动滑块或点按 ±5° 使黑色舞姿重合靛蓝目标影</p>
              </div>
              <Button
                variant="ghost"
                size="md"
                onClick={() => {
                  setValues(buildInitialValues(level));
                  setClearedBanner(null);
                }}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                复位
              </Button>
            </div>

            <div className="space-y-2.5">
              {level.controls.map((ctrl) => {
                const val = values[ctrl.id] ?? ctrl.initial;
                const diff = Math.abs(val - ctrl.target);
                const isClose = diff <= 12;
                const isFocused = activeControlId === ctrl.id;
                return (
                  <div
                    key={ctrl.id}
                    onPointerDown={() => setActiveControlId(ctrl.id)}
                    className={cn(
                      'rounded-xl border p-3 transition-colors',
                      isFocused
                        ? 'border-vermilion/45 bg-paper-elevated shadow-xs'
                        : 'border-border/80 bg-paper-subtle/45',
                    )}
                  >
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{ctrl.label}</span>
                      <div className="flex items-center gap-1.5">
                        {isClose && (
                          <Badge variant="jade" size="sm">
                            接近目标
                          </Badge>
                        )}
                        <span className="font-mono text-xs text-ink-muted">{val}°</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateControl(ctrl.id, val - ctrl.step)}
                        aria-label={`减少${ctrl.label}`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-paper-elevated text-ink-muted hover:text-ink cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <input
                        type="range"
                        min={ctrl.min}
                        max={ctrl.max}
                        step={ctrl.step}
                        value={val}
                        onChange={(e) => updateControl(ctrl.id, Number(e.target.value))}
                        aria-label={ctrl.label}
                        className="h-2.5 w-full accent-vermilion cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => updateControl(ctrl.id, val + ctrl.step)}
                        aria-label={`增加${ctrl.label}`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-paper-elevated text-ink-muted hover:text-ink cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                variant={matchScore >= 85 ? 'primary' : 'secondary'}
                size="md"
                onClick={handleLockPose}
                leftIcon={<Sparkles className="h-4 w-4" />}
              >
                {matchScore >= 85 ? `印章定格 · ${matchScore}% 达标` : `提交当前姿态 (${matchScore}%)`}
              </Button>
              {levelIdx + 1 < PUZZLE_LEVELS.length && (
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => selectLevel(levelIdx + 1)}
                >
                  下一关：{PUZZLE_LEVELS[levelIdx + 1].name}
                </Button>
              )}
            </div>
          </div>
        </div>

        {clearedBanner && (
          <ScoreBanner
            score={clearedBanner.score}
            xpEarned={clearedBanner.xpEarned}
            isNewBest={clearedBanner.isNewBest}
            feedback={
              clearedBanner.score >= 85
                ? `「${level.name}」造型精准传神！${level.cue}`
                : `当前匹配度 ${clearedBanner.score}%，对照靛蓝目标影继续微调高亮关节，达到 85% 即可解锁本关印章。`
            }
            onRetry={() => {
              if (clearedBanner.score >= 85 && levelIdx + 1 < PUZZLE_LEVELS.length) {
                selectLevel(levelIdx + 1);
              } else {
                setClearedBanner(null);
              }
            }}
            retryLabel={
              clearedBanner.score >= 85 && levelIdx + 1 < PUZZLE_LEVELS.length
                ? `挑战下一关 · ${PUZZLE_LEVELS[levelIdx + 1].name}`
                : '继续微调'
            }
            metrics={[
              { label: '当前舞姿', value: level.name },
              { label: '骨骼匹配', value: `${clearedBanner.score}%` },
              { label: '已通关数', value: `${clearedCount}/${PUZZLE_LEVELS.length}` },
            ]}
          />
        )}
      </div>
    </WidgetShell>
  );
}
