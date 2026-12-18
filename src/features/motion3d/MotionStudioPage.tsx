import { useMemo, useState, type ReactElement } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  ArrowDownToLine,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  FlipHorizontal2,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { HandShape, JointName, Meter, Motion, Pose, PoseKey } from '@/core/types';
import { getMotion, motions } from '@/content/motions';
import { Badge, Button, Card, CardContent, cn } from '@/components/ui';
import {
  ALL_JOINTS,
  DIRECTION_POINTS,
  HAND_SHAPE_LABELS,
  JOINT_LABELS,
  getGroundOffsetY,
  mirrorHands,
  mirrorPose,
  mirrorRoot,
} from './kinematics';
import { MotionPlayer } from './MotionPlayer';
import { PoseFigure } from './PoseFigure';
import { STUDIO_DEMO_MOTION } from './demoMotion';

function cloneMotion(m: Motion): Motion {
  return {
    ...m,
    cues: m.cues.map((c) => ({ ...c })),
    scoringJoints: m.scoringJoints ? [...m.scoringJoints] : undefined,
    keys: m.keys.map((k) => ({
      ...k,
      pose: Object.fromEntries(
        Object.entries(k.pose).map(([j, v]) => [j, v ? ([v[0], v[1], v[2]] as [number, number, number]) : undefined]),
      ) as Pose,
      root: k.root
        ? {
            pos: k.root.pos ? ([...k.root.pos] as [number, number, number]) : undefined,
            rotY: k.root.rotY,
          }
        : undefined,
      hands: k.hands ? { ...k.hands } : undefined,
    })),
  };
}

interface JointGroupSpec {
  id: string;
  label: string;
  joints: JointName[];
  axisHints: [string, string, string];
}

const JOINT_GROUPS: readonly JointGroupSpec[] = [
  {
    id: 'torso',
    label: '躯干与头颈',
    joints: ['pelvis', 'spine', 'chest', 'neck', 'head'],
    axisHints: ['X 前屈(+) / 后仰(-)', 'Y 左转(+) / 右转(-)', 'Z 右倾(+) / 左倾(-)'],
  },
  {
    id: 'left-arm',
    label: '左臂 (左侧 +X)',
    joints: ['lShoulder', 'lUpperArm', 'lForearm', 'lHand'],
    axisHints: ['X 前抬(-) / 后摆(+)', 'Y 外旋(+) / 内旋(-)', 'Z 旁开(+) / 内收(-)'],
  },
  {
    id: 'right-arm',
    label: '右臂 (右侧 -X)',
    joints: ['rShoulder', 'rUpperArm', 'rForearm', 'rHand'],
    axisHints: ['X 前抬(-) / 后摆(+)', 'Y 内旋(+) / 外旋(-)', 'Z 旁开(-) / 内收(+)'],
  },
  {
    id: 'left-leg',
    label: '左腿与左脚',
    joints: ['lThigh', 'lShin', 'lFoot'],
    axisHints: ['X 抬腿(-)/屈膝(+)/绷脚(+)', 'Y 外开(+) / 内扣(-)', 'Z 旁开(+) / 内收(-)'],
  },
  {
    id: 'right-leg',
    label: '右腿与右脚',
    joints: ['rThigh', 'rShin', 'rFoot'],
    axisHints: ['X 抬腿(-)/屈膝(+)/绷脚(+)', 'Y 外开(-) / 内扣(+)', 'Z 旁开(-) / 内收(+)'],
  },
];

const HAND_SHAPES: readonly HandShape[] = [
  'natural',
  'lanhuazhang',
  'lanhuazhi',
  'hukouzhang',
  'quan',
  'jianzhi',
  'kongque',
];

const CATEGORIES: readonly Motion['category'][] = [
  'position',
  'jixun',
  'shenyun',
  'hantang',
  'dunhuang',
  'folk',
  'warmup',
];

const METERS: readonly Meter[] = ['2/4', '3/4', '4/4', '6/8', '12/8'];

function fmtNum(n: number): number {
  const rounded = Math.round(n * 1000) / 1000;
  return rounded === 0 ? 0 : rounded;
}

