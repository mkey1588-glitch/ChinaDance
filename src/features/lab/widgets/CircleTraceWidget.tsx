import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactElement,
} from 'react';
import { CheckCircle2, Eraser, Eye, EyeOff, Sparkles } from 'lucide-react';
import { Badge, Button, cn } from '@/components/ui';
import { playToneCue } from '../audio/rhythmEngine';
import { ScoreBanner } from '../components/ScoreBanner';
import { WidgetShell } from '../components/WidgetShell';
import { useLabStore } from '../store';
import { scoreToStars, type WidgetRuntimeProps } from '../types';

export type CircleShapeId = 'pingyuan' | 'liyuan' | 'bazi';

export interface Point2D {
  x: number;
  y: number;
}

interface TracePoint extends Point2D {
  t: number;
}

export interface CircleEvaluation {
  score: number;
  accuracy: number;
  coverage: number;
  closure: number;
  smoothness: number;
  feedback: string;
}

interface CircleSpec {
  id: CircleShapeId;
  name: string;
  subtitle: string;
  examples: string;
  breathTip: string;
}

const CIRCLE_SPECS: CircleSpec[] = [
  {
    id: 'pingyuan',
    name: '平圆',
    subtitle: '水平面划圆',
    examples: '代表动作：云肩转腰、平圆晃手',
    breathTip: '以腰为轴，横向水平舒展，切忌上下颠簸。',
  },
  {
    id: 'liyuan',
    name: '立圆',
    subtitle: '垂直面划圆',
    examples: '代表动作：风火轮、双晃手',
    breathTip: '如竖立车轮在身前划过，上提吸气、下落呼气。',
  },
  {
    id: 'bazi',
    name: '8 字圆',
    subtitle: '立体 ∞ 交汇圆',
    examples: '代表动作：经典云手',
    breathTip: '中心交汇处柔韧穿绕，行云流水、终始往复。',
  },
];

const CANVAS_W = 420;
const CANVAS_H = 260;

/**
 * Parametric reference curve for the three classical Shenyun circles in canvas coordinates.
 */
export function sampleCircleCurve(
  shape: CircleShapeId,
  u: number,
  width = CANVAS_W,
  height = CANVAS_H,
): Point2D {
  const cx = width / 2;
  const cy = height / 2;
  const angle = u * Math.PI * 2;

  if (shape === 'pingyuan') {
    // Horizontal perspective ellipse (starts at right, sweeps counterclockwise/front)
    return {
      x: cx + Math.cos(angle) * (width * 0.36),
      y: cy + Math.sin(angle) * (height * 0.24),
    };
  }

  if (shape === 'liyuan') {
    // Vertical frontal wheel (starts at top, sweeps clockwise)
    const r = Math.min(width, height) * 0.37;
    return {
      x: cx + Math.sin(angle) * r,
      y: cy - Math.cos(angle) * r,
    };
  }

  // 'bazi': Horizontal figure-8 lemniscate (云手轨迹)
  const a = width * 0.38;
  const b = height * 0.34;
  return {
    x: cx + Math.sin(angle) * a,
    y: cy + Math.sin(angle * 2) * b * 0.68,
  };
}

export function getReferenceSamples(
  shape: CircleShapeId,
  count = 96,
  width = CANVAS_W,
  height = CANVAS_H,
): Point2D[] {
  const pts: Point2D[] = [];
  for (let i = 0; i < count; i++) {
    pts.push(sampleCircleCurve(shape, i / count, width, height));
  }
  return pts;
}

/**
 * Pure multi-dimensional evaluator for Shenyun circle tracing.
 * Exported for Vitest verification.
 */
