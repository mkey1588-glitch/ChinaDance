import { useMemo, useState, type ReactElement } from 'react';
import { CheckCircle2, HelpCircle, Sparkles } from 'lucide-react';
import type { HandShape } from '@/core/types';
import { Badge, Button, cn } from '@/components/ui';
import { playToneCue } from '../audio/rhythmEngine';
import { ScoreBanner } from '../components/ScoreBanner';
import { WidgetShell } from '../components/WidgetShell';
import { useLabStore } from '../store';
import { scoreToStars, type WidgetRuntimeProps } from '../types';

type LabHandId = Exclude<HandShape, 'natural'>;

interface HandHotspot {
  id: string;
  x: number;
  y: number;
  part: string;
  detail: string;
}

interface HandShapeSpec {
  id: LabHandId;
  name: string;
  pinyin: string;
  styleTag: string;
  essence: string;
  cue: string;
  commonError: string;
  quizHint: string;
  hotspots: HandHotspot[];
}

const HAND_SHAPES: HandShapeSpec[] = [
  {
    id: 'lanhuazhang',
    name: '兰花掌',
    pinyin: 'Lán Huā Zhǎng',
    styleTag: '古典舞 · 女性常用',
    essence: '大拇指与中指微贴相靠，虎口自然合拢；力贯中指，其余三指舒展微翘，掌心微成浅涡。',
    cue: '中指领劲、虎口微合、指尖含蓄上翘',
    commonError: '切忌五指僵硬叉开成“鸡爪”，或拇指死压掌心导致手掌塌陷。',
    quizHint: '女性古典身韵最核心手型：大拇指轻贴中指第一指节，虎口自然合拢，温婉柔美。',
    hotspots: [
      { id: 'mid', x: 118, y: 52, part: '中指（核心发力点）', detail: '意识集中在中指根与指节，微微下沉再带动其余手指舒展。' },
      { id: 'thumb', x: 96, y: 120, part: '拇指与虎口', detail: '大拇指松弛内扣轻靠中指指根，虎口自然收拢呈优雅弧线。' },
      { id: 'tips', x: 152, y: 74, part: '食指 / 无名指 / 小指', detail: '依次错落自然伸展，指尖轻盈上翘，切忌笔直绷僵。' },
    ],
  },
  {
    id: 'lanhuazhi',
    name: '兰花指',
    pinyin: 'Lán Huā Zhǐ',
    styleTag: '古典舞 · 精细点缀',
    essence: '大拇指与中指指腹轻搭成“O”形环，食指单独挺拔微翘，无名指与小指自然依附翘起。',
    cue: '拇中轻捻成环、食指单翘点睛',
    commonError: '忌拇指和中指死死掐紧发白，或无名指小指死蜷进掌心。',
    quizHint: '大拇指与中指指尖轻捻成环，食指单独优雅扬起，多用于眼神点缀与细腻抒情。',
    hotspots: [
      { id: 'ring', x: 108, y: 112, part: '拇指与中指相搭', detail: '两指指肚轻柔接触形成圆润“O”形空环，留出呼吸感。' },
      { id: 'index', x: 84, y: 48, part: '食指单翘', detail: '食指向上轻扬延伸，常用来引带视线、点指眉眼与空间。' },
      { id: 'pinky', x: 154, y: 82, part: '无名指与小指', detail: '顺中指趋势错落展开微翘，形成层叠花瓣般的轮廓。' },
    ],
  },
  {
    id: 'hukouzhang',
    name: '虎口掌',
    pinyin: 'Hǔ Kǒu Zhǎng',
    styleTag: '古典舞 · 男性常用',
    essence: '虎口大方撑开，其余四指自然并拢、掌心微含浅涡，力贯指尖与掌缘，舒展刚劲。',
    cue: '虎口打开、四指并拢、力贯掌尖',
    commonError: '忌四指分开漏缝，或虎口夹紧显得小气拘谨。',
    quizHint: '男性古典舞代表手型：虎口大方张开，其余四指紧密并拢微翘，体现阳刚开阔气魄。',
    hotspots: [
      { id: 'web', x: 74, y: 118, part: '虎口撑开', detail: '大拇指与食指之间大方拉开饱满弧度，展现开阔气度。' },
      { id: 'four', x: 126, y: 58, part: '四指并拢', detail: '食、中、无名、小指紧密贴合不留指缝，指尖微向上翘。' },
      { id: 'wrist', x: 116, y: 174, part: '沉腕立掌', detail: '手腕具备柔韧折腕力，发力由小臂贯通至掌心与指尖。' },
    ],
  },
  {
    id: 'quan',
    name: '拳（实/空心拳）',
    pinyin: 'Quán',
    styleTag: '古典基训 · 提襟 / 托按',
    essence: '四指并拢自然卷曲握于掌心，大拇指轻压中指第二指节，掌心留微缝、手腕微扣不僵。',
    cue: '四指齐卷、拇压中节、松而不懈',
    commonError: '忌把拳头攥死发抖，或大拇指翘起、藏进四指内部。',
    quizHint: '古典舞“提襟”手位常用：四指自然并卷，拇指轻扣中指二节，手腕微扣而有韧劲。',
    hotspots: [
      { id: 'curl', x: 118, y: 98, part: '四指齐卷', detail: '四指整齐并拢卷入掌心，保持内含空隙，切忌死攥成铁拳。' },
      { id: 'thumb', x: 96, y: 122, part: '拇指轻扣', detail: '拇指自然横扣在食指与中指第二指节外侧，线条利落。' },
      { id: 'wrist', x: 118, y: 168, part: '微扣手腕', detail: '提襟位时手腕微扣，拳眼朝内斜上，沉肩坠肘。' },
    ],
  },
  {
    id: 'jianzhi',
    name: '剑指',
    pinyin: 'Jiàn Zhǐ',
    styleTag: '古典剑舞 · 戏曲渊源',
    essence: '食指与中指并拢挺直，力贯指尖；大拇指轻压无名指与小指指节，折腕亮剑，英武果断。',
    cue: '双指如剑、拇扣二指、气贯指端',
    commonError: '忌食中二指分叉成“剪刀手”，或无名指小指散开不收拢。',
    quizHint: '源自中国戏曲与武术：食指与中指紧密并拢挺直如剑锋，常用于英武亮相与剑舞。',
    hotspots: [
      { id: 'blade', x: 105, y: 44, part: '食中双指并拢', detail: '食指与中指紧密并拢向上挺直，似剑锋利落有延伸感。' },
      { id: 'lock', x: 128, y: 124, part: '拇扣无名/小指', detail: '大拇指轻扣住蜷曲的无名指与小指指节，收束干净。' },
      { id: 'wrist', x: 115, y: 170, part: '折腕发力', detail: '配合折腕与眼神定向，形成干脆果决的视觉焦点。' },
    ],
  },
  {
    id: 'kongque',
    name: '孔雀手',
    pinyin: 'Kǒng Què Shǒu',
    styleTag: '傣族舞 · 标志手型',
    essence: '大拇指与食指指尖相抵向前延伸仿孔雀喙，中、无名、小指呈扇形舒展上翘如孔雀冠羽。',
    cue: '拇食相抵成喙、三指开扇似冠',
    commonError: '忌三指并死不动或手腕僵直，失去孔雀灵动轻盈的弯折线条。',
    quizHint: '傣族舞标志性手型：大拇指与食指指尖轻合前伸，其余三指呈扇形优雅舒展如羽冠。',
    hotspots: [
      { id: 'beak', x: 74, y: 102, part: '拇食相抵（雀喙）', detail: '大拇指与食指指尖轻触前探，勾勒孔雀秀美的头部轮廓。' },
      { id: 'crest', x: 146, y: 60, part: '三指扇形舒展（冠羽）', detail: '中指、无名指、小指如折扇张开上翘，指尖灵动有弹性。' },
      { id: 'neck', x: 112, y: 172, part: '柔腕折颈', detail: '手腕大幅度柔韧下压或上折，呼应傣族“三道弯”曲线。' },
    ],
  },
];