function generateMotionTypeScript(m: Motion): string {
  const varName =
    m.id
      .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr: string) => chr.toUpperCase())
      .replace(/^[^a-zA-Z]+/, '') || 'customMotion';

  const keysLines = m.keys.map((k) => {
    const poseEntries = ALL_JOINTS.flatMap((j) => {
      const r = k.pose[j];
      if (!r || (Math.abs(r[0]) < 0.05 && Math.abs(r[1]) < 0.05 && Math.abs(r[2]) < 0.05)) {
        return [];
      }
      return [`        ${j}: [${fmtNum(r[0])}, ${fmtNum(r[1])}, ${fmtNum(r[2])}],`];
    });

    const parts: string[] = [`      t: ${fmtNum(k.t)},`];
    if (poseEntries.length === 0) {
      parts.push('      pose: {},');
    } else {
      parts.push(`      pose: {\n${poseEntries.join('\n')}\n      },`);
    }

    const pos = k.root?.pos;
    const rotY = k.root?.rotY ?? 0;
    const hasPos =
      pos && (Math.abs(pos[0]) > 0.0005 || Math.abs(pos[1]) > 0.0005 || Math.abs(pos[2]) > 0.0005);
    if (hasPos || Math.abs(rotY) > 0.05) {
      const rootParts: string[] = [];
      if (hasPos && pos) {
        rootParts.push(`pos: [${fmtNum(pos[0])}, ${fmtNum(pos[1])}, ${fmtNum(pos[2])}]`);
      }
      if (Math.abs(rotY) > 0.05) {
        rootParts.push(`rotY: ${fmtNum(rotY)}`);
      }
      parts.push(`      root: { ${rootParts.join(', ')} },`);
    }

    if (k.hands?.l || k.hands?.r) {
      const handParts: string[] = [];
      if (k.hands.l) handParts.push(`l: '${k.hands.l}'`);
      if (k.hands.r) handParts.push(`r: '${k.hands.r}'`);
      parts.push(`      hands: { ${handParts.join(', ')} },`);
    }
    if (k.gaze) {
      parts.push(`      gaze: ${JSON.stringify(k.gaze)},`);
    }
    if (k.ease) {
      parts.push(`      ease: '${k.ease}',`);
    }
    return `    {\n${parts.join('\n')}\n    },`;
  });

  const cuesLines = m.cues.map(
    (c) => `    { t: ${fmtNum(c.t)}, text: ${JSON.stringify(c.text)} },`,
  );

  const lines = [
    `import type { Motion } from '@/core/types';`,
    '',
    `export const ${varName}: Motion = {`,
    `  id: ${JSON.stringify(m.id)},`,
    `  name: ${JSON.stringify(m.name)},`,
    ...(m.pinyin ? [`  pinyin: ${JSON.stringify(m.pinyin)},`] : []),
    `  category: '${m.category}',`,
    ...(m.style ? [`  style: ${JSON.stringify(m.style)},`] : []),
    `  meter: '${m.meter}',`,
    `  bpm: ${fmtNum(m.bpm)},`,
    `  beats: ${fmtNum(m.beats)},`,
    `  loop: ${m.loop},`,
    `  mirrorable: ${m.mirrorable},`,
    ...(m.scoringJoints && m.scoringJoints.length > 0
      ? [`  scoringJoints: [${m.scoringJoints.map((j) => `'${j}'`).join(', ')}],`]
      : []),
    `  description: ${JSON.stringify(m.description)},`,
    `  cues: [`,
    ...cuesLines,
    `  ],`,
    `  keys: [`,
    ...keysLines,
    `  ],`,
    `};`,
  ];

  return lines.join('\n');
}

type InspectorTab = 'pose' | 'meta' | 'export';

