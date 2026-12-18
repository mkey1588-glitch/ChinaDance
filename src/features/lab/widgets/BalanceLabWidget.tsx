import {
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type ReactElement,
} from 'react';
import { AlertTriangle, CheckCircle2, Compass, RotateCcw, Scale } from 'lucide-react';
import { Badge, Button, cn } from '@/components/ui';
import { playToneCue } from '../audio/rhythmEngine';
import { ScoreBanner } from '../components/ScoreBanner';
import { WidgetShell } from '../components/WidgetShell';
import { useLabStore } from '../store';
import { scoreToStars, type WidgetRuntimeProps } from '../types';

export type StanceId =
  | 'zhengbu'
  | 'xiaobazi'
  | 'dingzi'
  | 'gongjian'
  | 'xubu'
  | 'tanhai';

interface FootSpec {
  cx: number;
  cy: number;
  rotDeg: number;
  weightBearing: boolean;
  label: string;
}

interface StanceSpec {
  id: StanceId;
  name: string;
  tag: string;
  description: string;
  goldenTip: string;
  /** Support polygon vertices in [0..260] x [0..240] SVG coords (top = front / +Z) */
  supportPoly: [number, number][];
  /** Ideal Center of Gravity in normalized [-100..100] coords (x: -left/+right, y: +front/-back) */
  ideal: { x: number; y: number };
  idealRadius: number; // in normalized units
  /** Starting common-error CoG for challenge mode */
  challengeStart: { x: number; y: number };
  challengeErrorHint: string;
  feet: { left: FootSpec; right: FootSpec };
}