function HandIllustration({
  shape,
  activeHotspotId,
  showHotspots,
  onSelectHotspot,
}: {
  shape: LabHandId;
  activeHotspotId?: string;
  showHotspots: boolean;
  onSelectHotspot?: (id: string) => void;
}): ReactElement {
  const spec = HAND_SHAPES.find((h) => h.id === shape) ?? HAND_SHAPES[0];

  return (
    <svg
      viewBox="0 0 220 210"
      className="h-52 w-full max-w-[260px] select-none"
      role="img"
      aria-label={showHotspots ? `${spec.name}手型图解` : '待辨识手型示意图'}
    >
      {/* Subtle ink wash halo */}
      <circle cx="112" cy="108" r="82" className="fill-paper-subtle/90" />
      <circle
        cx="112"
        cy="108"
        r="76"
        fill="none"
        className="stroke-border"
        strokeDasharray="3 4"
      />

      {/* Hand artwork per shape */}
      <g
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-ink fill-paper-elevated"
        strokeWidth="2.6"
      >
        {shape === 'lanhuazhang' && (
          <>
            {/* Wrist & Palm */}
            <path d="M98 190 C96 164 88 148 86 126 C85 104 96 92 116 92 C136 92 150 104 148 128 C146 150 136 166 134 190" />
            {/* Index finger */}
            <path d="M94 102 C88 76 86 58 92 44 C96 36 104 42 104 54 L106 94" />
            {/* Middle finger (slightly forward & leading) */}
            <path d="M108 94 C110 64 114 42 120 34 C126 32 128 42 126 60 L123 94" className="stroke-vermilion/85" />
            {/* Ring finger */}
            <path d="M124 96 C132 68 142 52 148 48 C154 48 153 58 146 76 L138 102" />
            {/* Pinky */}
            <path d="M138 106 C150 86 162 74 168 74 C172 76 169 86 158 102 L146 120" />
            {/* Thumb tucked gently toward middle finger base */}
            <path d="M86 136 C74 128 74 114 88 112 C98 111 106 116 106 122 C106 128 96 132 88 130" />
            {/* Palm hollow arc */}
            <path d="M104 134 Q118 142 132 132" fill="none" strokeWidth="1.6" className="stroke-ink-faint" />
          </>
        )}

        {shape === 'lanhuazhi' && (
          <>
            {/* Wrist & Palm */}
            <path d="M98 190 C96 164 90 148 88 126 C88 104 102 94 120 96 C138 98 150 112 146 136 C142 156 136 168 134 190" />
            {/* Index finger gracefully raised alone */}
            <path d="M92 104 C82 78 76 54 82 38 C86 30 94 36 96 52 L104 96" className="stroke-vermilion/85" />
            {/* Ring & Pinky curving outward delicately */}
            <path d="M128 100 C140 78 152 66 158 64 C164 64 162 74 152 90 L140 108" />
            <path d="M140 112 C154 96 166 86 172 88 C175 91 170 100 158 114 L145 128" />
            {/* Middle finger + Thumb forming delicate O-ring */}
            <path d="M112 96 C122 96 126 108 118 116 C112 122 102 120 98 114" fill="none" />
            <path d="M88 134 C82 122 86 110 98 108 C108 107 114 114 110 122 C106 128 96 128 90 124" />
            <circle cx="106" cy="113" r="6" fill="none" strokeWidth="1.8" className="stroke-vermilion" />
          </>
        )}

        {shape === 'hukouzhang' && (
          <>
            {/* Wrist & broad palm */}
            <path d="M98 190 C98 164 92 146 92 126 C92 106 104 96 126 96 C146 96 156 108 154 130 C152 152 140 166 138 190" />
            {/* Four fingers tightly together */}
            <path d="M96 104 L98 46 C99 38 107 38 108 46 L108 96" />
            <path d="M108 96 L112 38 C113 31 122 31 123 39 L121 96" />
            <path d="M121 96 L126 42 C127 35 136 36 136 44 L134 98" />
            <path d="M134 98 L142 58 C144 51 152 53 151 61 L147 108" />
            {/* Wide open Hukou (Thumb extended outward) */}
            <path d="M92 142 C72 136 56 122 50 108 C47 100 55 95 62 101 C72 110 82 118 93 120" className="stroke-vermilion/85" />
            {/* Hukou openness arc cue */}
            <path d="M68 106 Q80 98 92 106" fill="none" strokeWidth="1.8" strokeDasharray="3 3" className="stroke-vermilion" />
          </>
        )}

        {shape === 'quan' && (
          <>
            {/* Wrist & compact fist */}
            <path d="M100 190 L100 156 C86 150 82 134 84 114 C86 92 100 84 122 84 C144 84 156 96 156 116 C156 138 148 152 136 158 L136 190" />
            {/* Four curled fingers */}
            <rect x="92" y="88" width="14" height="30" rx="7" />
            <rect x="106" y="85" width="15" height="33" rx="7" />
            <rect x="121" y="87" width="15" height="32" rx="7" />
            <rect x="136" y="92" width="14" height="28" rx="7" />
            {/* Thumb neatly resting across index/middle second knuckle */}
            <path d="M84 130 C84 116 96 112 114 114 C124 115 128 122 122 128 C114 134 96 134 86 132 Z" className="stroke-vermilion/85" />
          </>
        )}

        {shape === 'jianzhi' && (
          <>
            {/* Wrist & Palm */}
            <path d="M98 190 L98 156 C86 146 84 126 88 108 C92 98 106 96 124 98 C144 100 154 114 150 136 C146 154 136 162 134 190" />
            {/* Sword blade: Index + Middle straight & tightly joined */}
            <path d="M94 102 L94 34 C94 26 104 26 105 34 L106 98" className="stroke-vermilion/85" />
            <path d="M106 98 L107 30 C108 22 118 22 119 30 L119 100" className="stroke-vermilion/85" />
            {/* Ring & Pinky folded neatly */}
            <rect x="121" y="100" width="14" height="28" rx="6" />
            <rect x="135" y="106" width="13" height="25" rx="6" />
            {/* Thumb pressing down on ring/pinky */}
            <path d="M90 130 C98 118 118 114 134 118 C142 120 142 130 132 134 C118 138 100 136 90 132 Z" />
          </>
        )}

        {shape === 'kongque' && (
          <>
            {/* Graceful bent Dai wrist */}
            <path d="M102 194 C104 172 112 162 114 146 C116 134 126 124 136 116" fill="none" />
            <path d="M130 194 C132 174 142 158 144 140 C146 122 134 104 114 102 C96 100 84 112 88 128 C92 140 106 146 114 148" />
            {/* Peacock beak: Thumb & Index tips meeting forward-left */}
            <path d="M106 104 C90 92 72 90 58 98 C66 104 82 106 96 110" className="stroke-vermilion/85" />
            <path d="M94 130 C78 122 66 112 58 100 C68 104 82 110 98 118" className="stroke-vermilion/85" />
            {/* Three fanned crest fingers */}
            <path d="M116 102 C116 74 122 50 130 38 C136 36 138 46 134 64 L128 104" />
            <path d="M128 104 C138 78 150 58 160 52 C166 52 165 62 156 80 L138 110" />
            <path d="M138 112 C154 92 168 78 178 78 C182 80 178 90 166 104 L144 124" />
          </>
        )}
      </g>

      {/* Interactive anatomical hotspot pins (Explore mode) */}
      {showHotspots &&
        spec.hotspots.map((spot, idx) => {
          const isActive = activeHotspotId === spot.id;
          return (
            <g
              key={spot.id}
              onClick={() => onSelectHotspot?.(spot.id)}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label={spot.part}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectHotspot?.(spot.id);
                }
              }}
            >
              {isActive && (
                <circle
                  cx={spot.x}
                  cy={spot.y}
                  r="16"
                  className="fill-vermilion/20 stroke-vermilion/50"
                  strokeWidth="1.5"
                />
              )}
              <circle
                cx={spot.x}
                cy={spot.y}
                r="11"
                className={cn(
                  'transition-all',
                  isActive
                    ? 'fill-vermilion stroke-paper-elevated'
                    : 'fill-paper-elevated stroke-vermilion hover:fill-vermilion-soft',
                )}
                strokeWidth="2"
              />
              <text
                x={spot.x}
                y={spot.y + 4}
                textAnchor="middle"
                className={cn(
                  'text-[11px] font-bold select-none',
                  isActive ? 'fill-white' : 'fill-vermilion',
                )}
              >
                {idx + 1}
              </text>
            </g>
          );
        })}
    </svg>
  );
}