export function MotionStudioPage(): ReactElement {
  const [searchParams] = useSearchParams();
  const initialQueryId = searchParams.get('motionId') ?? '';
  const allMotions = useMemo(() => Object.values(motions), []);

  const initialMotion = useMemo(() => {
    if (initialQueryId) {
      const found = getMotion(initialQueryId);
      if (found) return cloneMotion(found);
    }
    if (allMotions.length > 0) return cloneMotion(allMotions[0]);
    return cloneMotion(STUDIO_DEMO_MOTION);
  }, [initialQueryId, allMotions]);

  const [sourceId, setSourceId] = useState<string>(initialMotion.id);
  const [draft, setDraft] = useState<Motion>(initialMotion);
  const [selectedKeyIdx, setSelectedKeyIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [playhead, setPlayhead] = useState<number>(initialMotion.keys[0]?.t ?? 0);
  const [activeTab, setActiveTab] = useState<InspectorTab>('pose');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    torso: true,
    'left-arm': true,
    'right-arm': true,
    'left-leg': false,
    'right-leg': false,
  });
  const [copied, setCopied] = useState(false);

  const safeKeyIdx = Math.min(selectedKeyIdx, Math.max(0, draft.keys.length - 1));
  const currentKey: PoseKey | undefined = draft.keys[safeKeyIdx];

  const handleLoadSource = (id: string) => {
    let next: Motion;
    if (id === '__demo__') {
      next = cloneMotion(STUDIO_DEMO_MOTION);
    } else if (id === '__blank__') {
      next = {
        id: 'custom-motion',
        name: '新建动作',
        category: 'shenyun',
        meter: '4/4',
        bpm: 72,
        beats: 4,
        loop: true,
        mirrorable: true,
        description: '自定义中国舞动作描述',
        cues: [{ t: 0, text: '预备起势' }],
        keys: [
          { t: 0, pose: {}, root: { pos: [0, 0, 0], rotY: 0 }, hands: { l: 'natural', r: 'natural' }, ease: 'inOut' },
          { t: 2, pose: {}, root: { pos: [0, 0, 0], rotY: 0 }, ease: 'inOut' },
        ],
      };
    } else {
      const found = getMotion(id);
      next = found ? cloneMotion(found) : cloneMotion(STUDIO_DEMO_MOTION);
    }
    setSourceId(id);
    setDraft(next);
    setSelectedKeyIdx(0);
    setPlaying(false);
    setPlayhead(next.keys[0]?.t ?? 0);
  };

  const updateCurrentKey = (updater: (key: PoseKey) => PoseKey) => {
    setDraft((prev) => {
      const keys = prev.keys.map((k, i) => (i === safeKeyIdx ? updater(k) : k));
      return { ...prev, keys };
    });
  };

  const handleJointAxisChange = (joint: JointName, axis: 0 | 1 | 2, val: number) => {
    setPlaying(false);
    if (currentKey) setPlayhead(currentKey.t);
    updateCurrentKey((k) => {
      const prevRot = k.pose[joint] ?? [0, 0, 0];
      const nextRot: [number, number, number] = [prevRot[0], prevRot[1], prevRot[2]];
      nextRot[axis] = val;
      return {
        ...k,
        pose: { ...k.pose, [joint]: nextRot },
      };
    });
  };

  const handleResetJoint = (joint: JointName) => {
    updateCurrentKey((k) => {
      const nextPose = { ...k.pose };
      delete nextPose[joint];
      return { ...k, pose: nextPose };
    });
  };

  const handleRootPosChange = (axis: 0 | 1 | 2, val: number) => {
    setPlaying(false);
    if (currentKey) setPlayhead(currentKey.t);
    updateCurrentKey((k) => {
      const p = k.root?.pos ?? [0, 0, 0];
      const nextPos: [number, number, number] = [p[0], p[1], p[2]];
      nextPos[axis] = val;
      return {
        ...k,
        root: { ...k.root, pos: nextPos },
      };
    });
  };

  const handleRootRotYChange = (val: number) => {
    setPlaying(false);
    if (currentKey) setPlayhead(currentKey.t);
    updateCurrentKey((k) => ({
      ...k,
      root: { ...k.root, rotY: val },
    }));
  };

  const handleGroundFeet = () => {
    if (!currentKey) return;
    const groundedY = getGroundOffsetY(currentKey.pose, currentKey.root);
    handleRootPosChange(1, groundedY);
  };

  const handleMirrorKey = () => {
    updateCurrentKey((k) => {
      const root = {
        pos: k.root?.pos ? ([...k.root.pos] as [number, number, number]) : ([0, 0, 0] as [number, number, number]),
        rotY: k.root?.rotY ?? 0,
      };
      const mRoot = mirrorRoot(root);
      const mHands = k.hands
        ? mirrorHands({ l: k.hands.l ?? 'natural', r: k.hands.r ?? 'natural' })
        : undefined;
      return {
        ...k,
        pose: mirrorPose(k.pose),
        root: mRoot,
        hands: mHands,
      };
    });
  };

  const handleCopyLeftToRight = () => {
    updateCurrentKey((k) => {
      const nextPose: Pose = { ...k.pose };
      const pairs: Array<[JointName, JointName]> = [
        ['lShoulder', 'rShoulder'],
        ['lUpperArm', 'rUpperArm'],
        ['lForearm', 'rForearm'],
        ['lHand', 'rHand'],
        ['lThigh', 'rThigh'],
        ['lShin', 'rShin'],
        ['lFoot', 'rFoot'],
      ];
      for (const [l, r] of pairs) {
        const lr = k.pose[l];
        if (lr) {
          nextPose[r] = [lr[0], -lr[1], -lr[2]];
        } else {
          delete nextPose[r];
        }
      }
      return { ...k, pose: nextPose };
    });
  };

  const handleAddKeyframe = (duplicate: boolean) => {
    const base = duplicate && currentKey ? currentKey : undefined;
    const nextT = Math.min(
      draft.beats,
      Number(((currentKey?.t ?? 0) + 1).toFixed(2)),
    );
    const newKey: PoseKey = base
      ? {
          t: nextT,
          pose: Object.fromEntries(
            Object.entries(base.pose).map(([j, v]) => [j, v ? ([...v] as [number, number, number]) : undefined]),
          ) as Pose,
          root: base.root
            ? { pos: base.root.pos ? ([...base.root.pos] as [number, number, number]) : undefined, rotY: base.root.rotY }
            : undefined,
          hands: base.hands ? { ...base.hands } : undefined,
          gaze: base.gaze,
          ease: base.ease ?? 'inOut',
        }
      : { t: nextT, pose: {}, ease: 'inOut' };

    setDraft((prev) => {
      const nextKeys = [...prev.keys, newKey].sort((a, b) => a.t - b.t);
      const newIdx = nextKeys.indexOf(newKey);
      setSelectedKeyIdx(Math.max(0, newIdx));
      return { ...prev, keys: nextKeys };
    });
    setPlaying(false);
    setPlayhead(nextT);
  };

  const handleDeleteKeyframe = () => {
    if (draft.keys.length <= 1) return;
    setDraft((prev) => {
      const nextKeys = prev.keys.filter((_, i) => i !== safeKeyIdx);
      const nextIdx = Math.max(0, safeKeyIdx - 1);
      setSelectedKeyIdx(nextIdx);
      setPlayhead(nextKeys[nextIdx]?.t ?? 0);
      return { ...prev, keys: nextKeys };
    });
  };

  const tsCode = useMemo(() => generateMotionTypeScript(draft), [draft]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(tsCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in headless mode
    }
  };

  const currentFootOffsetDelta = useMemo(() => {
    if (!currentKey) return 0;
    const neededY = getGroundOffsetY(currentKey.pose, currentKey.root);
    const currentY = currentKey.root?.pos?.[1] ?? 0;
    return Number((currentY - neededY).toFixed(3));
  }, [currentKey]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 pb-24 sm:px-6 lg:py-6 lg:pb-10">
      {/* Studio Top Bar */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="seal" size="sm">
              工坊
            </Badge>
            <h1 className="font-serif text-xl font-bold text-ink sm:text-2xl">
              动作工作室 · Motion Studio
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            逐关节 Euler XYZ 调姿、关键帧编排、手型与 8 方位点预览及 TypeScript 代码一键导出
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="选择载入动作"
            value={sourceId}
            onChange={(e) => handleLoadSource(e.target.value)}
            className="min-h-10 max-w-[240px] rounded-xl border border-border bg-paper-elevated px-3 text-xs font-medium text-ink focus:border-vermilion"
          >
            <optgroup label="工作台模板">
              <option value="__demo__">内置示例：山膀按掌·身韵</option>
              <option value="__blank__">+ 新建空白动作模板</option>
            </optgroup>
            {allMotions.length > 0 && (
              <optgroup label={`已收录动作 (${allMotions.length})`}>
                {allMotions.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.id})
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          <Button
            variant="outline"
            size="sm"
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={() => handleLoadSource(sourceId)}
          >
            重置
          </Button>

          <Button
            variant="primary"
            size="sm"
            leftIcon={copied ? <Check className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
            onClick={() => {
              setActiveTab('export');
              void handleCopyCode();
            }}
          >
            {copied ? '已复制 TS' : '导出 TS'}
          </Button>

          {getMotion(draft.id) && (
            <Link to={`/motion/${encodeURIComponent(draft.id)}`}>
              <Button variant="ghost" size="sm">
                独立页预览
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left/Center: Live 3D Stage + Keyframe Timeline + 2D PoseFigure Diagnostics */}
        <div className="space-y-4 lg:col-span-7">
          <MotionPlayer
            motionId={draft.id}
            motion={draft}
            playing={playing}
            onPlayingChange={setPlaying}
            controlledTime={playing ? undefined : playhead}
            onBeatChange={(b) => setPlayhead(b)}
            showCompass
            showRibbons
          />

          {/* Keyframe Timeline Editor */}
          <Card>
            <CardContent className="p-3.5 sm:p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-serif text-sm font-semibold text-ink">关键帧时间轴</span>
                  <Badge variant="default" size="sm">
                    {draft.keys.length} 帧 · 共 {draft.beats} 拍
                  </Badge>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                    onClick={() => handleAddKeyframe(false)}
                  >
                    空帧
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Copy className="h-3.5 w-3.5" />}
                    onClick={() => handleAddKeyframe(true)}
                  >
                    复制帧
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={draft.keys.length <= 1}
                    onClick={handleDeleteKeyframe}
                    aria-label="删除当前关键帧"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-vermilion" />
                  </Button>
                </div>
              </div>

              {/* Keyframe Chips */}
              <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                {draft.keys.map((k, idx) => {
                  const selected = idx === safeKeyIdx;
                  return (
                    <button
                      key={`${k.t}-${idx}`}
                      type="button"
                      onClick={() => {
                        setSelectedKeyIdx(idx);
                        setPlaying(false);
                        setPlayhead(k.t);
                      }}
                      className={cn(
                        'flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-all cursor-pointer',
                        selected
                          ? 'border-vermilion bg-vermilion text-white shadow-xs'
                          : 'border-border bg-paper text-ink hover:border-ink/30',
                      )}
                    >
                      <span>#{idx + 1}</span>
                      <span className="font-mono">{k.t}拍</span>
                      <span className={cn('text-[10px]', selected ? 'text-white/80' : 'text-ink-faint')}>
                        {k.ease ?? 'inOut'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Keyframe Properties */}
              {currentKey && (
                <div className="mt-2 grid grid-cols-1 gap-2.5 border-t border-border pt-3 sm:grid-cols-3">
                  <label className="flex flex-col gap-1 text-xs text-ink-muted">
                    <span>拍数 (t: 0–{draft.beats})</span>
                    <input
                      type="number"
                      step={0.25}
                      min={0}
                      max={draft.beats}
                      value={currentKey.t}
                      onChange={(e) => {
                        const val = Math.max(0, Math.min(draft.beats, parseFloat(e.target.value) || 0));
                        updateCurrentKey((k) => ({ ...k, t: val }));
                        setPlayhead(val);
                      }}
                      className="min-h-9 rounded-lg border border-border bg-paper px-2.5 font-mono text-xs text-ink"
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-xs text-ink-muted">
                    <span>过渡缓动 (ease)</span>
                    <select
                      value={currentKey.ease ?? 'inOut'}
                      onChange={(e) =>
                        updateCurrentKey((k) => ({
                          ...k,
                          ease: e.target.value as PoseKey['ease'],
                        }))
                      }
                      className="min-h-9 rounded-lg border border-border bg-paper px-2.5 text-xs text-ink"
                    >
                      <option value="inOut">inOut（柔和起止）</option>
                      <option value="linear">linear（匀速过渡）</option>
                      <option value="hold">hold（定格保持）</option>
                    </select>
                  </label>

                  <label className="flex flex-col gap-1 text-xs text-ink-muted">
                    <span>眼神方向 (gaze)</span>
                    <input
                      type="text"
                      placeholder="例如：7点 / 手尖"
                      value={currentKey.gaze ?? ''}
                      onChange={(e) =>
                        updateCurrentKey((k) => ({
                          ...k,
                          gaze: e.target.value || undefined,
                        }))
                      }
                      className="min-h-9 rounded-lg border border-border bg-paper px-2.5 text-xs text-ink"
                    />
                  </label>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 2D PoseFigure Live Preview & Grounding Diagnostic */}
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 p-3.5 sm:p-4">
              <div className="flex items-center gap-3">
                <PoseFigure
                  motionId={draft.id}
                  motion={draft}
                  t={playhead}
                  view="front"
                  size={84}
                  showJoints
                />
                <PoseFigure
                  motionId={draft.id}
                  motion={draft}
                  t={playhead}
                  view="side"
                  size={84}
                  showJoints
                />
              </div>

              <div className="min-w-[180px] flex-1 space-y-1.5 text-xs">
                <p className="font-serif text-sm font-semibold text-ink">
                  2D 轮廓与落地自检（正/侧视）
                </p>
                <p className="text-ink-muted">
                  脚底距地偏差：
                  <span
                    className={cn(
                      'ml-1 font-mono font-semibold',
                      Math.abs(currentFootOffsetDelta) <= 0.02 ? 'text-jade' : 'text-vermilion',
                    )}
                  >
                    {currentFootOffsetDelta >= 0 ? '+' : ''}
                    {(currentFootOffsetDelta * 100).toFixed(1)} cm
                  </span>
                </p>
                <p className="text-[11px] text-ink-faint">
                  纯 SVG 投影与 3D 骨架共享同一套正向运动学，确保课程插图与 AI 评分完全一致。
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Inspector Panel (Pose Sliders / Metadata & Cues / TS Code Export) */}
        <div className="lg:col-span-5">
          <Card className="overflow-hidden">
            {/* Inspector Tab Switcher */}
            <div className="grid grid-cols-3 border-b border-border bg-paper-subtle/50 p-1">
              {(
                [
                  { id: 'pose', label: '关节姿态' },
                  { id: 'meta', label: '口令与属性' },
                  { id: 'export', label: '导出 TS' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'min-h-10 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                    activeTab === tab.id
                      ? 'bg-paper-elevated text-vermilion shadow-xs'
                      : 'text-ink-muted hover:text-ink',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="max-h-[760px] overflow-y-auto p-3.5 sm:p-4">
              {/* TAB 1: POSE INSPECTOR */}
              {activeTab === 'pose' && currentKey && (
                <div className="space-y-4">
                  {/* Quick Pose Action Row */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<ArrowDownToLine className="h-3.5 w-3.5" />}
                      onClick={handleGroundFeet}
                    >
                      自动落地
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<FlipHorizontal2 className="h-3.5 w-3.5" />}
                      onClick={handleMirrorKey}
                    >
                      镜像帧
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleCopyLeftToRight}>
                      左→右对称
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        updateCurrentKey((k) => ({
                          ...k,
                          pose: {},
                          root: { pos: [0, 0, 0], rotY: 0 },
                        }))
                      }
                    >
                      清零站立
                    </Button>
                  </div>

                  {/* Hand Shapes */}
                  <div className="rounded-xl border border-border bg-paper p-3">
                    <p className="mb-2 text-xs font-semibold text-ink">手型 (HandShape)</p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(['l', 'r'] as const).map((side) => (
                        <label key={side} className="flex flex-col gap-1 text-[11px] text-ink-muted">
                          <span>{side === 'l' ? '左手 (L)' : '右手 (R)'}</span>
                          <select
                            value={currentKey.hands?.[side] ?? 'natural'}
                            onChange={(e) => {
                              const hs = e.target.value as HandShape;
                              updateCurrentKey((k) => ({
                                ...k,
                                hands: { ...k.hands, [side]: hs },
                              }));
                            }}
                            className="min-h-9 rounded-lg border border-border bg-paper-elevated px-2 text-xs text-ink"
                          >
                            {HAND_SHAPES.map((hs) => (
                              <option key={hs} value={hs}>
                                {HAND_SHAPE_LABELS[hs]} ({hs})
                              </option>
                            ))}
                          </select>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Root Transform & 8 Direction Snaps */}
                  <div className="rounded-xl border border-border bg-paper p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-ink">根部位移与朝向 (root)</p>
                      <span className="font-mono text-[11px] text-ink-faint">
                        rotY: {Math.round(currentKey.root?.rotY ?? 0)}°
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {(['X 左右', 'Y 升降', 'Z 前后'] as const).map((lbl, axis) => {
                        const val = currentKey.root?.pos?.[axis as 0 | 1 | 2] ?? 0;
                        return (
                          <label key={lbl} className="flex flex-col gap-1 text-[11px] text-ink-muted">
                            <span className="flex justify-between">
                              <span>{lbl}</span>
                              <span className="font-mono">{val.toFixed(2)}m</span>
                            </span>
                            <input
                              type="range"
                              min={axis === 1 ? -0.6 : -1}
                              max={axis === 1 ? 0.6 : 1}
                              step={0.01}
                              value={val}
                              onChange={(e) =>
                                handleRootPosChange(axis as 0 | 1 | 2, parseFloat(e.target.value))
                              }
                              className="w-full accent-vermilion"
                            />
                          </label>
                        );
                      })}
                    </div>

                    <label className="flex flex-col gap-1 text-[11px] text-ink-muted">
                      <span className="flex justify-between">
                        <span>整体朝向 rotY（-右转 / +左转）</span>
                        <span className="font-mono">{Math.round(currentKey.root?.rotY ?? 0)}°</span>
                      </span>
                      <input
                        type="range"
                        min={-360}
                        max={360}
                        step={1}
                        value={currentKey.root?.rotY ?? 0}
                        onChange={(e) => handleRootRotYChange(parseFloat(e.target.value))}
                        className="w-full accent-vermilion"
                      />
                    </label>

                    {/* 8 方位点 Quick Snap */}
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {DIRECTION_POINTS.map((dp) => (
                        <button
                          key={dp.point}
                          type="button"
                          onClick={() => handleRootRotYChange(dp.rotY)}
                          className={cn(
                            'rounded-md border px-2 py-1 text-[10px] font-medium transition-colors cursor-pointer',
                            Math.round(currentKey.root?.rotY ?? 0) === dp.rotY
                              ? 'border-vermilion bg-vermilion-soft text-vermilion'
                              : 'border-border bg-paper-elevated text-ink-muted hover:text-ink',
                          )}
                        >
                          {dp.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Per-Joint Euler XYZ Accordions */}
                  {JOINT_GROUPS.map((group) => {
                    const isOpen = !!openGroups[group.id];
                    return (
                      <div key={group.id} className="rounded-xl border border-border bg-paper">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenGroups((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                          }
                          className="flex min-h-10 w-full items-center justify-between px-3 py-2 text-left text-xs font-semibold text-ink cursor-pointer"
                        >
                          <span>{group.label}</span>
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4 text-ink-muted" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-ink-muted" />
                          )}
                        </button>

                        {isOpen && (
                          <div className="space-y-3 border-t border-border p-3">
                            <p className="text-[10px] text-ink-faint leading-relaxed">
                              {group.axisHints.join(' · ')}
                            </p>
                            {group.joints.map((joint) => {
                              const rot = currentKey.pose[joint] ?? [0, 0, 0];
                              const nonZero =
                                Math.abs(rot[0]) > 0.1 ||
                                Math.abs(rot[1]) > 0.1 ||
                                Math.abs(rot[2]) > 0.1;

                              return (
                                <div
                                  key={joint}
                                  className={cn(
                                    'rounded-lg border p-2.5',
                                    nonZero
                                      ? 'border-indigo/30 bg-paper-elevated'
                                      : 'border-border/70 bg-paper-elevated/50',
                                  )}
                                >
                                  <div className="mb-1.5 flex items-center justify-between">
                                    <span className="text-xs font-medium text-ink">
                                      {JOINT_LABELS[joint]}{' '}
                                      <code className="text-[10px] text-ink-faint">{joint}</code>
                                    </span>
                                    {nonZero && (
                                      <button
                                        type="button"
                                        onClick={() => handleResetJoint(joint)}
                                        className="text-[10px] text-vermilion hover:underline cursor-pointer"
                                      >
                                        归零
                                      </button>
                                    )}
                                  </div>

                                  <div className="grid grid-cols-3 gap-2">
                                    {(['X', 'Y', 'Z'] as const).map((axisLabel, axisIdx) => (
                                      <label key={axisLabel} className="flex flex-col gap-0.5">
                                        <span className="flex justify-between font-mono text-[10px] text-ink-muted">
                                          <span>{axisLabel}</span>
                                          <span>{Math.round(rot[axisIdx as 0 | 1 | 2])}°</span>
                                        </span>
                                        <input
                                          type="range"
                                          min={-180}
                                          max={180}
                                          step={1}
                                          value={rot[axisIdx as 0 | 1 | 2]}
                                          onChange={(e) =>
                                            handleJointAxisChange(
                                              joint,
                                              axisIdx as 0 | 1 | 2,
                                              parseFloat(e.target.value),
                                            )
                                          }
                                          className="w-full accent-indigo"
                                        />
                                      </label>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 2: METADATA & CUES */}
              {activeTab === 'meta' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="flex flex-col gap-1 text-xs text-ink-muted">
                      <span>动作 ID</span>
                      <input
                        type="text"
                        value={draft.id}
                        onChange={(e) => setDraft((p) => ({ ...p, id: e.target.value }))}
                        className="min-h-9 rounded-lg border border-border bg-paper px-2.5 font-mono text-xs text-ink"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-ink-muted">
                      <span>中文名称</span>
                      <input
                        type="text"
                        value={draft.name}
                        onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                        className="min-h-9 rounded-lg border border-border bg-paper px-2.5 text-xs text-ink"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-ink-muted">
                      <span>分类</span>
                      <select
                        value={draft.category}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            category: e.target.value as Motion['category'],
                          }))
                        }
                        className="min-h-9 rounded-lg border border-border bg-paper px-2.5 text-xs text-ink"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-ink-muted">
                      <span>拍号 (meter)</span>
                      <select
                        value={draft.meter}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, meter: e.target.value as Meter }))
                        }
                        className="min-h-9 rounded-lg border border-border bg-paper px-2.5 text-xs text-ink"
                      >
                        {METERS.map((mt) => (
                          <option key={mt} value={mt}>
                            {mt}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-ink-muted">
                      <span>BPM</span>
                      <input
                        type="number"
                        min={30}
                        max={200}
                        value={draft.bpm}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, bpm: parseInt(e.target.value, 10) || 72 }))
                        }
                        className="min-h-9 rounded-lg border border-border bg-paper px-2.5 font-mono text-xs text-ink"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-ink-muted">
                      <span>总拍数 (beats)</span>
                      <input
                        type="number"
                        min={1}
                        max={64}
                        value={draft.beats}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, beats: parseInt(e.target.value, 10) || 4 }))
                        }
                        className="min-h-9 rounded-lg border border-border bg-paper px-2.5 font-mono text-xs text-ink"
                      />
                    </label>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-ink">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.loop}
                        onChange={(e) => setDraft((p) => ({ ...p, loop: e.target.checked }))}
                        className="accent-vermilion"
                      />
                      <span>循环播放 (loop)</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.mirrorable}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, mirrorable: e.target.checked }))
                        }
                        className="accent-vermilion"
                      />
                      <span>支持镜面 (mirrorable)</span>
                    </label>
                  </div>

                  <label className="flex flex-col gap-1 text-xs text-ink-muted">
                    <span>动作要领描述</span>
                    <textarea
                      rows={3}
                      value={draft.description}
                      onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
                      className="rounded-lg border border-border bg-paper p-2.5 text-xs text-ink"
                    />
                  </label>

                  {/* Cues List */}
                  <div className="space-y-2 border-t border-border pt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-ink">同步口令 (cues)</span>
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Plus className="h-3.5 w-3.5" />}
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            cues: [...p.cues, { t: Number(playhead.toFixed(1)), text: '新口令提示' }],
                          }))
                        }
                      >
                        添加口令
                      </Button>
                    </div>
                    {draft.cues.map((cue, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step={0.5}
                          min={0}
                          max={draft.beats}
                          value={cue.t}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 0;
                            setDraft((p) => ({
                              ...p,
                              cues: p.cues.map((c, i) => (i === idx ? { ...c, t: val } : c)),
                            }));
                          }}
                          className="min-h-9 w-16 rounded-lg border border-border bg-paper px-2 font-mono text-xs text-ink"
                        />
                        <input
                          type="text"
                          value={cue.text}
                          onChange={(e) => {
                            const text = e.target.value;
                            setDraft((p) => ({
                              ...p,
                              cues: p.cues.map((c, i) => (i === idx ? { ...c, text } : c)),
                            }));
                          }}
                          className="min-h-9 flex-1 rounded-lg border border-border bg-paper px-2.5 text-xs text-ink"
                        />
                        <button
                          type="button"
                          aria-label="删除口令"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              cues: p.cues.filter((_, i) => i !== idx),
                            }))
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-paper-subtle hover:text-vermilion cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: TYPESCRIPT CODE EXPORT */}
              {activeTab === 'export' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-ink-muted">
                      可直接粘贴至 <code className="rounded bg-paper-subtle px-1">src/content/motions/</code>
                    </p>
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      onClick={() => void handleCopyCode()}
                    >
                      {copied ? '已复制' : '一键复制'}
                    </Button>
                  </div>
                  <pre className="max-h-[580px] overflow-auto rounded-xl border border-border bg-paper p-3 font-mono text-[11px] leading-relaxed text-ink">
                    <code>{tsCode}</code>
                  </pre>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
