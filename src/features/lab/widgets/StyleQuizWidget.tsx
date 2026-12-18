import { useEffect, useRef, useState, type ReactElement } from 'react';
import { CheckCircle2, Music, Sparkles, Volume2, XCircle } from 'lucide-react';
import { Badge, Button, cn } from '@/components/ui';
import {
  RhythmEngine,
  getPatternById,
  playToneCue,
} from '../audio/rhythmEngine';
import { ScoreBanner } from '../components/ScoreBanner';
import { WidgetShell } from '../components/WidgetShell';
import { useLabStore } from '../store';
import { scoreToStars, type WidgetRuntimeProps } from '../types';

type DanceStyleKey =
  | '古典身韵'
  | '东北秧歌'
  | '胶州秧歌'
  | '藏族舞'
  | '蒙古族舞'
  | '维吾尔族舞'
  | '朝鲜族舞'
  | '傣族舞';

interface StyleQuestion {
  id: string;
  kind: 'trait' | 'rhythm' | 'compare';
  kindLabel: string;
  answer: DanceStyleKey;
  options: DanceStyleKey[];
  traits: string[];
  prompt: string;
  patternId?: string;
  explain: string;
}

const QUESTION_BANK: StyleQuestion[] = [
  {
    id: 'q-shenyun',
    kind: 'trait',
    kindLabel: '动律与体态',
    answer: '古典身韵',
    options: ['古典身韵', '朝鲜族舞', '傣族舞', '胶州秧歌'],
    traits: ['提沉冲靠含腆移', '拧倾圆曲', '以气带形 · 形神兼备'],
    prompt: '哪种风格以“提沉冲靠含腆移”为基本元素，强调平圆、立圆、8 字圆的“无圆不成韵”美学？',
    explain: '中国古典舞身韵（北京舞蹈学院李正一、唐满城等系统创立）以“提沉”为呼吸根基，追求“拧、倾、圆、曲”与行云流水。',
  },
  {
    id: 'q-dongbei',
    kind: 'rhythm',
    kindLabel: '听鼓辨舞',
    answer: '东北秧歌',
    options: ['东北秧歌', '胶州秧歌', '蒙古族舞', '藏族舞'],
    traits: ['稳 · 浪 · 俏 · 艮', '2/4 切分附点', '手绢花 · 踩在板上扭在腰上'],
    prompt: '试听这段 2/4 拍重踩正拍、副拍切分上扬的堂鼓节奏，并结合“稳、浪、俏、艮”的质感，这是哪一舞种？',
    patternId: 'dongbei-yangge',
    explain: '东北秧歌以 2/4 拍为主，脚下“踩在板上”、腰上“浪”在反拍切分里，配以八角手绢花，热辣泼辣又带韧劲（艮）。',
  },
  {
    id: 'q-jiaozhou',
    kind: 'compare',
    kindLabel: '易混对比',
    answer: '胶州秧歌',
    options: ['胶州秧歌', '东北秧歌', '傣族舞', '古典身韵'],
    traits: ['拧 · 碾 · 抻 · 韧 · 扭', '胶州三道弯', '正丁字拧步 · 扇与绢'],
    prompt: '同为汉族秧歌，区别于东北秧歌的泼辣直爽，它以“拧、碾、抻、韧、扭”和柔韧舒展的“三道弯”著称，是？',
    explain: '胶州秧歌（山东三大秧歌之一）脚下讲究“推碾步/正丁字拧步”，体态呈现柔韧延展的胶州三道弯，与东北秧歌的“艮、俏”迥然不同。',
  },
  {
    id: 'q-zangzu',
    kind: 'rhythm',
    kindLabel: '听鼓辨舞',
    answer: '藏族舞',
    options: ['藏族舞', '蒙古族舞', '维吾尔族舞', '朝鲜族舞'],
    traits: ['膝部颤动', '上身微前倾', '弦子长袖画圆 / 锅庄稳健踏步'],
    prompt: '试听这段稳健下沉、半拍柔起的 2/4 拍律动：舞者上身微含前倾、膝部贯穿柔韧颤动，多配长袖舞动，属于？',
    patternId: 'zangzu-xianzi',
    explain: '藏族舞（弦子、锅庄、踢踏等）受高原生活与藏袍影响，核心动律为连续松弛的“颤膝”与体态微前倾，弦子尤重三步一撩的长袖抒情。',
  },
  {
    id: 'q-menggu',
    kind: 'rhythm',
    kindLabel: '听鼓辨舞',
    answer: '蒙古族舞',
    options: ['蒙古族舞', '藏族舞', '东北秧歌', '维吾尔族舞'],
    traits: ['硬肩 / 柔臂 / 笑肩', '马步快板', '胸腰挺拔 · 豪迈舒展'],
    prompt: '试听这段明快利落、富有马蹄弹性的 2/4 拍鼓点，结合“硬肩、柔臂、马步”等标志动作，应为？',
    patternId: 'menggu-mabu',
    explain: '蒙古族舞多以草原骑射与雄鹰为意象，体态挺拔开阔，肩部语汇极为丰富（硬肩、柔肩、碎抖肩、笑肩），步伐矫健干脆。',
  },
  {
    id: 'q-weiwuer',
    kind: 'rhythm',
    kindLabel: '听鼓辨舞',
    answer: '维吾尔族舞',
    options: ['维吾尔族舞', '蒙古族舞', '傣族舞', '东北秧歌'],
    traits: ['移颈 · 垫步', '昂首挺胸', '达甫手鼓切分 · 手腕花'],
    prompt: '试听这段带有清脆金属环声与切分重音的达甫手鼓，配以昂首立背、灵动移颈与微颤垫步，属于？',
    patternId: 'weiwuer-dafu',
    explain: '维吾尔族舞极具昂扬挺拔的气质，核心特征包括移颈、三步一抬、微颤垫步与多样手腕花，节奏紧扣达甫（手鼓）附点切分。',
  },
  {
    id: 'q-chaoxian',
    kind: 'rhythm',
    kindLabel: '听鼓辨舞',
    answer: '朝鲜族舞',
    options: ['朝鲜族舞', '古典身韵', '藏族舞', '傣族舞'],
    traits: ['12/8 古格里长短', '内在呼吸律动', '鹤步 · 扛手 · 典雅含蓄'],
    prompt: '试听这段 12/8 复合拍（3+3+3+3）深沉起伏的「古格里长短」律动，讲求深呼吸与优雅“鹤步”的是？',
    patternId: 'chaoxian-gugeli',
    explain: '朝鲜族舞以“呼吸”为灵魂，传统节奏体系称“长短”（如 12/8 拍古格里长短），动作内敛绵长，标志动作有鹤步、扛手与沉稳屈伸。',
  },
  {
    id: 'q-daizu',
    kind: 'compare',
    kindLabel: '易混对比',
    answer: '傣族舞',
    options: ['傣族舞', '胶州秧歌', '古典身韵', '朝鲜族舞'],
    traits: ['孔雀手', '一顺边（同手同脚）', '柔美安详的“三道弯”与屈伸'],
    prompt: '区别于敦煌舞（高金荣创立）的雕塑性静态棱角三道弯，哪种舞以“孔雀手”、“一顺边”与水般柔顺的屈伸三道弯闻名？',
    patternId: 'daizu-liuba',
    explain: '傣族舞标志为“三道弯”（躯干、手臂、下肢柔美曲线）、“一顺边”动律、膝部轻柔屈伸及标志性“孔雀手”，气质安详温润。',
  },
];

