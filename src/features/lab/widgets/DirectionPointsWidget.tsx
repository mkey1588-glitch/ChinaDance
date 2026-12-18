import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactElement,
} from 'react';
import { Compass, Eye, RotateCw, Target } from 'lucide-react';
import { Badge, Button, cn } from '@/components/ui';
import { playToneCue } from '../audio/rhythmEngine';
import { ScoreBanner } from '../components/ScoreBanner';
import { WidgetShell } from '../components/WidgetShell';
import { useLabStore } from '../store';
import { scoreToStars, type WidgetRuntimeProps } from '../types';

type Perspective = 'dancer' | 'audience';

interface DirectionPoint {
  point: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  name: string;
  angleDeg: number; // Clockwise from 1点 (正前 = 0°)
  danceUse: string;
  memoryTip: string;
}

/**
 * Authentic BDA Chinese dance 8 stage directions:
 * 1点 = front center (audience), ascending clockwise every 45°.
 */
export const STAGE_DIRECTIONS: DirectionPoint[] = [
  { point: 1, name: '正前方', angleDeg: 0, danceUse: '正对观众席：起势、正步站立、亮相定格。', memoryTip: '观众正中恒为 1 点，所有方位的零点基准。' },
  { point: 2, name: '右前方', angleDeg: 45, danceUse: '古典舞最常用斜向：上步看 2 点、云手亮相、子午相斜角。', memoryTip: '面向观众时的右前 45°（表盘 1:30 方向）。' },
  { point: 3, name: '正右方（右旁）', angleDeg: 90, danceUse: '侧身旁提、把杆单手扶把站位、平转行进方向。', memoryTip: '舞者正右侧 90°（表盘 3 点方向）。' },
  { point: 4, name: '右后方', angleDeg: 135, danceUse: '斜后撤步、转身回眸看 8 点时的身体背向基准。', memoryTip: '舞者右后斜角 135°（2 点的对称后角）。' },
  { point: 5, name: '正后方', angleDeg: 180, danceUse: '背对观众的背影亮相、向后台退步或转身起始位。', memoryTip: '与 1 点正相对（180° 背对观众）。' },
  { point: 6, name: '左后方', angleDeg: 225, danceUse: '左斜后行进、翻身收势或转身蓄势位。', memoryTip: '舞者左后斜角 225°（8 点的对称后角）。' },
  { point: 7, name: '正左方（左旁）', angleDeg: 270, danceUse: '左侧平转、把杆另一侧练习、左旁腰延伸。', memoryTip: '舞者正左侧 270°（表盘 9 点方向）。' },
  { point: 8, name: '左前方', angleDeg: 315, danceUse: '与 2 点对称的黄金斜向：左斜前出步、顺风旗亮相。', memoryTip: '舞者左前 45°（表盘 10:30 方向，紧邻 1 点左侧）。' },
];

interface DirectionPrompt {
  target: DirectionPoint['point'];
  prompt: string;
  hint: string;
}

function buildChallengePrompts(): DirectionPrompt[] {
  const pool: DirectionPrompt[] = [
    { target: 1, prompt: '转向 1 点方向（正对观众席）', hint: '1 点为观众正前方 0°' },
    { target: 2, prompt: '斜向亮相：转向 2 点方向', hint: '2 点为舞者右前 45°' },
    { target: 3, prompt: '侧身站位：转向 3 点方向', hint: '3 点为舞者正右侧 90°' },
    { target: 4, prompt: '右后斜退：转向 4 点方向', hint: '4 点为舞者右后 135°' },
    { target: 5, prompt: '背对观众：转向 5 点方向', hint: '5 点与 1 点正相对（180°）' },
    { target: 6, prompt: '左后斜角：转向 6 点方向', hint: '6 点为舞者左后 225°' },
    { target: 7, prompt: '左侧行进：转向 7 点方向', hint: '7 点为舞者正左侧 270°' },
    { target: 8, prompt: '左前亮相：转向 8 点方向', hint: '8 点为舞者左前 315°' },
  ];
  return pool.sort(() => Math.random() - 0.5);
}

/**
 * Compute screen angle (0° = top 12 o'clock, increasing clockwise)
 * for a given stage point under dancer or audience perspective.
 * Note: Rotating the stage 180° for audience view preserves clockwise 1->8
 * AND guarantees 2点/3点 remain the dancer's actual right side!
 */
function pointToScreenDeg(point: number, perspective: Perspective): number {
  const base = ((point - 1) * 45) % 360;
  return perspective === 'dancer' ? base : (base + 180) % 360;
}