const STANCES: StanceSpec[] = [
  {
    id: 'zhengbu',
    name: '正步',
    tag: '双脚并拢 · 窄支撑面',
    description: '双脚脚跟与脚掌并拢向前，支撑面左右最窄，需要收腹立腰夹臀保持垂直中轴。',
    goldenTip: '重心均匀落在两脚掌中心偏前，忌后坐压死脚跟。',
    supportPoly: [
      [106, 78],
      [154, 78],
      [152, 166],
      [108, 166],
    ],
    ideal: { x: 0, y: 8 },
    idealRadius: 20,
    challengeStart: { x: -34, y: -42 },
    challengeErrorHint: '常见错误：重心歪斜并后坐压脚跟，容易左右晃动。',
    feet: {
      left: { cx: 118, cy: 122, rotDeg: 0, weightBearing: true, label: '左' },
      right: { cx: 142, cy: 122, rotDeg: 0, weightBearing: true, label: '右' },
    },
  },
  {
    id: 'xiaobazi',
    name: '小八字步',
    tag: '成人最稳基础位',
    description: '双脚跟相靠、脚尖自然外开约 60°–90°，前端扇形拓宽了支撑面，兼具稳健与古典美感。',
    goldenTip: '重心垂直落于两脚掌连线正中，脚底三点（大趾根/小趾根/脚跟）均匀抓地，切忌倒脚。',
    supportPoly: [
      [88, 82],
      [172, 82],
      [150, 166],
      [110, 166],
    ],
    ideal: { x: 0, y: 12 },
    idealRadius: 24,
    challengeStart: { x: 46, y: -28 },
    challengeErrorHint: '常见错误：重心偏一侧压外缘导致“倒脚”。',
    feet: {
      left: { cx: 112, cy: 122, rotDeg: -28, weightBearing: true, label: '左' },
      right: { cx: 148, cy: 122, rotDeg: 28, weightBearing: true, label: '右' },
    },
  },
  {
    id: 'dingzi',
    name: '丁字步',
    tag: '古典身韵起范脚位',
    description: '前脚脚跟紧贴后脚脚心呈“丁”字形，兼具前后纵深与旋转启动的灵活性。',
    goldenTip: '重心落在前脚跟与后脚弓交汇处略偏后脚，利于随时上步或转身。',
    supportPoly: [
      [96, 66],
      [164, 66],
      [182, 164],
      [84, 164],
    ],
    ideal: { x: -4, y: -4 },
    idealRadius: 22,
    challengeStart: { x: 52, y: 45 },
    challengeErrorHint: '常见错误：重心全压在前脚尖，失去丁字步回旋余地。',
    feet: {
      left: { cx: 126, cy: 100, rotDeg: 18, weightBearing: true, label: '前' },
      right: { cx: 132, cy: 148, rotDeg: 78, weightBearing: true, label: '后' },
    },
  },
  {
    id: 'gongjian',
    name: '弓箭步',
    tag: '前后大跨距稳姿',
    description: '前腿弓步屈膝、后腿伸直斜蹬，前后支撑面极大，但左右宽度仍需稳控骨盆中正。',
    goldenTip: '重心约 60% 偏向前腿脚掌、40% 后腿蹬稳，前膝对准脚尖勿过度前冲。',
    supportPoly: [
      [82, 46],
      [136, 46],
      [184, 192],
      [122, 192],
    ],
    ideal: { x: -12, y: 24 },
    idealRadius: 24,
    challengeStart: { x: -30, y: 74 },
    challengeErrorHint: '常见错误：重心过度前冲超过前脚尖，膝关节承压过大！',
    feet: {
      left: { cx: 108, cy: 76, rotDeg: -8, weightBearing: true, label: '前弓' },
      right: { cx: 152, cy: 168, rotDeg: 38, weightBearing: true, label: '后箭' },
    },
  },
  {
    id: 'xubu',
    name: '虚步',
    tag: '后实前虚 · 轻灵藏势',
    description: '后腿主力半蹲承担绝大部分体重，前脚脚尖轻点地面仅作造型修饰，绝不可踩死前脚。',
    goldenTip: '将 85%–90% 重心牢牢安放在后支撑脚全脚掌，前脚随时能轻松抬起离地。',
    supportPoly: [
      [112, 128],
      [176, 128],
      [176, 196],
      [112, 196],
    ],
    ideal: { x: 16, y: -42 },
    idealRadius: 22,
    challengeStart: { x: -14, y: 38 },
    challengeErrorHint: '常见错误：重心往前倾把“虚脚”踩成了“实脚”！',
    feet: {
      left: { cx: 104, cy: 74, rotDeg: -16, weightBearing: false, label: '虚点' },
      right: { cx: 144, cy: 162, rotDeg: 26, weightBearing: true, label: '主力' },
    },
  },
  {
    id: 'tanhai',
    name: '探海',
    tag: '单腿主力 · 极窄支撑面',
    description: '后腿离地高抬，整个身体仅靠单一主力脚支撑，需借助上身前俯与后腿上抬达成前后杠杆平衡。',
    goldenTip: '重心必须精准投影在单主力脚掌心正中，微微收紧核心与脚底抓地力。',
    supportPoly: [
      [108, 86],
      [152, 86],
      [150, 158],
      [110, 158],
    ],
    ideal: { x: 0, y: 0 },
    idealRadius: 18,
    challengeStart: { x: 48, y: 44 },
    challengeErrorHint: '常见错误：抬腿时重心向旁侧漂移，单脚支撑立即失衡！',
    feet: {
      left: { cx: 130, cy: 122, rotDeg: -10, weightBearing: true, label: '主力' },
      right: { cx: 160, cy: 190, rotDeg: 18, weightBearing: false, label: '抬腿' },
    },
  },
];

function normToSvg(x: number, y: number): [number, number] {
  // Normalized x in [-100..100] -> [30..230]; y in [-100..100] (+front/up) -> [210..30]
  return [130 + x * 0.9, 120 - y * 0.9];
}

function svgToNorm(sx: number, sy: number): { x: number; y: number } {
  return {
    x: Math.max(-90, Math.min(90, Math.round((sx - 130) / 0.9))),
    y: Math.max(-90, Math.min(90, Math.round((120 - sy) / 0.9))),
  };
}