export function evaluateCircleTrace(
  shape: CircleShapeId,
  drawn: Point2D[],
  width = CANVAS_W,
  height = CANVAS_H,
): CircleEvaluation {
  if (drawn.length < 12) {
    return {
      score: 15,
      accuracy: 15,
      coverage: 10,
      closure: 10,
      smoothness: 30,
      feedback: '笔迹过短，请沿虚线轨迹一气呵成完整画完一圈。',
    };
  }

  const ref = getReferenceSamples(shape, 96, width, height);
  const tolerance = Math.min(width, height) * 0.125; // ~32px on 420x260

  // 1. Accuracy: mean normalized distance from drawn points to nearest reference sample
  let totalDist = 0;
  const visitedBins = new Set<number>();
  const numBins = 24;

  for (const p of drawn) {
    let bestD = Infinity;
    let bestRefIdx = 0;
    for (let j = 0; j < ref.length; j++) {
      const d = Math.hypot(p.x - ref[j].x, p.y - ref[j].y);
      if (d < bestD) {
        bestD = d;
        bestRefIdx = j;
      }
    }
    totalDist += bestD;
    if (bestD <= tolerance * 1.45) {
      visitedBins.add(Math.floor((bestRefIdx / ref.length) * numBins));
    }
  }

  const meanDist = totalDist / drawn.length;
  const accuracy = Math.max(0, Math.min(100, Math.round(100 * Math.exp(-Math.pow(meanDist / tolerance, 1.55)))));

  // 2. Coverage: percentage of 24 segments covered
  const coverage = Math.round((visitedBins.size / numBins) * 100);

  // 3. Closure: start-to-end distance relative to scale
  const start = drawn[0];
  const end = drawn[drawn.length - 1];
  const gap = Math.hypot(end.x - start.x, end.y - start.y);
  const closure = Math.max(0, Math.min(100, Math.round(100 * Math.exp(-Math.pow(gap / (tolerance * 1.9), 1.4)))));

  // 4. Smoothness: resample stroke uniformly and measure turn-angle regularity
  const stepDist = 10;
  const resampled: Point2D[] = [drawn[0]];
  let accum = 0;
  for (let i = 1; i < drawn.length; i++) {
    const seg = Math.hypot(drawn[i].x - drawn[i - 1].x, drawn[i].y - drawn[i - 1].y);
    accum += seg;
    if (accum >= stepDist) {
      resampled.push(drawn[i]);
      accum = 0;
    }
  }

  let sharpTurnPenalty = 0;
  let angleCount = 0;
  for (let i = 1; i < resampled.length - 1; i++) {
    const v1x = resampled[i].x - resampled[i - 1].x;
    const v1y = resampled[i].y - resampled[i - 1].y;
    const v2x = resampled[i + 1].x - resampled[i].x;
    const v2y = resampled[i + 1].y - resampled[i].y;
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    if (len1 < 1e-3 || len2 < 1e-3) continue;
    const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (len1 * len2)));
    const turnRad = Math.acos(cos);
    if (turnRad > 0.55) {
      sharpTurnPenalty += turnRad - 0.55;
    }
    angleCount++;
  }
  const avgPenalty = angleCount > 0 ? sharpTurnPenalty / angleCount : 0;
  const smoothness = Math.max(
    20,
    Math.min(100, Math.round(100 - avgPenalty * 140)),
  );

  // Guard against short partial strokes inflating score
  const coverageGate = coverage < 45 ? coverage / 45 : 1;
  const rawComposite =
    accuracy * 0.45 + coverage * 0.25 + closure * 0.15 + smoothness * 0.15;
  const score = Math.max(0, Math.min(100, Math.round(rawComposite * coverageGate)));

  let feedback = '圆融连绵，起收自然！已很好地体会到身韵的曲线运行感。';
  if (coverage < 65) {
    feedback = '轨迹尚未完整走满一圈，请沿着引导珠画完完整闭环。';
  } else if (accuracy < 68) {
    feedback = '路线偏离标准圆弧较多，放慢手速紧贴虚线体会圆心牵引。';
  } else if (closure < 68) {
    feedback = '中段走势圆润，但收尾未回到起势点，“终始往复”需起收相接。';
  } else if (smoothness < 72) {
    feedback = '贴合不错，但转弯处略显生硬折角，配合呼吸让手腕更松弛圆滑。';
  }

  return { score, accuracy, coverage, closure, smoothness, feedback };
}

