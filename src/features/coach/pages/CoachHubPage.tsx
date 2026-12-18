import { useMemo, useState, type ReactElement } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Activity,
  Award,
  Camera,
  ChevronRight,
  Clock,
  Flame,
  Music2,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
} from 'lucide-react';
import type { Motion, PracticeMode } from '@/core/types';
import { useProgress } from '@/core/progress';
import { PoseFigure } from '@/features/motion3d';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  SectionHeader,
  Sheet,
  cn,
} from '@/components/ui';
import { findRelatedLessons } from '../adaptiveCoach';
import { CoachSettingsSection } from '../components/CoachSettingsSection';
import { getAllAvailableMotions } from '../fallbackMotion';
import { MODE_META } from '../types';

type CategoryFilter = 'all' | Motion['category'];

const CATEGORY_META: Record<CategoryFilter, { label: string; desc: string }> = {
  all: { label: '全部动作', desc: '按体系循序渐进闯关' },
  position: { label: '基本手脚位', desc: '古典舞根基手位与脚位架型' },
  shenyun: { label: '古典身韵', desc: '提沉冲靠含腆移与经典手眼轨迹' },
  jixun: { label: '古典基训', desc: '地面、把杆与中间核心能力训练' },
  hantang: { label: '汉唐古典', desc: '倾侧沉稳的汉唐礼乐风骨' },
  dunhuang: { label: '敦煌舞', desc: '高金荣敦煌舞系S形三道弯韵律' },
  folk: { label: '民族民间', desc: '汉、藏、蒙、维、朝、傣地域动律' },
  warmup: { label: '热身准备', desc: '成人安全关节唤醒与开肩活胯' },
};

const MODE_ORDER: PracticeMode[] = ['follow', 'hold', 'rhythm', 'diagnose'];

const MODE_ICONS: Record<PracticeMode, ReactElement> = {
  follow: <Camera className="h-4 w-4" aria-hidden="true" />,
  hold: <Target className="h-4 w-4" aria-hidden="true" />,
  rhythm: <Music2 className="h-4 w-4" aria-hidden="true" />,
  diagnose: <Activity className="h-4 w-4" aria-hidden="true" />,
};