interface QuizQuestion {
  target: HandShapeSpec;
  options: HandShapeSpec[];
}

function buildQuizDeck(): QuizQuestion[] {
  const shuffled = [...HAND_SHAPES].sort(() => Math.random() - 0.5);
  return shuffled.map((target) => {
    const distractors = HAND_SHAPES.filter((h) => h.id !== target.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const options = [target, ...distractors].sort(() => Math.random() - 0.5);
    return { target, options };
  });
}

export function HandShapeWidget({
  inline = false,
  config,
  onComplete,
}: WidgetRuntimeProps): ReactElement {
  const initialHand = useMemo<LabHandId>(() => {
    const requested = config?.initialHand;
    if (typeof requested === 'string' && HAND_SHAPES.some((h) => h.id === requested)) {
      return requested as LabHandId;
    }
    return 'lanhuazhang';
  }, [config?.initialHand]);

  const [mode, setMode] = useState<'explore' | 'quiz'>(
    config?.mode === 'quiz' ? 'quiz' : 'explore',
  );
  const [selectedId, setSelectedId] = useState<LabHandId>(initialHand);
  const [activeHotspotId, setActiveHotspotId] = useState<string>(
    HAND_SHAPES.find((h) => h.id === initialHand)?.hotspots[0].id ?? 'mid',
  );

  // Quiz state
  const [deck, setDeck] = useState<QuizQuestion[]>(() => buildQuizDeck());
  const [qIndex, setQIndex] = useState(0);
  const [pickedId, setPickedId] = useState<LabHandId | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [quizResult, setQuizResult] = useState<{
    score: number;
    xpEarned: number;
    isNewBest: boolean;
  } | null>(null);

  const record = useLabStore((s) => s.records['hand-shape']);
  const markDetail = useLabStore((s) => s.markDetail);
  const recordResult = useLabStore((s) => s.recordResult);

  const currentSpec = HAND_SHAPES.find((h) => h.id === selectedId) ?? HAND_SHAPES[0];
  const currentHotspot =
    currentSpec.hotspots.find((s) => s.id === activeHotspotId) ?? currentSpec.hotspots[0];

  const exploredCount = HAND_SHAPES.filter((h) => record?.details[h.id]).length;

  const handleSelectHand = (id: LabHandId) => {
    setSelectedId(id);
    const spec = HAND_SHAPES.find((h) => h.id === id);
    if (spec) setActiveHotspotId(spec.hotspots[0].id);
    markDetail('hand-shape', id);
  };

  const startQuiz = () => {
    setDeck(buildQuizDeck());
    setQIndex(0);
    setPickedId(null);
    setCorrectCount(0);
    setQuizResult(null);
    setMode('quiz');
  };

  const handlePickOption = (optionId: LabHandId) => {
    if (pickedId !== null) return;
    setPickedId(optionId);
    const currentQ = deck[qIndex];
    const isRight = optionId === currentQ.target.id;
    if (isRight) {
      setCorrectCount((c) => c + 1);
      playToneCue('perfect', 0.4);
    } else {
      playToneCue('miss', 0.35);
    }
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 < deck.length) {
      setQIndex((i) => i + 1);
      setPickedId(null);
      return;
    }
    const finalScore = Math.round((correctCount / deck.length) * 100);
    const { xpEarned, isNewBest } = recordResult('hand-shape', finalScore);
    playToneCue('complete', 0.45);
    setQuizResult({ score: finalScore, xpEarned, isNewBest });
    onComplete?.({
      widgetId: 'hand-shape',
      score: finalScore,
      stars: scoreToStars(finalScore),
      summary: `手型速辨答对 ${correctCount}/${deck.length} 题`,
    });
  };

  return (
    <WidgetShell
      widgetId="hand-shape"
      inline={inline}
      headerRight={
        <Badge variant="indigo" size="md">
          已探索 {Math.max(exploredCount, 1)}/6
        </Badge>
      }
    >
      <div className="space-y-4">
        {/* Mode switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl bg-paper-subtle p-1">
            <button
              type="button"
              onClick={() => setMode('explore')}
              className={cn(
                'min-h-11 rounded-lg px-3.5 text-xs font-medium transition-all cursor-pointer',
                mode === 'explore'
                  ? 'bg-paper-elevated text-vermilion shadow-xs'
                  : 'text-ink-muted hover:text-ink',
              )}
            >
              图解解剖
            </button>
            <button
              type="button"
              onClick={startQuiz}
              className={cn(
                'min-h-11 rounded-lg px-3.5 text-xs font-medium transition-all cursor-pointer',
                mode === 'quiz'
                  ? 'bg-paper-elevated text-vermilion shadow-xs'
                  : 'text-ink-muted hover:text-ink',
              )}
            >
              速辨挑战（6 题）
            </button>
          </div>

          {mode === 'explore' && (
            <span className="text-xs text-ink-muted">点击图中数字热区查看指节发力</span>
          )}
        </div>

        {mode === 'explore' ? (
          <>
            {/* 6 Hand Shape selector chips */}
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {HAND_SHAPES.map((hand) => {
                const active = hand.id === selectedId;
                const seen = Boolean(record?.details[hand.id]);
                return (
                  <button
                    key={hand.id}
                    type="button"
                    onClick={() => handleSelectHand(hand.id)}
                    className={cn(
                      'relative flex min-h-11 flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-all cursor-pointer',
                      active
                        ? 'border-vermilion bg-vermilion-soft/75 text-vermilion shadow-xs'
                        : 'border-border bg-paper-subtle/50 text-ink hover:border-ink/25',
                    )}
                  >
                    <span className="font-serif text-sm font-semibold">{hand.name.replace('（实/空心拳）', '')}</span>
                    {seen && (
                      <CheckCircle2
                        className="absolute top-1 right-1 h-3 w-3 text-jade"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Anatomy Stage */}
            <div className="grid gap-4 rounded-2xl border border-border bg-paper p-4 sm:grid-cols-[240px_1fr] sm:items-center">
              <div className="flex flex-col items-center">
                <HandIllustration
                  shape={currentSpec.id}
                  activeHotspotId={currentHotspot.id}
                  showHotspots
                  onSelectHotspot={(id) => {
                    setActiveHotspotId(id);
                    markDetail('hand-shape', currentSpec.id);
                  }}
                />
                <div className="mt-1 flex flex-wrap justify-center gap-1.5">
                  {currentSpec.hotspots.map((spot, idx) => (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => setActiveHotspotId(spot.id)}
                      className={cn(
                        'min-h-11 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer',
                        spot.id === currentHotspot.id
                          ? 'border-vermilion bg-vermilion text-white'
                          : 'border-border bg-paper-elevated text-ink-muted hover:text-ink',
                      )}
                    >
                      {idx + 1}. {spot.part.split('（')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-serif text-xl font-semibold text-ink">
                      {currentSpec.name}
                    </h4>
                    <span className="text-xs text-ink-faint">{currentSpec.pinyin}</span>
                    <Badge variant="indigo">{currentSpec.styleTag}</Badge>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                    {currentSpec.essence}
                  </p>
                </div>

                {/* Focused Hotspot Callout */}
                <div className="rounded-xl border border-vermilion/30 bg-vermilion-soft/45 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-vermilion">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    局部拆解 · {currentHotspot.part}
                  </div>
                  <p className="mt-1 text-sm text-ink">{currentHotspot.detail}</p>
                </div>

                {/* Cue & Common Error */}
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-xl border border-border/70 bg-paper-elevated p-2.5">
                    <div className="text-[11px] font-medium text-jade">口诀要领</div>
                    <div className="mt-0.5 text-xs font-medium text-ink">{currentSpec.cue}</div>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-paper-elevated p-2.5">
                    <div className="text-[11px] font-medium text-vermilion">成人常见误区</div>
                    <div className="mt-0.5 text-xs text-ink-muted">{currentSpec.commonError}</div>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : quizResult ? (
          <ScoreBanner
            score={quizResult.score}
            xpEarned={quizResult.xpEarned}
            isNewBest={quizResult.isNewBest}
            feedback={
              quizResult.score >= 85
                ? '六大手型形态与发力特点了然于胸，抬手即见古典韵味！'
                : '重点区分「兰花掌 vs 兰花指」（中指带动 vs 食指单翘）及「虎口掌 vs 孔雀手」，再测一次更稳固！'
            }
            onRetry={startQuiz}
            metrics={[
              { label: '答对题数', value: `${correctCount} / ${deck.length}` },
              { label: '准确率', value: `${quizResult.score}%` },
            ]}
          />
        ) : (
          /* Quiz Active View */
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span>
                第 <strong className="text-ink">{qIndex + 1}</strong> / {deck.length} 题
              </span>
              <span>当前答对：{correctCount} 题</span>
            </div>

            <div className="grid gap-4 rounded-2xl border border-border bg-paper p-4 sm:grid-cols-[220px_1fr] sm:items-center">
              <div className="flex justify-center">
                <HandIllustration
                  shape={deck[qIndex].target.id}
                  showHotspots={pickedId !== null}
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-2 rounded-xl bg-paper-subtle/70 p-3 text-sm text-ink">
                  <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-indigo" aria-hidden="true" />
                  <span>{deck[qIndex].target.quizHint}</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {deck[qIndex].options.map((opt) => {
                    const isPicked = pickedId === opt.id;
                    const isCorrect = opt.id === deck[qIndex].target.id;
                    let stateClass =
                      'border-border bg-paper-elevated text-ink hover:border-vermilion/50';
                    if (pickedId !== null) {
                      if (isCorrect) {
                        stateClass = 'border-jade bg-jade-soft text-jade font-semibold';
                      } else if (isPicked) {
                        stateClass = 'border-vermilion bg-vermilion-soft text-vermilion';
                      } else {
                        stateClass = 'border-border/50 bg-paper-subtle/40 text-ink-faint';
                      }
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={pickedId !== null}
                        onClick={() => handlePickOption(opt.id)}
                        className={cn(
                          'min-h-12 rounded-xl border px-3 py-2 text-left text-sm transition-all cursor-pointer disabled:cursor-default',
                          stateClass,
                        )}
                      >
                        <div className="font-serif font-semibold">{opt.name}</div>
                        <div className="text-[11px] opacity-80">{opt.styleTag}</div>
                      </button>
                    );
                  })}
                </div>

                {pickedId !== null && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-paper-elevated p-3">
                    <p className="text-xs leading-relaxed text-ink-muted">
                      <strong className="text-ink">{deck[qIndex].target.name}：</strong>
                      {deck[qIndex].target.cue}。
                    </p>
                    <Button variant="primary" size="sm" onClick={handleNextQuestion}>
                      {qIndex + 1 < deck.length ? '下一题' : '查看成绩'}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </WidgetShell>
  );
}
