import { useMemo, useState, type ReactElement } from 'react';
import { Link, useParams } from 'react-router';
import {
  ArrowLeft,
  Camera,
  Hand,
  Music,
  Sliders,
  Sparkles,
  Target,
} from 'lucide-react';
import type { HandShape, Motion } from '@/core/types';
import { getMotion, motions } from '@/content/motions';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, cn } from '@/components/ui';
import {
  HAND_SHAPE_LABELS,
  JOINT_LABELS,
  getActiveCue,
} from './kinematics';
import { STUDIO_DEMO_MOTION } from './demoMotion';
import { MotionPlayer } from './MotionPlayer';
import { PoseFigure } from './PoseFigure';

const CATEGORY_LABELS: Record<Motion['category'], string> = {
  position: '基础手脚位',
  jixun: '古典舞基训',
  shenyun: '古典舞身韵',
  hantang: '汉唐古典舞',
  dunhuang: '敦煌舞',
  folk: '民族民间舞',
  warmup: '科学热身',
};

export function MotionViewerPage(): ReactElement {
  const { motionId = '' } = useParams<{ motionId: string }>();
  const motion =
    getMotion(motionId) ??
    (motionId === STUDIO_DEMO_MOTION.id ? STUDIO_DEMO_MOTION : undefined);
  const allMotions = useMemo(() => Object.values(motions), []);

  const [currentBeat, setCurrentBeat] = useState(0);
  const [seekTo, setSeekTo] = useState<{ beat: number; seq: number } | undefined>(undefined);
  const [playing, setPlaying] = useState(true);

  const handleJumpToBeat = (beat: number, pause = false) => {
    setSeekTo((prev) => ({ beat, seq: (prev?.seq ?? 0) + 1 }));
    setCurrentBeat(beat);
    if (pause) setPlaying(false);
  };

  const usedHandShapes = useMemo(() => {
    if (!motion) return [] as HandShape[];
    const set = new Set<HandShape>();
    for (const k of motion.keys) {
      if (k.hands?.l) set.add(k.hands.l);
      if (k.hands?.r) set.add(k.hands.r);
    }
    if (set.size === 0) set.add('natural');
    return Array.from(set);
  }, [motion]);

  const relatedMotions = useMemo(() => {
    if (!motion) return allMotions.slice(0, 8);
    const sameCat = allMotions.filter((m) => m.category === motion.category && m.id !== motion.id);
    if (sameCat.length >= 6) return sameCat.slice(0, 8);
    const others = allMotions.filter((m) => m.category !== motion.category && m.id !== motion.id);
    return [...sameCat, ...others].slice(0, 8);
  }, [motion, allMotions]);

  if (!motion) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Link
          to="/learn"
          className="mb-5 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          返回学习中心
        </Link>

        <Card className="p-6 text-center sm:p-10">
          <div className="wy-seal mx-auto mb-4 h-12 w-12 rounded-xl text-lg font-bold">舞</div>
          <h1 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            未找到动作示范「{motionId || '未知'}」
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
            该动作编号暂未注册。您可以前往动作工坊自定义编排，或从下方已收录动作中选择查看。
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link to="/dev/motion-studio">
              <Button variant="primary" leftIcon={<Sliders className="h-4 w-4" />}>
                打开动作工坊 (Motion Studio)
              </Button>
            </Link>
            <Link to="/learn">
              <Button variant="outline">浏览全部课程</Button>
            </Link>
          </div>

          {allMotions.length > 0 && (
            <div className="mt-8 border-t border-border pt-6 text-left">
              <h2 className="mb-3 font-serif text-sm font-semibold text-ink">已收录 3D 动作示例</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {allMotions.slice(0, 8).map((m) => (
                  <Link
                    key={m.id}
                    to={`/motion/${m.id}`}
                    className="group flex flex-col items-center rounded-xl border border-border bg-paper p-3 transition-colors hover:border-vermilion/40"
                  >
                    <PoseFigure motionId={m.id} motion={m} size={88} />
                    <span className="mt-2 font-serif text-xs font-medium text-ink group-hover:text-vermilion">
                      {m.name}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    );
  }

  const activeCue = getActiveCue(motion, currentBeat);

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 pb-24 sm:px-6 lg:py-8 lg:pb-12">
      {/* Top Breadcrumb & Quick Actions */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/learn"
          className="inline-flex min-h-10 items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回课程学习</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/dev/motion-studio?motionId=${encodeURIComponent(motion.id)}`}>
            <Button variant="outline" size="sm" leftIcon={<Sliders className="h-3.5 w-3.5" />}>
              动作工坊调试
            </Button>
          </Link>
          <Link to={`/coach/session/${encodeURIComponent(motion.id)}?mode=follow`}>
            <Button variant="primary" size="sm" leftIcon={<Camera className="h-3.5 w-3.5" />}>
              开始 AI 陪练
            </Button>
          </Link>
        </div>
      </div>

      {/* Title Banner */}
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="seal" size="md">
              {CATEGORY_LABELS[motion.category]}
            </Badge>
            {motion.style && (
              <Badge variant="indigo" size="md">
                {motion.style}
              </Badge>
            )}
            <Badge variant="outline" size="md">
              <Music className="h-3 w-3" />
              {motion.meter} · {motion.bpm} BPM · {motion.beats} 拍
            </Badge>
          </div>
          <h1 className="mt-2 font-serif text-2xl font-bold tracking-wide text-ink sm:text-3xl">
            {motion.name}
            {motion.pinyin && (
              <span className="ml-2.5 font-sans text-sm font-normal tracking-normal text-ink-faint sm:text-base">
                {motion.pinyin}
              </span>
            )}
          </h1>
        </div>
      </div>

      {/* Main Split: 3D Interactive Stage + Synchronized Breakdown */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: 3D MotionPlayer + Keyframe Snapshots */}
        <div className="space-y-4 lg:col-span-8">
          <MotionPlayer
            motionId={motion.id}
            motion={motion}
            playing={playing}
            onPlayingChange={setPlaying}
            seekTo={seekTo}
            onBeatChange={setCurrentBeat}
            showCompass
          />

          {/* Keyframe 2D Ink-Wash Strip (Pure SVG PoseFigure, click to jump) */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-vermilion" />
                <span>动作关键帧定格（点击跳转对应拍）</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
                {motion.keys.map((key, idx) => {
                  const isNear = Math.abs(currentBeat - key.t) < 0.35;
                  return (
                    <button
                      key={`${key.t}-${idx}`}
                      type="button"
                      onClick={() => handleJumpToBeat(key.t, true)}
                      className={cn(
                        'flex shrink-0 flex-col items-center rounded-xl border p-2.5 text-center transition-all cursor-pointer',
                        isNear
                          ? 'border-vermilion bg-vermilion-soft/40 shadow-xs'
                          : 'border-border bg-paper hover:border-ink/30',
                      )}
                    >
                      <PoseFigure
                        motionId={motion.id}
                        motion={motion}
                        t={key.t}
                        size={92}
                        highlightJoints={motion.scoringJoints}
                      />
                      <span className="mt-1.5 font-mono text-[11px] font-semibold text-ink">
                        第 {key.t} 拍
                      </span>
                      {key.gaze && (
                        <span className="mt-0.5 max-w-[92px] truncate text-[10px] text-ink-muted">
                          眼：{key.gaze}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Description, Clickable Cues, Hand Shapes & Focus Joints */}
        <div className="space-y-4 lg:col-span-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">动作要领</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-ink-muted">{motion.description}</p>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <Hand className="h-3.5 w-3.5 text-indigo" />
                  <span>手型：</span>
                </div>
                {usedHandShapes.map((hs) => (
                  <Badge key={hs} variant="gold" size="sm">
                    {HAND_SHAPE_LABELS[hs]}
                  </Badge>
                ))}
              </div>

              {motion.scoringJoints && motion.scoringJoints.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                    <Target className="h-3.5 w-3.5 text-vermilion" />
                    <span>重点部位：</span>
                  </div>
                  {motion.scoringJoints.map((j) => (
                    <Badge key={j} variant="vermilion" size="sm">
                      {JOINT_LABELS[j]}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Synchronized 口令 / Cues */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">同步口令与节奏提示</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {motion.cues.length === 0 ? (
                <p className="text-xs text-ink-muted">暂无分段口令提示。</p>
              ) : (
                motion.cues.map((cue, idx) => {
                  const isActive = activeCue?.index === idx;
                  return (
                    <button
                      key={`${cue.t}-${idx}`}
                      type="button"
                      onClick={() => handleJumpToBeat(cue.t, false)}
                      className={cn(
                        'flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer',
                        isActive
                          ? 'border-vermilion/60 bg-vermilion-soft/50 text-ink shadow-xs'
                          : 'border-border bg-paper/70 text-ink-muted hover:border-ink/25 hover:text-ink',
                      )}
                    >
                      <span
                        className={cn(
                          'mt-0.5 shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold',
                          isActive
                            ? 'bg-vermilion text-white'
                            : 'bg-paper-subtle text-ink-muted',
                        )}
                      >
                        {cue.t}拍
                      </span>
                      <span className="text-sm leading-snug">{cue.text}</span>
                    </button>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Related Motions Browser */}
      {relatedMotions.length > 0 && (
        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-ink">更多 3D 动作示范</h2>
            <span className="text-xs text-ink-faint">共收录 {allMotions.length} 个动作</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-4">
            {relatedMotions.map((m) => (
              <Link
                key={m.id}
                to={`/motion/${m.id}`}
                className="group flex items-center gap-3 rounded-2xl border border-border bg-paper-elevated p-2.5 transition-all hover:border-vermilion/40 hover:shadow-xs"
              >
                <PoseFigure motionId={m.id} motion={m} size={64} className="shrink-0" />
                <div className="min-w-0">
                  <p className="truncate font-serif text-sm font-semibold text-ink group-hover:text-vermilion">
                    {m.name}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                    {CATEGORY_LABELS[m.category]}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-ink-faint">
                    {m.meter} · {m.bpm} BPM
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