export function CoachHubPage(): ReactElement {
  const navigate = useNavigate();
  const bestMotionScores = useProgress((s) => s.bestMotionScores);
  const practiceSessions = useProgress((s) => s.practiceSessions);
  const completedLessons = useProgress((s) => s.completedLessons);

  const [selectedMode, setSelectedMode] = useState<PracticeMode>('follow');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [query, setQuery] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const allMotions = useMemo(() => getAllAvailableMotions(), []);

  // Compute aggregate coach stats
  const stats = useMemo(() => {
    const totalSessions = practiceSessions.length;
    const avgScore =
      totalSessions > 0
        ? Math.round(
            practiceSessions.reduce((acc, s) => acc + s.score, 0) / totalSessions,
          )
        : 0;
    const totalStars = Object.values(bestMotionScores).reduce(
      (acc, item) => acc + item.bestStars,
      0,
    );
    const maxCombo = Object.values(bestMotionScores).reduce(
      (acc, item) => Math.max(acc, item.bestCombo),
      0,
    );
    const masteredCount = Object.values(bestMotionScores).filter(
      (item) => item.bestScore >= 80,
    ).length;
    return { totalSessions, avgScore, totalStars, maxCombo, masteredCount };
  }, [practiceSessions, bestMotionScores]);

  // Recommend next challenge linked to learner's completed lessons & weak/unpracticed motions
  const recommendedMotion = useMemo(() => {
    if (allMotions.length === 0) return undefined;

    // 1. Prefer an unmastered motion tied to a recently completed lesson
    const lessonLinked = allMotions.find((m) => {
      const best = bestMotionScores[m.id];
      if (best && best.bestScore >= 85) return false;
      const related = findRelatedLessons(m.id);
      return related.some(({ lesson }) => completedLessons.includes(lesson.id));
    });
    if (lessonLinked) return lessonLinked;

    // 2. Otherwise pick a practiced motion under 85 to level up
    const needsPolish = allMotions.find((m) => {
      const best = bestMotionScores[m.id];
      return best && best.bestScore < 85;
    });
    if (needsPolish) return needsPolish;

    // 3. Otherwise pick a great beginner-friendly starter motion
    const preferredOrder = ['arm-shanbang', 'sy-tichen', 'pos-xiaobazi', 'wu-shoulder'];
    for (const id of preferredOrder) {
      const found = allMotions.find((m) => m.id === id && !bestMotionScores[m.id]);
      if (found) return found;
    }

    return allMotions.find((m) => !bestMotionScores[m.id]) ?? allMotions[0];
  }, [allMotions, bestMotionScores, completedLessons]);

  const availableCategories = useMemo(() => {
    const present = new Set<Motion['category']>(allMotions.map((m) => m.category));
    return (Object.keys(CATEGORY_META) as CategoryFilter[]).filter(
      (key) => key === 'all' || present.has(key),
    );
  }, [allMotions]);

  const filteredMotions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allMotions.filter((m) => {
      if (category !== 'all' && m.category !== category) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        (m.pinyin?.toLowerCase().includes(q) ?? false) ||
        (m.style?.toLowerCase().includes(q) ?? false) ||
        m.description.toLowerCase().includes(q)
      );
    });
  }, [allMotions, category, query]);

  // Group filtered motions by category for the challenge ladder
  const groupedLadder = useMemo(() => {
    const groups = new Map<Motion['category'], Motion[]>();
    const order: Motion['category'][] = [
      'warmup',
      'position',
      'shenyun',
      'jixun',
      'hantang',
      'dunhuang',
      'folk',
    ];
    for (const cat of order) groups.set(cat, []);
    for (const m of filteredMotions) {
      const list = groups.get(m.category);
      if (list) list.push(m);
      else groups.set(m.category, [m]);
    }
    return Array.from(groups.entries()).filter(([, list]) => list.length > 0);
  }, [filteredMotions]);

  const launchSession = (motionId: string, mode: PracticeMode = selectedMode, demo = false) => {
    navigate(`/coach/session/${motionId}?mode=${mode}${demo ? '&demo=1' : ''}`);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 pb-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              AI 陪练 · 镜面习舞
            </h1>
            <Badge variant="jade" size="md">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              纯端侧识别 · 隐私不离设备
            </Badge>
          </div>
          <p className="mt-1.5 text-sm text-ink-muted">
            实时比对 3D 示范骨骼姿态，支持跟练、定点、节奏闯关与镜面诊断；无摄像头亦可开启「模拟演示模式」。
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          leftIcon={<Settings2 className="h-4 w-4" />}
          onClick={() => setSettingsOpen(true)}
        >
          陪练与 AI 设置
        </Button>
      </div>

      {/* Top Metrics + Recommended Next Challenge */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Recommended Spotlight */}
        {recommendedMotion && (
          <Card
            variant="elevated"
            className="relative overflow-hidden border-vermilion/25 bg-gradient-to-br from-paper-elevated via-paper-elevated to-vermilion-soft/45 lg:col-span-8"
          >
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex shrink-0 items-center justify-center rounded-2xl border border-border/80 bg-paper-subtle/80 p-3">
                <PoseFigure
                  motionId={recommendedMotion.id}
                  motion={recommendedMotion}
                  highlightJoints={recommendedMotion.scoringJoints}
                  size={116}
                />
              </div>

              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="seal" size="md">
                    推荐下一挑战
                  </Badge>
                  <Badge variant="indigo" size="sm">
                    {CATEGORY_META[recommendedMotion.category].label}
                  </Badge>
                  <span className="text-xs text-ink-muted">
                    {recommendedMotion.meter} · {recommendedMotion.bpm} BPM
                  </span>
                </div>

                <div>
                  <h2 className="font-serif text-xl font-bold text-ink">
                    {recommendedMotion.name}
                    {recommendedMotion.pinyin && (
                      <span className="ml-2 font-sans text-xs font-normal text-ink-muted">
                        {recommendedMotion.pinyin}
                      </span>
                    )}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                    {recommendedMotion.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => launchSession(recommendedMotion.id, selectedMode, false)}
                    leftIcon={MODE_ICONS[selectedMode]}
                  >
                    开始{MODE_META[selectedMode].title}
                  </Button>
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => launchSession(recommendedMotion.id, selectedMode, true)}
                    leftIcon={<Sparkles className="h-4 w-4" />}
                  >
                    模拟演示体验
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats Summary Card */}
        <Card variant="elevated" className="lg:col-span-4">
          <CardHeader className="mb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Award className="h-4 w-4 text-vermilion" aria-hidden="true" />
              我的陪练战绩
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-paper-subtle/75 p-3">
              <div className="text-[11px] text-ink-muted">累计练习</div>
              <div className="mt-1 font-serif text-2xl font-bold text-ink">
                {stats.totalSessions}
                <span className="ml-1 font-sans text-xs font-normal text-ink-muted">次</span>
              </div>
            </div>
            <div className="rounded-xl bg-paper-subtle/75 p-3">
              <div className="text-[11px] text-ink-muted">已掌握动作</div>
              <div className="mt-1 font-serif text-2xl font-bold text-jade">
                {stats.masteredCount}
                <span className="ml-1 font-sans text-xs font-normal text-ink-muted">
                  / {allMotions.length}
                </span>
              </div>
            </div>
            <div className="rounded-xl bg-paper-subtle/75 p-3">
              <div className="flex items-center gap-1 text-[11px] text-ink-muted">
                <Star className="h-3 w-3 text-gold" aria-hidden="true" />
                累计星级
              </div>
              <div className="mt-1 font-serif text-2xl font-bold text-gold">
                {stats.totalStars}
              </div>
            </div>
            <div className="rounded-xl bg-paper-subtle/75 p-3">
              <div className="flex items-center gap-1 text-[11px] text-ink-muted">
                <Flame className="h-3 w-3 text-vermilion" aria-hidden="true" />
                最高连击
              </div>
              <div className="mt-1 font-serif text-2xl font-bold text-vermilion">
                {stats.maxCombo}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 4 Practice Modes Selector */}
      <section aria-label="选择练习模式" className="space-y-3">
        <SectionHeader
          title="选择练习模式"
          subtitle="点击切换下方动作卡片的默认启动模式，进入练习后也可随时切换"
        />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {MODE_ORDER.map((mode) => {
            const meta = MODE_META[mode];
            const active = selectedMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setSelectedMode(mode)}
                className={cn(
                  'flex min-h-24 flex-col justify-between rounded-2xl border p-3.5 text-left transition-all cursor-pointer',
                  active
                    ? 'border-vermilion bg-vermilion-soft/55 shadow-sm ring-1 ring-vermilion/30'
                    : 'border-border bg-paper-elevated hover:border-ink/25',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'inline-flex h-8 w-8 items-center justify-center rounded-xl',
                      active
                        ? 'bg-vermilion text-white'
                        : 'bg-paper-subtle text-indigo',
                    )}
                  >
                    {MODE_ICONS[mode]}
                  </span>
                  <Badge variant={active ? 'vermilion' : 'outline'} size="sm">
                    {meta.badge}
                  </Badge>
                </div>
                <div className="mt-2.5">
                  <div className="font-serif text-sm font-semibold text-ink">
                    {meta.title}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-ink-muted">
                    {meta.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Challenge Ladder Filter & Search */}
      <section aria-label="舞种闯关阶梯" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SectionHeader
            title="动作闯关阶梯"
            subtitle={`共 ${allMotions.length} 个标准 3D 动作，支持全部四种陪练模式`}
          />

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索动作名称、拼音或风格…"
              className="min-h-11 w-full rounded-xl border border-border bg-paper-elevated pl-9 pr-3 text-sm text-ink placeholder:text-ink-faint focus:border-vermilion focus:outline-none"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {availableCategories.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  'min-h-11 shrink-0 rounded-full border px-4 text-xs font-medium transition-colors cursor-pointer',
                  active
                    ? 'border-vermilion bg-vermilion text-white'
                    : 'border-border bg-paper-elevated text-ink-muted hover:text-ink',
                )}
              >
                {CATEGORY_META[cat].label}
              </button>
            );
          })}
        </div>

        {/* Grouped Ladder */}
        {groupedLadder.length === 0 ? (
          <EmptyState
            seal="空"
            title="未找到匹配的动作"
            description="尝试清空搜索词或切换其他舞种分类。"
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setCategory('all');
                  setQuery('');
                }}
              >
                重置筛选
              </Button>
            }
          />
        ) : (
          <div className="space-y-6">
            {groupedLadder.map(([cat, list]) => (
              <div key={cat} className="space-y-3">
                <div className="flex items-baseline justify-between gap-2 border-b border-border/70 pb-2">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-ink">
                      {CATEGORY_META[cat].label}
                    </h3>
                    <p className="text-xs text-ink-muted">{CATEGORY_META[cat].desc}</p>
                  </div>
                  <span className="text-xs text-ink-faint">
                    {list.filter((m) => (bestMotionScores[m.id]?.bestScore ?? 0) >= 80).length}/
                    {list.length} 已掌握
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {list.map((motion) => {
                    const best = bestMotionScores[motion.id];
                    const isRecommended = recommendedMotion?.id === motion.id;
                    const mastered = (best?.bestScore ?? 0) >= 80;
                    return (
                      <Card
                        key={motion.id}
                        variant="elevated"
                        padding="sm"
                        className={cn(
                          'flex flex-col justify-between transition-all hover:border-vermilion/40',
                          isRecommended && 'ring-1 ring-vermilion/40',
                        )}
                      >
                        <div className="flex gap-3">
                          <div className="shrink-0 overflow-hidden rounded-xl border border-border/60 bg-paper-subtle/75 p-1">
                            <PoseFigure
                              motionId={motion.id}
                              motion={motion}
                              highlightJoints={motion.scoringJoints}
                              size={76}
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-1.5">
                              <h4 className="truncate font-serif text-base font-semibold text-ink">
                                {motion.name}
                              </h4>
                              {best ? (
                                <Badge variant="seal" size="sm">
                                  {best.bestGrade}
                                </Badge>
                              ) : isRecommended ? (
                                <Badge variant="vermilion" size="sm">
                                  推荐
                                </Badge>
                              ) : null}
                            </div>

                            <div className="mt-0.5 text-[11px] text-ink-muted">
                              {motion.meter} · {motion.bpm} BPM · {motion.beats}拍
                            </div>

                            {/* Stars & Best Score */}
                            <div className="mt-2 flex items-center gap-2">
                              <div className="flex items-center gap-0.5" aria-label={`最佳 ${best?.bestStars ?? 0} 星`}>
                                {[1, 2, 3].map((n) => (
                                  <Star
                                    key={n}
                                    className={cn(
                                      'h-3.5 w-3.5',
                                      (best?.bestStars ?? 0) >= n
                                        ? 'fill-gold text-gold'
                                        : 'text-ink/15',
                                    )}
                                  />
                                ))}
                              </div>
                              <span className="text-xs font-medium text-ink-muted">
                                {best ? `最高 ${best.bestScore} 分` : '尚未挑战'}
                              </span>
                              {mastered && (
                                <Badge variant="jade" size="sm">
                                  已通关
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                          <div className="flex items-center gap-1">
                            {MODE_ORDER.map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => launchSession(motion.id, m, false)}
                                className={cn(
                                  'min-h-8 rounded-lg px-2 text-[11px] font-medium transition-colors cursor-pointer',
                                  m === selectedMode
                                    ? 'bg-vermilion-soft text-vermilion'
                                    : 'text-ink-muted hover:bg-paper-subtle hover:text-ink',
                                )}
                              >
                                {MODE_META[m].shortTitle}
                              </button>
                            ))}
                          </div>

                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => launchSession(motion.id, selectedMode, false)}
                            rightIcon={<ChevronRight className="h-3.5 w-3.5" />}
                          >
                            开练
                          </Button>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Practice History */}
      {practiceSessions.length > 0 && (
        <section aria-label="最近练习记录" className="space-y-3">
          <SectionHeader
            title="最近练习报告"
            subtitle="点击查看关节热力图、诊断建议与下一步推荐"
          />
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {practiceSessions.slice(0, 6).map((session) => {
              const m = allMotions.find((x) => x.id === session.motionId);
              return (
                <Link
                  key={session.id}
                  to={`/coach/report/${session.id}`}
                  className="flex min-h-16 items-center justify-between gap-3 rounded-2xl border border-border bg-paper-elevated p-3.5 transition-colors hover:border-vermilion/40"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-serif text-sm font-semibold text-ink">
                        {m?.name ?? session.motionId}
                      </span>
                      <Badge variant="outline" size="sm">
                        {MODE_META[session.mode].shortTitle}
                      </Badge>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-ink-muted">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      <span>{new Date(session.startedAt).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                      <span>· {session.durationSec}s</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <div className="font-serif text-lg font-bold text-ink">
                        {session.score}
                      </div>
                      <div className="text-[10px] text-ink-muted">
                        {session.grade} 级 · {session.stars}★
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-ink-faint" aria-hidden="true" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Coach Settings Drawer */}
      <Sheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="AI 陪练与大模型设置"
      >
        <CoachSettingsSection compact />
      </Sheet>
    </div>
  );
}