export function CircleTraceWidget({
  inline = false,
  config,
  onComplete,
}: WidgetRuntimeProps): ReactElement {
  const initialShape: CircleShapeId =
    config?.shape === 'liyuan' || config?.shape === 'bazi' ? config.shape : 'pingyuan';

  const [shape, setShape] = useState<CircleShapeId>(initialShape);
  const [showGuideBead, setShowGuideBead] = useState(true);
  const [isDrawing, setIsDrawing] = useState(false);
  const [evaluation, setEvaluation] = useState<
    (CircleEvaluation & { xpEarned: number; isNewBest: boolean }) | null
  >(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointsRef = useRef<TracePoint[]>([]);
  const rafRef = useRef<number | null>(null);
  const guidePhaseRef = useRef(0);

  const record = useLabStore((s) => s.records['circle-trace']);
  const recordResult = useLabStore((s) => s.recordResult);

  const spec = CIRCLE_SPECS.find((c) => c.id === shape) ?? CIRCLE_SPECS[0];

  const drawScene = useCallback(
    (phase: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== CANVAS_W * dpr || canvas.height !== CANVAS_H * dpr) {
        canvas.width = CANVAS_W * dpr;
        canvas.height = CANVAS_H * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      const isDark = document.documentElement.classList.contains('dark');
      const guideStroke = isDark ? 'rgba(242, 236, 225, 0.22)' : 'rgba(31, 31, 31, 0.18)';
      const gridStroke = isDark ? 'rgba(242, 236, 225, 0.06)' : 'rgba(31, 31, 31, 0.06)';
      const inkBase = isDark ? '242, 236, 225' : '31, 31, 31';
      const vermilion = isDark ? '#E5485D' : '#C8102E';
      const gold = isDark ? '#D4AE62' : '#B08A44';

      // Subtle center crosshairs
      ctx.strokeStyle = gridStroke;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(CANVAS_W / 2, 16);
      ctx.lineTo(CANVAS_W / 2, CANVAS_H - 16);
      ctx.moveTo(16, CANVAS_H / 2);
      ctx.lineTo(CANVAS_W - 16, CANVAS_H / 2);
      ctx.stroke();

      // Reference dashed track
      const refPts = getReferenceSamples(shape, 120, CANVAS_W, CANVAS_H);
      ctx.save();
      ctx.strokeStyle = guideStroke;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      refPts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = guideStroke;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      refPts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      // Start seal point ("起")
      const startPt = refPts[0];
      ctx.save();
      ctx.fillStyle = vermilion;
      ctx.beginPath();
      ctx.arc(startPt.x, startPt.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 10px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('起', startPt.x, startPt.y + 0.5);
      ctx.restore();

      // Animated guiding breath bead
      if (showGuideBead) {
        const beadPt = sampleCircleCurve(shape, phase % 1, CANVAS_W, CANVAS_H);
        ctx.save();
        ctx.fillStyle = gold;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(beadPt.x, beadPt.y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        ctx.arc(beadPt.x, beadPt.y, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // User ink-brush stroke (variable brush width based on speed)
      const stroke = pointsRef.current;
      if (stroke.length > 1) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < stroke.length; i++) {
          const p0 = stroke[i - 1];
          const p1 = stroke[i];
          const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
          const dt = Math.max(4, p1.t - p0.t);
          const speed = dist / dt; // px/ms
          const brushWidth = Math.max(3.2, Math.min(10.5, 9.5 - speed * 3.8));
          const alpha = Math.max(0.55, Math.min(0.95, 0.92 - speed * 0.15));

          // Soft ink wash under-stroke
          ctx.strokeStyle = `rgba(${inkBase}, ${alpha * 0.2})`;
          ctx.lineWidth = brushWidth + 5;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          // Core ink brush stroke
          ctx.strokeStyle = `rgba(${inkBase}, ${alpha})`;
          ctx.lineWidth = brushWidth;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }

      ctx.restore();
    },
    [shape, showGuideBead],
  );

  // Continuous animation loop for guide bead + stroke redraw
  useEffect(() => {
    let lastTime = performance.now();
    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      if (showGuideBead) {
        guidePhaseRef.current = (guidePhaseRef.current + dt * 0.22) % 1;
      }
      drawScene(guidePhaseRef.current);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [drawScene, showGuideBead]);

  const toCanvasPoint = (e: PointerEvent<HTMLCanvasElement>): TracePoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
      t: performance.now(),
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toCanvasPoint(e);
    if (!pt) return;
    pointsRef.current = [pt];
    setEvaluation(null);
    setIsDrawing(true);
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const pt = toCanvasPoint(e);
    if (!pt) return;
    const last = pointsRef.current[pointsRef.current.length - 1];
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 2.5) {
      pointsRef.current.push(pt);
    }
  };

  const finishStroke = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const result = evaluateCircleTrace(shape, pointsRef.current, CANVAS_W, CANVAS_H);
    const detailKey = result.score >= 70 ? shape : undefined;
    const { xpEarned, isNewBest } = recordResult('circle-trace', result.score, {
      detailKey,
    });
    if (result.score >= 75) {
      playToneCue('complete', 0.42);
    } else if (result.score >= 55) {
      playToneCue('good', 0.35);
    } else {
      playToneCue('miss', 0.25);
    }
    setEvaluation({ ...result, xpEarned, isNewBest });
    onComplete?.({
      widgetId: 'circle-trace',
      score: result.score,
      stars: scoreToStars(result.score),
      summary: `${spec.name}轨迹评分 ${result.score} 分`,
      detailKey,
    });
  };

  const handleClear = () => {
    pointsRef.current = [];
    setEvaluation(null);
  };

  const handleSwitchShape = (next: CircleShapeId) => {
    setShape(next);
    pointsRef.current = [];
    setEvaluation(null);
  };

  const completedCirclesCount = CIRCLE_SPECS.filter((c) => record?.details[c.id]).length;

  return (
    <WidgetShell
      widgetId="circle-trace"
      inline={inline}
      headerRight={
        <Badge variant="gold" size="md">
          三圆达标 {completedCirclesCount}/3
        </Badge>
      }
    >
      <div className="space-y-4">
        {/* Circle selector tabs */}
        <div className="grid grid-cols-3 gap-2">
          {CIRCLE_SPECS.map((item) => {
            const active = item.id === shape;
            const done = Boolean(record?.details[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSwitchShape(item.id)}
                className={cn(
                  'relative flex min-h-12 flex-col items-center justify-center rounded-xl border px-2 py-2 transition-all cursor-pointer',
                  active
                    ? 'border-vermilion bg-vermilion-soft/75 text-vermilion shadow-xs'
                    : 'border-border bg-paper-subtle/50 text-ink hover:border-ink/25',
                )}
              >
                <span className="font-serif text-sm font-semibold">{item.name}</span>
                <span className="text-[11px] text-ink-muted">{item.subtitle}</span>
                {done && (
                  <CheckCircle2
                    className="absolute top-1.5 right-1.5 h-3.5 w-3.5 text-jade"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Info & Canvas controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <div>
            <span className="font-medium text-ink">{spec.examples}</span>
            <span className="mx-1.5 text-border">|</span>
            <span>{spec.breathTip}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="md"
              onClick={() => setShowGuideBead((v) => !v)}
              leftIcon={
                showGuideBead ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />
              }
            >
              引导珠
            </Button>
            <Button
              variant="ghost"
              size="md"
              onClick={handleClear}
              leftIcon={<Eraser className="h-3.5 w-3.5" />}
            >
              重画
            </Button>
          </div>
        </div>

        {/* Ink Brush Tracing Canvas */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-paper shadow-inner">
          <canvas
            ref={canvasRef}
            style={{ touchAction: 'none' }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className="block aspect-[420/260] w-full cursor-crosshair select-none"
            aria-label={`${spec.name}轨迹描摹画布`}
          />
          {!isDrawing && pointsRef.current.length === 0 && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-border/80 bg-paper-elevated/90 px-3 py-1 text-[11px] text-ink-muted shadow-xs">
              <Sparkles className="mr-1 inline h-3 w-3 text-gold" aria-hidden="true" />
              从朱红「起」字出发，手指或鼠标一笔画完{spec.name}
            </div>
          )}
        </div>

        {/* Result Score Banner */}
        {evaluation && (
          <ScoreBanner
            score={evaluation.score}
            xpEarned={evaluation.xpEarned}
            isNewBest={evaluation.isNewBest}
            feedback={evaluation.feedback}
            onRetry={handleClear}
            retryLabel="再描一笔"
            metrics={[
              { label: '路线贴合', value: `${evaluation.accuracy}%` },
              { label: '完整覆盖', value: `${evaluation.coverage}%` },
              { label: '起收闭合', value: `${evaluation.closure}%` },
              { label: '圆润流畅', value: `${evaluation.smoothness}%` },
            ]}
          />
        )}
      </div>
    </WidgetShell>
  );
}