function pointInPolygon(px: number, py: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function BalanceLabWidget({
  inline = false,
  config,
  onComplete,
}: WidgetRuntimeProps): ReactElement {
  const initialStance = useMemo<StanceId>(() => {
    const req = config?.initialStance;
    if (typeof req === 'string' && STANCES.some((s) => s.id === req)) {
      return req as StanceId;
    }
    return 'xiaobazi';
  }, [config?.initialStance]);

  const [mode, setMode] = useState<'explore' | 'challenge'>(
    config?.mode === 'challenge' ? 'challenge' : 'explore',
  );
  const [stanceId, setStanceId] = useState<StanceId>(initialStance);
  const stance = STANCES.find((s) => s.id === stanceId) ?? STANCES[1];

  const [cog, setCog] = useState<{ x: number; y: number }>(() => stance.ideal);
  const [dragging, setDragging] = useState(false);

  // Challenge mode across all 6 stances
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [challengeScores, setChallengeScores] = useState<number[]>([]);
  const [challengeBanner, setChallengeBanner] = useState<{
    score: number;
    xpEarned: number;
    isNewBest: boolean;
  } | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const recordResult = useLabStore((s) => s.recordResult);

  const activeStance = mode === 'challenge' ? STANCES[challengeIdx] : stance;
  const [cogSx, cogSy] = normToSvg(cog.x, cog.y);
  const [idealSx, idealSy] = normToSvg(activeStance.ideal.x, activeStance.ideal.y);

  const inSupport = pointInPolygon(cogSx, cogSy, activeStance.supportPoly);
  const distToIdeal = Math.hypot(
    cog.x - activeStance.ideal.x,
    cog.y - activeStance.ideal.y,
  );
  const inGoldenZone = distToIdeal <= activeStance.idealRadius;

  const stabilityStatus: 'stable' | 'edge' | 'unstable' = inGoldenZone
    ? 'stable'
    : inSupport
      ? 'edge'
      : 'unstable';

  const directionalCue = useMemo(() => {
    if (inGoldenZone) return '重心稳居黄金稳定区！支撑稳健、脊柱中正。';
    const hints: string[] = [];
    const dx = cog.x - activeStance.ideal.x;
    const dy = cog.y - activeStance.ideal.y;
    if (dy > 16) hints.push('重心偏前，请向后微收胯部');
    else if (dy < -16) hints.push('重心偏后，请向前微送至前脚掌');
    if (dx > 16) hints.push('偏向右侧，向左微调归中');
    else if (dx < -16) hints.push('偏向左侧，向右微调归中');

    if (!inSupport) {
      return `失衡警告（投影落出支撑面）：${hints.join('，')}。`;
    }
    return `临界偏移：${hints.join('，')}。`;
  }, [activeStance.ideal.x, activeStance.ideal.y, cog.x, cog.y, inGoldenZone, inSupport]);

  const handleSelectStance = (id: StanceId) => {
    const next = STANCES.find((s) => s.id === id) ?? STANCES[0];
    setStanceId(id);
    setCog(next.ideal);
  };

  const startChallenge = () => {
    setMode('challenge');
    setChallengeIdx(0);
    setChallengeScores([]);
    setChallengeBanner(null);
    setCog(STANCES[0].challengeStart);
  };

  const handleLockChallenge = () => {
    // Score this stance 0..100 based on distance to ideal center
    const ratio = Math.max(0, 1 - distToIdeal / (activeStance.idealRadius * 2.6));
    const stanceScore = inGoldenZone
      ? Math.round(90 + (1 - distToIdeal / activeStance.idealRadius) * 10)
      : Math.round(ratio * 85);

    const nextScores = [...challengeScores, stanceScore];
    setChallengeScores(nextScores);
    playToneCue(inGoldenZone ? 'perfect' : inSupport ? 'good' : 'miss', 0.4);

    if (challengeIdx + 1 < STANCES.length) {
      const nextIdx = challengeIdx + 1;
      setChallengeIdx(nextIdx);
      setCog(STANCES[nextIdx].challengeStart);
      return;
    }

    const avgScore = Math.round(
      nextScores.reduce((a, b) => a + b, 0) / nextScores.length,
    );
    const { xpEarned, isNewBest } = recordResult('balance-lab', avgScore);
    playToneCue('complete', 0.45);
    setChallengeBanner({ score: avgScore, xpEarned, isNewBest });
    onComplete?.({
      widgetId: 'balance-lab',
      score: avgScore,
      stars: scoreToStars(avgScore),
      summary: `六大脚位找稳挑战均分 ${avgScore} 分`,
    });
  };

  const updateFromPointer = (e: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * 260;
    const sy = ((e.clientY - rect.top) / rect.height) * 240;
    setCog(svgToNorm(sx, sy));
  };

  const polyPoints = activeStance.supportPoly.map(([x, y]) => `${x},${y}`).join(' ');
  const tiltDeg = Math.max(-24, Math.min(24, (cog.x - activeStance.ideal.x) * 0.35));

  return (
    <WidgetShell
      widgetId="balance-lab"
      inline={inline}
      headerRight={
        <Badge
          variant={
            stabilityStatus === 'stable'
              ? 'jade'
              : stabilityStatus === 'edge'
                ? 'gold'
                : 'vermilion'
          }
          size="md"
        >
          {stabilityStatus === 'stable'
            ? '稳固居中'
            : stabilityStatus === 'edge'
              ? '边缘临界'
              : '失衡警告'}
        </Badge>
      }
    >
      <div className="space-y-4">
        {/* Mode switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl bg-paper-subtle p-1">
            <button
              type="button"
              onClick={() => {
                setMode('explore');
                setChallengeBanner(null);
                setCog(stance.ideal);
              }}
              className={cn(
                'min-h-11 rounded-lg px-3.5 text-xs font-medium transition-all cursor-pointer',
                mode === 'explore'
                  ? 'bg-paper-elevated text-vermilion shadow-xs'
                  : 'text-ink-muted hover:text-ink',
              )}
            >
              自由实验
            </button>
            <button
              type="button"
              onClick={startChallenge}
              className={cn(
                'min-h-11 rounded-lg px-3.5 text-xs font-medium transition-all cursor-pointer',
                mode === 'challenge'
                  ? 'bg-paper-elevated text-vermilion shadow-xs'
                  : 'text-ink-muted hover:text-ink',
              )}
            >
              六脚位找稳挑战
            </button>
          </div>

          <span className="text-xs text-ink-muted">
            直接拖动红点或调节滑块观察重心投影
          </span>
        </div>

        {/* Stance Selector (Explore) or Challenge Header */}
        {mode === 'explore' ? (
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {STANCES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectStance(s.id)}
                className={cn(
                  'min-h-11 rounded-xl border px-2 py-1.5 font-serif text-xs font-semibold transition-all cursor-pointer',
                  s.id === stanceId
                    ? 'border-vermilion bg-vermilion-soft/75 text-vermilion shadow-xs'
                    : 'border-border bg-paper-subtle/50 text-ink hover:border-ink/25',
                )}
              >
                {s.name}
              </button>
            ))}
          </div>
        ) : (
          !challengeBanner && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-vermilion/30 bg-vermilion-soft/45 px-4 py-3">
              <div>
                <div className="text-[11px] font-medium text-vermilion">
                  找稳挑战 · 第 {challengeIdx + 1} / {STANCES.length} 关：{activeStance.name}
                </div>
                <div className="text-sm font-medium text-ink">
                  {activeStance.challengeErrorHint}
                </div>
              </div>
              <Badge variant="gold" size="md">
                请移回金色稳定区
              </Badge>
            </div>
          )
        )}

        {challengeBanner ? (
          <ScoreBanner
            score={challengeBanner.score}
            xpEarned={challengeBanner.xpEarned}
            isNewBest={challengeBanner.isNewBest}
            feedback={
              challengeBanner.score >= 85
                ? '重心控制极其敏锐！已深刻理解从双脚小八字到单脚探海的支撑面变化规律。'
                : '记住核心原则：虚步把 90% 体重交给后支撑脚，探海把重心锁死在单脚掌心，再试一次稳上加稳！'
            }
            onRetry={startChallenge}
            metrics={[
              { label: '六关均分', value: `${challengeBanner.score} 分` },
              {
                label: '精准过关',
                value: `${challengeScores.filter((s) => s >= 85).length}/${STANCES.length}`,
              },
            ]}
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-[290px_1fr] lg:items-center">
            {/* Top-down Footprints & BoS Interactive Floor Map */}
            <div className="flex flex-col items-center rounded-2xl border border-border bg-paper p-3">
              <div className="mb-1 flex w-full items-center justify-between text-[11px] text-ink-muted">
                <span>▲ 脚尖前方</span>
                <span className="font-medium text-ink">{activeStance.name} · 顶视支撑面</span>
              </div>

              <svg
                ref={svgRef}
                viewBox="0 0 260 240"
                style={{ touchAction: 'none' }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDragging(true);
                  updateFromPointer(e);
                }}
                onPointerMove={(e) => {
                  if (dragging) updateFromPointer(e);
                }}
                onPointerUp={() => setDragging(false)}
                onPointerCancel={() => setDragging(false)}
                className="h-56 w-full max-w-[270px] cursor-grab active:cursor-grabbing select-none"
                role="application"
                aria-label={`${activeStance.name}足底支撑面与重心投影实验台`}
              >
                {/* Floor grid */}
                <line x1="130" y1="16" x2="130" y2="224" className="stroke-border" strokeDasharray="3 4" />
                <line x1="16" y1="120" x2="244" y2="120" className="stroke-border" strokeDasharray="3 4" />

                {/* Base of Support Polygon */}
                <polygon
                  points={polyPoints}
                  className={cn(
                    'transition-colors',
                    stabilityStatus === 'unstable'
                      ? 'fill-vermilion/12 stroke-vermilion/55'
                      : 'fill-jade/15 stroke-jade/65',
                  )}
                  strokeWidth="2"
                  strokeDasharray="5 4"
                />

                {/* Golden Ideal CoG Zone (Hidden slight hint in challenge? Show faint ring so user knows scale, or full in explore) */}
                <circle
                  cx={idealSx}
                  cy={idealSy}
                  r={activeStance.idealRadius * 0.9}
                  className={cn(
                    'fill-gold/18 stroke-gold',
                    mode === 'challenge' && 'opacity-45',
                  )}
                  strokeWidth="1.6"
                  strokeDasharray="3 3"
                />

                {/* Footprints */}
                {([activeStance.feet.left, activeStance.feet.right] as FootSpec[]).map((ft, idx) => (
                  <g
                    key={idx}
                    transform={`translate(${ft.cx}, ${ft.cy}) rotate(${ft.rotDeg})`}
                  >
                    <path
                      d="M-11 -26 C-12 -36 12 -36 11 -26 L9 14 C10 26 -10 26 -9 14 Z"
                      className={cn(
                        ft.weightBearing
                          ? 'fill-indigo/25 stroke-indigo'
                          : 'fill-paper-subtle/60 stroke-ink-faint',
                      )}
                      strokeWidth="2"
                      strokeDasharray={ft.weightBearing ? undefined : '4 3'}
                    />
                    <text
                      x="0"
                      y="3"
                      textAnchor="middle"
                      className={cn(
                        'text-[9px] font-bold select-none',
                        ft.weightBearing ? 'fill-indigo' : 'fill-ink-faint',
                      )}
                    >
                      {ft.label}
                    </text>
                  </g>
                ))}

                {/* Draggable Center of Gravity (CoG) Red Plumb Dot */}
                <g>
                  <circle
                    cx={cogSx}
                    cy={cogSy}
                    r="16"
                    className={cn(
                      stabilityStatus === 'stable'
                        ? 'fill-jade/25'
                        : stabilityStatus === 'edge'
                          ? 'fill-gold/30'
                          : 'fill-vermilion/30',
                    )}
                  />
                  <circle
                    cx={cogSx}
                    cy={cogSy}
                    r="8.5"
                    className={cn(
                      'stroke-white',
                      stabilityStatus === 'stable'
                        ? 'fill-jade'
                        : stabilityStatus === 'edge'
                          ? 'fill-gold'
                          : 'fill-vermilion',
                    )}
                    strokeWidth="2.2"
                  />
                  <text
                    x={cogSx}
                    y={cogSy - 13}
                    textAnchor="middle"
                    className="fill-ink text-[9px] font-semibold select-none"
                  >
                    重心
                  </text>
                </g>
              </svg>

              {/* Dynamic Posture Balance Tilt Indicator */}
              <div className="mt-1 flex w-full items-center justify-between rounded-xl bg-paper-subtle/75 px-3 py-1.5 text-[11px]">
                <span className="inline-flex items-center gap-1 text-ink-muted">
                  <Scale className="h-3.5 w-3.5 text-indigo" aria-hidden="true" />
                  躯干倾角预览
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block h-4 w-1 rounded-full bg-vermilion transition-transform duration-100"
                    style={{ transform: `rotate(${tiltDeg}deg)` }}
                  />
                  <span className="font-mono text-ink">
                    {Math.abs(Math.round(tiltDeg))}°{tiltDeg > 2 ? ' 右倾' : tiltDeg < -2 ? ' 左倾' : ' 中正'}
                  </span>
                </div>
              </div>
            </div>

            {/* Sliders + Biomechanics Explanation */}
            <div className="space-y-3">
              <div className="rounded-2xl border border-border bg-paper-subtle/45 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Compass className="h-4 w-4 text-vermilion" aria-hidden="true" />
                    <h4 className="font-serif text-base font-semibold text-ink">
                      {activeStance.name}
                    </h4>
                  </div>
                  <Badge variant="outline">{activeStance.tag}</Badge>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                  {activeStance.description}
                </p>
                <p className="mt-1.5 text-xs font-medium text-ink">
                  要领：{activeStance.goldenTip}
                </p>
              </div>

              {/* Interactive Weight-Shift Sliders */}
              <div className="space-y-2.5 rounded-2xl border border-border bg-paper-elevated p-3.5">
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-medium text-ink">左右重心移动</span>
                    <span className="text-ink-muted">
                      {cog.x === 0 ? '居中' : cog.x < 0 ? `偏左 ${Math.abs(cog.x)}%` : `偏右 ${cog.x}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-80}
                    max={80}
                    value={cog.x}
                    onChange={(e) => setCog((c) => ({ ...c, x: Number(e.target.value) }))}
                    aria-label="左右重心移动"
                    className="h-2.5 w-full accent-vermilion cursor-pointer"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-medium text-ink">前后重心移动</span>
                    <span className="text-ink-muted">
                      {cog.y === 0 ? '居中' : cog.y > 0 ? `偏前 ${cog.y}%` : `偏后 ${Math.abs(cog.y)}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-80}
                    max={80}
                    value={cog.y}
                    onChange={(e) => setCog((c) => ({ ...c, y: Number(e.target.value) }))}
                    aria-label="前后重心移动"
                    className="h-2.5 w-full accent-indigo cursor-pointer"
                  />
                </div>
              </div>

              {/* Real-time biomechanical status banner */}
              <div
                className={cn(
                  'flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed',
                  stabilityStatus === 'stable'
                    ? 'border-jade/35 bg-jade-soft/60 text-jade'
                    : stabilityStatus === 'edge'
                      ? 'border-gold/40 bg-gold-soft/60 text-gold'
                      : 'border-vermilion/40 bg-vermilion-soft/60 text-vermilion',
                )}
              >
                {stabilityStatus === 'stable' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{directionalCue}</span>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                {mode === 'challenge' ? (
                  <Button variant="primary" size="md" onClick={handleLockChallenge}>
                    锁定当前重心（{challengeIdx + 1}/{STANCES.length}）
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCog(activeStance.ideal)}
                    leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                  >
                    一键归回最佳重心
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </WidgetShell>
  );
}