export function StyleQuizWidget({
  inline = false,
  onComplete,
}: WidgetRuntimeProps): ReactElement {
  const [deck, setDeck] = useState<StyleQuestion[]>(() =>
    [...QUESTION_BANK].sort(() => Math.random() - 0.5),
  );
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<DanceStyleKey | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [playingAudio, setPlayingAudio] = useState(false);
  const [styleHits, setStyleHits] = useState<Record<string, boolean>>({});
  const [summary, setSummary] = useState<{
    score: number;
    xpEarned: number;
    isNewBest: boolean;
  } | null>(null);

  const engineRef = useRef<RhythmEngine | null>(null);
  const stopTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordResult = useLabStore((s) => s.recordResult);

  const stopPreview = () => {
    engineRef.current?.stop();
    if (stopTimeoutRef.current) {
      clearTimeout(stopTimeoutRef.current);
      stopTimeoutRef.current = null;
    }
    setPlayingAudio(false);
  };

  useEffect(() => {
    return () => {
      stopPreview();
      engineRef.current?.dispose();
    };
  }, []);

  const current = deck[idx];

  const handlePlayPattern = (patternId: string) => {
    if (playingAudio) {
      stopPreview();
      return;
    }
    const pattern = getPatternById(patternId);
    if (!engineRef.current) {
      engineRef.current = new RhythmEngine();
    }
    engineRef.current.setPattern(pattern);
    engineRef.current.start();
    setPlayingAudio(true);

    // Auto-stop after ~4.5 seconds (approx 2 bars)
    stopTimeoutRef.current = setTimeout(() => {
      stopPreview();
    }, 4500);
  };

  const handleChoose = (opt: DanceStyleKey) => {
    if (picked !== null) return;
    stopPreview();
    setPicked(opt);
    const isCorrect = opt === current.answer;
    setStyleHits((prev) => ({ ...prev, [current.answer]: isCorrect }));
    if (isCorrect) {
      const nextStreak = streak + 1;
      setCorrectCount((c) => c + 1);
      setStreak(nextStreak);
      setMaxStreak((m) => Math.max(m, nextStreak));
      playToneCue('perfect', 0.4);
    } else {
      setStreak(0);
      playToneCue('miss', 0.32);
    }
  };

  const handleNext = () => {
    stopPreview();
    if (idx + 1 < deck.length) {
      setIdx((i) => i + 1);
      setPicked(null);
      return;
    }
    const accuracy = (correctCount / deck.length) * 92;
    const streakBonus = Math.min(8, maxStreak);
    const finalScore = Math.min(100, Math.round(accuracy + (correctCount > 0 ? streakBonus : 0)));
    const { xpEarned, isNewBest } = recordResult('style-quiz', finalScore);
    playToneCue('complete', 0.45);
    setSummary({ score: finalScore, xpEarned, isNewBest });
    onComplete?.({
      widgetId: 'style-quiz',
      score: finalScore,
      stars: scoreToStars(finalScore),
      summary: `八大舞种风格辨识答对 ${correctCount}/${deck.length}`,
    });
  };

  const handleRestart = () => {
    stopPreview();
    setDeck([...QUESTION_BANK].sort(() => Math.random() - 0.5));
    setIdx(0);
    setPicked(null);
    setCorrectCount(0);
    setStreak(0);
    setMaxStreak(0);
    setStyleHits({});
    setSummary(null);
  };

  return (
    <WidgetShell
      widgetId="style-quiz"
      inline={inline}
      headerRight={
        !summary && (
          <div className="flex items-center gap-1.5">
            {streak >= 2 && (
              <Badge variant="vermilion" size="md">
                连对 ×{streak}
              </Badge>
            )}
            <Badge variant="gold" size="md">
              {idx + 1} / {deck.length}
            </Badge>
          </div>
        )
      }
    >
      {summary ? (
        <div className="space-y-4">
          <ScoreBanner
            score={summary.score}
            xpEarned={summary.xpEarned}
            isNewBest={summary.isNewBest}
            feedback={
              summary.score >= 85
                ? '耳聪目明，风格辨识度极高！古典身韵与各民族民间舞的动律密码已融会贯通。'
                : '可以多听几遍「东北秧歌 2/4 切分」「维吾尔族达甫」「朝鲜族 12/8 古格里」的鼓点差异，风格感会飞速提升！'
            }
            onRetry={handleRestart}
            metrics={[
              { label: '答对题数', value: `${correctCount}/${deck.length}` },
              { label: '最高连对', value: `×${maxStreak}` },
              { label: '涵盖舞种', value: '8 大风格' },
            ]}
          />

          {/* Per-style mastery chips */}
          <div className="rounded-2xl border border-border bg-paper p-4">
            <div className="mb-2.5 text-xs font-semibold text-ink">本轮八大舞种辨识图谱</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.entries(styleHits).map(([style, hit]) => (
                <div
                  key={style}
                  className={cn(
                    'flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium',
                    hit
                      ? 'border-jade/35 bg-jade-soft/60 text-jade'
                      : 'border-vermilion/35 bg-vermilion-soft/50 text-vermilion',
                  )}
                >
                  <span>{style}</span>
                  {hit ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Progress bar */}
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-paper-subtle">
            <div
              className="h-full rounded-full bg-vermilion transition-all duration-300"
              style={{ width: `${((idx + (picked ? 1 : 0)) / deck.length) * 100}%` }}
            />
          </div>

          {/* Clue Card */}
          <div className="rounded-2xl border border-border bg-paper p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge
                variant={
                  current.kind === 'rhythm'
                    ? 'vermilion'
                    : current.kind === 'compare'
                      ? 'gold'
                      : 'indigo'
                }
                size="md"
              >
                {current.kind === 'rhythm' ? (
                  <Music className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                )}
                {current.kindLabel}
              </Badge>

              {current.patternId && (
                <Button
                  variant={playingAudio ? 'primary' : 'subtle'}
                  size="sm"
                  onClick={() => handlePlayPattern(current.patternId!)}
                  leftIcon={<Volume2 className="h-3.5 w-3.5" />}
                >
                  {playingAudio ? '正在播放鼓点…（点击停止）' : '试听该舞种鼓点'}
                </Button>
              )}
            </div>

            {/* Trait Tags */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {current.traits.map((trait) => (
                <span
                  key={trait}
                  className="rounded-lg border border-border bg-paper-subtle/75 px-2.5 py-1 text-xs font-medium text-ink"
                >
                  {trait}
                </span>
              ))}
            </div>

            <p className="mt-3 font-serif text-base leading-relaxed font-medium text-ink">
              {current.prompt}
            </p>
          </div>

          {/* 4 Answer Choices */}
          <div className="grid grid-cols-2 gap-2.5">
            {current.options.map((opt) => {
              const isPicked = picked === opt;
              const isCorrect = opt === current.answer;
              let cls =
                'border-border bg-paper-elevated text-ink hover:border-vermilion/50 hover:bg-paper-subtle/40';
              if (picked !== null) {
                if (isCorrect) {
                  cls = 'border-jade bg-jade-soft text-jade font-semibold';
                } else if (isPicked) {
                  cls = 'border-vermilion bg-vermilion-soft text-vermilion';
                } else {
                  cls = 'border-border/50 bg-paper-subtle/35 text-ink-faint';
                }
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => handleChoose(opt)}
                  className={cn(
                    'flex min-h-12 items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all cursor-pointer disabled:cursor-default',
                    cls,
                  )}
                >
                  <span className="font-serif text-base font-semibold">{opt}</span>
                  {picked !== null && isCorrect && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-jade" />
                  )}
                  {picked !== null && isPicked && !isCorrect && (
                    <XCircle className="h-4 w-4 shrink-0 text-vermilion" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant explanation */}
          {picked !== null && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-paper-subtle/65 p-3.5">
              <div className="min-w-0 flex-1 text-xs leading-relaxed text-ink">
                <span
                  className={cn(
                    'mr-1.5 font-semibold',
                    picked === current.answer ? 'text-jade' : 'text-vermilion',
                  )}
                >
                  {picked === current.answer ? '回答正确！' : `正确答案：${current.answer}。`}
                </span>
                <span className="text-ink-muted">{current.explain}</span>
              </div>
              <Button variant="primary" size="sm" onClick={handleNext}>
                {idx + 1 < deck.length ? '下一题' : '查看成绩'}
              </Button>
            </div>
          )}
        </div>
      )}
    </WidgetShell>
  );
}