function screenDegToPoint(screenDeg: number, perspective: Perspective): DirectionPoint['point'] {
  const normalized = ((screenDeg % 360) + 360) % 360;
  const adjusted = perspective === 'dancer' ? normalized : (normalized + 180) % 360;
  const idx = Math.round(adjusted / 45) % 8;
  return (idx + 1) as DirectionPoint['point'];
}

export function DirectionPointsWidget({
  inline = false,
  config,
  onComplete,
}: WidgetRuntimeProps): ReactElement {
  const initialPoint =
    typeof config?.initialPoint === 'number' &&
    config.initialPoint >= 1 &&
    config.initialPoint <= 8
      ? (Math.round(config.initialPoint) as DirectionPoint['point'])
      : 1;

  const [mode, setMode] = useState<'explore' | 'challenge'>(
    config?.mode === 'challenge' ? 'challenge' : 'explore',
  );
  const [perspective, setPerspective] = useState<Perspective>(
    config?.perspective === 'audience' ? 'audience' : 'dancer',
  );
  const [facingPoint, setFacingPoint] = useState<DirectionPoint['point']>(initialPoint);
  const [dragging, setDragging] = useState(false);

  // Challenge state
  const [prompts, setPrompts] = useState<DirectionPrompt[]>(() => buildChallengePrompts());
  const [roundIdx, setRoundIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [roundFeedback, setRoundFeedback] = useState<{
    correct: boolean;
    chosen: number;
    target: number;
  } | null>(null);
  const [challengeResult, setChallengeResult] = useState<{
    score: number;
    xpEarned: number;
    isNewBest: boolean;
    avgSec: number;
  } | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const challengeStartMsRef = useRef<number>(Date.now());
  const recordResult = useLabStore((s) => s.recordResult);

  const activeInfo = STAGE_DIRECTIONS[facingPoint - 1];
  const dancerScreenDeg = pointToScreenDeg(facingPoint, perspective);

  const submitAnswer = useCallback(
    (chosenPoint: DirectionPoint['point']) => {
      if (mode !== 'challenge' || roundFeedback !== null || challengeResult !== null) return;
      const currentPrompt = prompts[roundIdx];
      const isRight = chosenPoint === currentPrompt.target;
      const nextCorrect = correctCount + (isRight ? 1 : 0);

      setFacingPoint(chosenPoint);
      setRoundFeedback({
        correct: isRight,
        chosen: chosenPoint,
        target: currentPrompt.target,
      });

      if (isRight) {
        setCorrectCount(nextCorrect);
        playToneCue('perfect', 0.4);
      } else {
        playToneCue('miss', 0.32);
      }

      setTimeout(() => {
        if (roundIdx + 1 < prompts.length) {
          setRoundIdx((i) => i + 1);
          setRoundFeedback(null);
        } else {
          const elapsedSec = Math.max(2, (Date.now() - challengeStartMsRef.current) / 1000);
          const avgSec = Number((elapsedSec / prompts.length).toFixed(1));
          const accuracyScore = (nextCorrect / prompts.length) * 90;
          const speedBonus = avgSec <= 3.0 ? 10 : avgSec <= 5.0 ? 6 : 2;
          const finalScore = Math.min(100, Math.round(accuracyScore + (nextCorrect > 0 ? speedBonus : 0)));

          const { xpEarned, isNewBest } = recordResult('direction-points', finalScore);
          playToneCue('complete', 0.45);
          setChallengeResult({ score: finalScore, xpEarned, isNewBest, avgSec });
          onComplete?.({
            widgetId: 'direction-points',
            score: finalScore,
            stars: scoreToStars(finalScore),
            summary: `八个方位点口令挑战答对 ${nextCorrect}/${prompts.length}`,
          });
        }
      }, isRight ? 650 : 1200);
    },
    [challengeResult, correctCount, mode, onComplete, prompts, recordResult, roundFeedback, roundIdx],
  );

  const startChallenge = () => {
    setPrompts(buildChallengePrompts());
    setRoundIdx(0);
    setCorrectCount(0);
    setRoundFeedback(null);
    setChallengeResult(null);
    challengeStartMsRef.current = Date.now();
    setMode('challenge');
  };

  const handlePointClick = (pt: DirectionPoint['point']) => {
    if (mode === 'challenge') {
      submitAnswer(pt);
    } else {
      setFacingPoint(pt);
      playToneCue('good', 0.25);
    }
  };

  const angleFromPointer = (e: PointerEvent<SVGSVGElement>): DirectionPoint['point'] | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    if (Math.hypot(dx, dy) < 16) return null;
    // atan2 relative to 12 o'clock clockwise
    const rad = Math.atan2(dx, -dy);
    const deg = (rad * 180) / Math.PI;
    return screenDegToPoint(deg, perspective);
  };

  const handlePointerDown = (e: PointerEvent<SVGSVGElement>) => {
    // Ignore direct clicks on numbered point buttons (handled by onClick)
    if ((e.target as HTMLElement).closest('[data-point-node="true"]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    const pt = angleFromPointer(e);
    if (pt) setFacingPoint(pt);
  };

  const handlePointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    const pt = angleFromPointer(e);
    if (pt) setFacingPoint(pt);
  };

  const handlePointerUp = (e: PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    setDragging(false);
    const pt = angleFromPointer(e);
    if (pt) {
      if (mode === 'challenge') {
        submitAnswer(pt);
      } else {
        setFacingPoint(pt);
      }
    }
  };

  // Keyboard shortcuts: 1-8 keys and Left/Right arrows
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key >= '1' && e.key <= '8') {
        const pt = Number(e.key) as DirectionPoint['point'];
        if (mode === 'challenge') {
          submitAnswer(pt);
        } else {
          setFacingPoint(pt);
        }
      } else if (mode === 'explore' && e.key === 'ArrowRight') {
        setFacingPoint((p) => ((p % 8) + 1) as DirectionPoint['point']);
      } else if (mode === 'explore' && e.key === 'ArrowLeft') {
        setFacingPoint((p) => (((p + 6) % 8) + 1) as DirectionPoint['point']);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, submitAnswer]);

  return (
    <WidgetShell
      widgetId="direction-points"
      inline={inline}
      headerRight={
        <button
          type="button"
          onClick={() =>
            setPerspective((p) => (p === 'dancer' ? 'audience' : 'dancer'))
          }
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-paper-elevated px-3 text-xs font-medium text-ink transition-colors hover:border-indigo/50 cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5 text-indigo" aria-hidden="true" />
          {perspective === 'dancer' ? '舞者视角' : '观众视角'}
        </button>
      }
    >
      <div className="space-y-4">
        {/* Top controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl bg-paper-subtle p-1">
            <button
              type="button"
              onClick={() => {
                setMode('explore');
                setChallengeResult(null);
              }}
              className={cn(
                'min-h-11 rounded-lg px-3.5 text-xs font-medium transition-all cursor-pointer',
                mode === 'explore'
                  ? 'bg-paper-elevated text-vermilion shadow-xs'
                  : 'text-ink-muted hover:text-ink',
              )}
            >
              罗盘探索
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
              口令转向挑战
            </button>
          </div>

          <span className="text-xs text-ink-muted">
            顺时针 1→8 · 拖动旋转或按键盘 1–8
          </span>
        </div>

        {/* Challenge Prompt Banner */}
        {mode === 'challenge' && !challengeResult && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-vermilion/35 bg-vermilion-soft/55 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Target className="h-5 w-5 shrink-0 text-vermilion" aria-hidden="true" />
              <div>
                <div className="text-[11px] font-medium text-vermilion">
                  老师口令（第 {roundIdx + 1} / {prompts.length} 题）
                </div>
                <div className="font-serif text-base font-bold text-ink">
                  「{prompts[roundIdx].prompt}」
                </div>
              </div>
            </div>
            <Badge variant="gold" size="md">
              已对 {correctCount} 题
            </Badge>
          </div>
        )}

        {challengeResult ? (
          <ScoreBanner
            score={challengeResult.score}
            xpEarned={challengeResult.xpEarned}
            isNewBest={challengeResult.isNewBest}
            feedback={
              challengeResult.score >= 85
                ? '舞台八方定位精准敏锐！无论是面对镜子还是登台演出都能胸有成竹。'
                : '记住口诀：1 点永远面向观众，2 点右前、3 点正右，顺时针转满一圈回到 8 点左前。'
            }
            onRetry={startChallenge}
            metrics={[
              { label: '命中率', value: `${correctCount}/${prompts.length}` },
              { label: '平均用时', value: `${challengeResult.avgSec} 秒` },
              { label: '当前视角', value: perspective === 'dancer' ? '舞者视角' : '观众视角' },
            ]}
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-[minmax(280px,340px)_1fr] lg:items-center">
            {/* Interactive Stage Compass SVG */}
            <div className="flex flex-col items-center rounded-2xl border border-border bg-paper p-3">
              {/* Top audience marker (Dancer view) */}
              <div
                className={cn(
                  'mb-1 rounded-full px-3 py-0.5 text-[11px] font-medium tracking-wider',
                  perspective === 'dancer'
                    ? 'bg-vermilion-soft text-vermilion'
                    : 'bg-paper-subtle text-ink-faint',
                )}
              >
                {perspective === 'dancer' ? '▲ 观众席（1点正前） ▲' : '后台天幕（5点正后）'}
              </div>

              <svg
                ref={svgRef}
                viewBox="0 0 300 300"
                style={{ touchAction: 'none' }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={() => setDragging(false)}
                className="h-[272px] w-[272px] max-w-full cursor-grab active:cursor-grabbing select-none"
                role="application"
                aria-label="中国舞舞台八个方位点交互罗盘"
              >
                {/* Stage floor octagon & concentric rings */}
                <circle cx="150" cy="150" r="118" className="fill-paper-subtle/50 stroke-border" strokeWidth="1.5" />
                <circle cx="150" cy="150" r="82" fill="none" className="stroke-border" strokeDasharray="4 4" />
                <circle cx="150" cy="150" r="46" fill="none" className="stroke-border/60" />

                {/* 8 radial spokes */}
                {STAGE_DIRECTIONS.map((d) => {
                  const deg = pointToScreenDeg(d.point, perspective);
                  const rad = ((deg - 90) * Math.PI) / 180;
                  const x2 = 150 + Math.cos(rad) * 102;
                  const y2 = 150 + Math.sin(rad) * 102;
                  const isCurrent = d.point === facingPoint;
                  return (
                    <line
                      key={d.point}
                      x1="150"
                      y1="150"
                      x2={x2}
                      y2={y2}
                      className={cn(
                        isCurrent ? 'stroke-vermilion/60' : 'stroke-border/70',
                      )}
                      strokeWidth={isCurrent ? 2 : 1}
                    />
                  );
                })}

                {/* Rotatable Top-Down Dancer Silhouette + Gaze Cone */}
                <g
                  transform={`rotate(${dancerScreenDeg} 150 150)`}
                  className="transition-transform duration-200 ease-out"
                >
                  {/* Sightline cone */}
                  <path
                    d="M150 150 L124 64 A90 90 0 0 1 176 64 Z"
                    className="fill-vermilion/14"
                  />
                  {/* Facing arrow line */}
                  <line
                    x1="150"
                    y1="126"
                    x2="150"
                    y2="76"
                    className="stroke-vermilion"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <polygon points="150,66 144,78 156,78" className="fill-vermilion" />

                  {/* Dancer shoulders (left & right clear markers) */}
                  <ellipse
                    cx="150"
                    cy="152"
                    rx="28"
                    ry="11"
                    className="fill-indigo/85 stroke-paper-elevated"
                    strokeWidth="2"
                  />
                  {/* Head + nose pointing forward + traditional hair bun at back */}
                  <circle cx="150" cy="166" r="6" className="fill-ink" />
                  <circle
                    cx="150"
                    cy="150"
                    r="13"
                    className="fill-paper-elevated stroke-ink"
                    strokeWidth="2.2"
                  />
                  {/* Nose tip pointing to facing direction */}
                  <polygon points="150,133 145,141 155,141" className="fill-vermilion" />
                  {/* L / R subtle shoulder cues */}
                  <text x="128" y="155" textAnchor="middle" className="fill-white text-[9px] font-bold">
                    左
                  </text>
                  <text x="172" y="155" textAnchor="middle" className="fill-white text-[9px] font-bold">
                    右
                  </text>
                </g>

                {/* 8 Clickable Direction Point Nodes */}
                {STAGE_DIRECTIONS.map((d) => {
                  const deg = pointToScreenDeg(d.point, perspective);
                  const rad = ((deg - 90) * Math.PI) / 180;
                  const cx = 150 + Math.cos(rad) * 116;
                  const cy = 150 + Math.sin(rad) * 116;

                  const isCurrent = d.point === facingPoint;
                  const isFeedbackTarget = roundFeedback?.target === d.point;
                  const isFeedbackWrong =
                    roundFeedback && !roundFeedback.correct && roundFeedback.chosen === d.point;

                  const circleClass = isFeedbackTarget
                    ? 'fill-jade stroke-white'
                    : isFeedbackWrong
                      ? 'fill-red-600 stroke-white'
                      : isCurrent
                        ? 'fill-vermilion stroke-white'
                        : d.point === 1
                          ? 'fill-vermilion-soft stroke-vermilion'
                          : 'fill-paper-elevated stroke-ink/35 hover:stroke-vermilion';

                  const textClass =
                    isFeedbackTarget || isFeedbackWrong || isCurrent
                      ? 'fill-white'
                      : d.point === 1
                        ? 'fill-vermilion'
                        : 'fill-ink';

                  return (
                    <g
                      key={d.point}
                      data-point-node="true"
                      onClick={() => handlePointClick(d.point)}
                      className="cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-label={`${d.point}点 ${d.name}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handlePointClick(d.point);
                        }
                      }}
                    >
                      <circle cx={cx} cy={cy} r="20" className={cn('transition-colors', circleClass)} strokeWidth="2" />
                      <text
                        x={cx}
                        y={cy + 5}
                        textAnchor="middle"
                        className={cn('font-serif text-sm font-bold select-none', textClass)}
                      >
                        {d.point}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Bottom audience marker (Audience view) */}
              <div
                className={cn(
                  'mt-1 rounded-full px-3 py-0.5 text-[11px] font-medium tracking-wider',
                  perspective === 'audience'
                    ? 'bg-vermilion-soft text-vermilion'
                    : 'bg-paper-subtle text-ink-faint',
                )}
              >
                {perspective === 'audience' ? '▼ 观众席（1点正前） ▼' : '后台天幕（5点正后）'}
              </div>
            </div>

            {/* Right Information / Feedback Panel */}
            <div className="space-y-3">
              {mode === 'challenge' ? (
                <div className="space-y-3 rounded-2xl border border-border bg-paper-subtle/50 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Compass className="h-4 w-4 text-vermilion" aria-hidden="true" />
                    快速响应规则
                  </div>
                  <p className="text-sm leading-relaxed text-ink-muted">
                    直接点击罗盘上的数字点（或拖动中央舞者旋转到目标点后松手）。注意右上角可随时切换「舞者视角 / 观众视角」，无论视角如何，<strong>2 点永远在舞者的右前方</strong>！
                  </p>
                  {roundFeedback && (
                    <div
                      className={cn(
                        'rounded-xl border px-3.5 py-2.5 text-sm font-medium',
                        roundFeedback.correct
                          ? 'border-jade/40 bg-jade-soft text-jade'
                          : 'border-vermilion/40 bg-vermilion-soft text-vermilion',
                      )}
                    >
                      {roundFeedback.correct
                        ? `准确命中 ${roundFeedback.target} 点！`
                        : `你选了 ${roundFeedback.chosen} 点，正确应为 ${roundFeedback.target} 点（${STAGE_DIRECTIONS[roundFeedback.target - 1].name}）。`}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-border bg-paper-subtle/45 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="wy-seal h-10 w-10 rounded-xl text-lg font-bold">
                          {activeInfo.point}
                        </span>
                        <div>
                          <h4 className="font-serif text-lg font-semibold text-ink">
                            {activeInfo.point} 点 · {activeInfo.name}
                          </h4>
                          <p className="text-xs text-ink-muted">
                            相对 1 点顺时针旋转 {activeInfo.angleDeg}°
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setFacingPoint(((facingPoint % 8) + 1) as DirectionPoint['point'])
                        }
                        leftIcon={<RotateCw className="h-3.5 w-3.5" />}
                      >
                        顺时针 +45°
                      </Button>
                    </div>

                    <div className="mt-3 space-y-2 text-sm">
                      <div className="rounded-xl bg-paper-elevated p-3">
                        <div className="text-[11px] font-medium text-indigo">课堂与舞台应用</div>
                        <p className="mt-0.5 text-ink">{activeInfo.danceUse}</p>
                      </div>
                      <div className="rounded-xl bg-paper-elevated p-3">
                        <div className="text-[11px] font-medium text-gold">速记窍门</div>
                        <p className="mt-0.5 text-ink-muted">{activeInfo.memoryTip}</p>
                      </div>
                    </div>
                  </div>

                  {/* Quick 1-8 grid */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {STAGE_DIRECTIONS.map((d) => (
                      <button
                        key={d.point}
                        type="button"
                        onClick={() => handlePointClick(d.point)}
                        className={cn(
                          'min-h-11 rounded-xl border px-2 text-xs font-medium transition-colors cursor-pointer',
                          d.point === facingPoint
                            ? 'border-vermilion bg-vermilion text-white'
                            : 'border-border bg-paper-elevated text-ink-muted hover:text-ink',
                        )}
                      >
                        {d.point}点 {d.name.slice(0, 2)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </WidgetShell>
  );
}
