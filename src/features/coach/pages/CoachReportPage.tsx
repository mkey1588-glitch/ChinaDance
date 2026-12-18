import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { Link, useParams } from 'react-router';
import { motion as fm } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import type { JointName } from '@/core/types';
import { useProgress } from '@/core/progress';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ProgressRing,
  SectionHeader,
  Sheet,
  cn,
} from '@/components/ui';
import {
  buildTemplateReflection,
  generateCoachReflection,
  getNextStepRecommendations,
  type CoachReflection,
} from '../adaptiveCoach';
import { BodyHeatmap } from '../components/BodyHeatmap';
import { CoachSettingsSection } from '../components/CoachSettingsSection';
import { ReplayCompare } from '../components/ReplayCompare';
import { resolveMotion } from '../fallbackMotion';
import { getSessionRecording } from '../sessionRecordingStore';
import { useCoachSettings } from '../settingsStore';
import { JOINT_LABELS_ZH, MODE_META } from '../types';
import { scoreToHeatColor } from '../vision/landmarkAdapter';

export function CoachReportPage(): ReactElement {
  const { sessionId } = useParams<{ sessionId: string }>();
  const practiceSessions = useProgress((s) => s.practiceSessions);
  const completedLessons = useProgress((s) => s.completedLessons);
  const settings = useCoachSettings();

  const [settingsOpen, setSettingsOpen] = useState(false);

  const result = useMemo(
    () => practiceSessions.find((s) => s.id === sessionId),
    [practiceSessions, sessionId],
  );
  const motion = useMemo(
    () => (result ? resolveMotion(result.motionId) : undefined),
    [result],
  );
  const recording = useMemo(
    () => (sessionId ? getSessionRecording(sessionId) : undefined),
    [sessionId],
  );

  const templateReflection = useMemo(
    () => (result ? buildTemplateReflection(result, motion) : null),
    [result, motion],
  );
  const [reflection, setReflection] = useState<CoachReflection | null>(null);
  const [llmLoading, setLlmLoading] = useState(false);

  useEffect(() => {
    setReflection(templateReflection);
  }, [templateReflection]);

  const handleGenerateLlm = async () => {
    if (!result) return;
    setLlmLoading(true);
    const out = await generateCoachReflection(result, motion, {
      llmEnabled: settings.llmEnabled,
      llmEndpoint: settings.llmEndpoint,
      llmModel: settings.llmModel,
      llmApiKey: settings.llmApiKey,
    });
    setReflection(out);
    setLlmLoading(false);
  };

  const recommendations = useMemo(
    () => (result ? getNextStepRecommendations(result, motion, completedLessons) : []),
    [result, motion, completedLessons],
  );

  if (!result) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          seal="空"
          title="未找到该次练习报告"
          description="该练习记录可能已被清除，或尚未完成结算。您可以前往陪练大厅开启新练习。"
          action={
            <Link to="/coach">
              <Button variant="primary">返回陪练大厅</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const sortedJoints = (Object.entries(result.jointScores) as [JointName, number][])
    .filter(([, v]) => typeof v === 'number')
    .sort((a, b) => a[1] - b[1]);

  const activeReflection = reflection ?? templateReflection;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 pb-12 sm:px-6">
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link
            to="/coach"
            aria-label="返回陪练大厅"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-paper-elevated text-ink hover:border-vermilion/40"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-xl font-bold text-ink sm:text-2xl">
                陪练结算报告
              </h1>
              <Badge variant="indigo" size="sm">
                {MODE_META[result.mode].title}
              </Badge>
            </div>
            <p className="text-xs text-ink-muted">
              {motion?.name ?? result.motionId} ·{' '}
              {new Date(result.startedAt).toLocaleString('zh-CN')}
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          leftIcon={<Settings2 className="h-3.5 w-3.5" />}
          onClick={() => setSettingsOpen(true)}
        >
          AI 点评设置
        </Button>
      </div>

      {/* Hero Score & Animated 朱红印章 S/A/B/C Rank */}
      <Card
        variant="elevated"
        className="overflow-hidden border-vermilion/25 bg-gradient-to-br from-paper-elevated via-paper-elevated to-vermilion-soft/35"
      >
        <CardContent className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            {/* Animated Vermilion Seal Stamp */}
            <fm.div
              initial={{ scale: 2.1, rotate: -18, opacity: 0 }}
              animate={{ scale: 1, rotate: -6, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 280, damping: 18 }}
              className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-vermilion bg-vermilion-soft/75 text-vermilion shadow-md"
              data-testid="report-grade-seal"
            >
              <span className="font-serif text-5xl font-bold leading-none">
                {result.grade}
              </span>
              <span className="mt-1 font-serif text-[11px] tracking-widest">舞韵评级</span>
            </fm.div>

            <div className="space-y-2 text-center sm:text-left">
              <div className="flex items-center justify-center gap-1.5 sm:justify-start">
                {[1, 2, 3].map((n) => (
                  <fm.span
                    key={n}
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.08 * n, type: 'spring', stiffness: 420, damping: 22 }}
                  >
                    <Star
                      className={cn(
                        'h-6 w-6',
                        result.stars >= n ? 'fill-gold text-gold' : 'text-ink/15',
                      )}
                    />
                  </fm.span>
                ))}
                <span className="ml-1 text-xs font-medium text-ink-muted">
                  {result.stars} / 3 星
                </span>
              </div>

              <h2 className="font-serif text-xl font-bold text-ink">
                {activeReflection?.headline ?? '练习完成'}
              </h2>

              <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-ink-muted sm:justify-start">
                <span className="inline-flex items-center gap-1">
                  <Flame className="h-3.5 w-3.5 text-vermilion" aria-hidden="true" />
                  最高连击 <strong className="text-ink">{result.maxCombo}</strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-indigo" aria-hidden="true" />
                  时长 <strong className="text-ink">{result.durationSec} 秒</strong>
                </span>
                {recording?.stabilityScore !== undefined && (
                  <span className="inline-flex items-center gap-1">
                    <Activity className="h-3.5 w-3.5 text-jade" aria-hidden="true" />
                    定格稳定度{' '}
                    <strong className="text-ink">{recording.stabilityScore}%</strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          <ProgressRing
            value={result.score}
            size={104}
            strokeWidth={8}
            tone={
              result.score >= 85
                ? 'jade'
                : result.score >= 68
                  ? 'gold'
                  : 'vermilion'
            }
            label={
              <span className="font-serif text-2xl font-bold text-ink">
                {result.score}
              </span>
            }
            sublabel="综合得分"
          />
        </CardContent>
      </Card>

      {/* Rhythm Hit Breakdown (if rhythm mode) */}
      {recording?.rhythmCounts && (
        <Card variant="elevated" padding="sm">
          <CardContent className="grid grid-cols-4 gap-2 text-center">
            <div className="rounded-xl bg-gold-soft/60 p-2.5">
              <div className="text-[11px] font-medium text-gold">PERFECT</div>
              <div className="mt-0.5 font-serif text-xl font-bold text-ink">
                {recording.rhythmCounts.perfect}
              </div>
            </div>
            <div className="rounded-xl bg-jade-soft/60 p-2.5">
              <div className="text-[11px] font-medium text-jade">GREAT</div>
              <div className="mt-0.5 font-serif text-xl font-bold text-ink">
                {recording.rhythmCounts.great}
              </div>
            </div>
            <div className="rounded-xl bg-indigo-soft/60 p-2.5">
              <div className="text-[11px] font-medium text-indigo">GOOD</div>
              <div className="mt-0.5 font-serif text-xl font-bold text-ink">
                {recording.rhythmCounts.good}
              </div>
            </div>
            <div className="rounded-xl bg-vermilion-soft/60 p-2.5">
              <div className="text-[11px] font-medium text-vermilion">MISS</div>
              <div className="mt-0.5 font-serif text-xl font-bold text-ink">
                {recording.rhythmCounts.miss}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Body Heatmap + Joint Breakdown & Improvement Suggestions */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card variant="elevated" className="lg:col-span-5">
          <CardHeader className="mb-3">
            <CardTitle className="text-base">人体关节热力图</CardTitle>
            <CardDescription>
              直观定位最需加强的身体部位，点击节点查看发力提示
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BodyHeatmap jointScores={result.jointScores} />
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-7">
          {/* Top Feedback / Improvement Suggestions */}
          <Card variant="elevated">
            <CardHeader className="mb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Award className="h-4 w-4 text-vermilion" aria-hidden="true" />
                重点改进建议
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {result.feedback.map((tip, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-paper-subtle/60 px-3.5 py-2.5 text-sm text-ink"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-vermilion-soft font-serif text-xs font-bold text-vermilion">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{tip}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Per-joint Score Bars */}
          <Card variant="elevated">
            <CardHeader className="mb-3">
              <CardTitle className="text-base">各关节得分明细（薄弱项置顶）</CardTitle>
            </CardHeader>
            <CardContent>
              {sortedJoints.length === 0 ? (
                <p className="text-xs text-ink-muted">本次练习未采集到足够清晰的关节数据。</p>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {sortedJoints.slice(0, 10).map(([joint, val]) => (
                    <div key={joint} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-ink">
                          {JOINT_LABELS_ZH[joint]}
                        </span>
                        <span
                          className="font-serif font-semibold"
                          style={{ color: scoreToHeatColor(val) }}
                        >
                          {val} 分
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-paper-subtle">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${val}%`,
                            backgroundColor: scoreToHeatColor(val),
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Side-by-side Frame-Synced Replay (when recorded) */}
      {recording && recording.frames.length > 0 && (
        <ReplayCompare recording={recording} motion={motion} />
      )}

      {/* AI Coach Reflection (Deterministic Template + Optional Local/Custom LLM) */}
      {activeReflection && (
        <Card variant="elevated">
          <CardHeader className="mb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
                AI 教练复盘点评
              </CardTitle>
              <div className="flex items-center gap-2">
                <Badge
                  variant={activeReflection.source === 'llm' ? 'gold' : 'jade'}
                  size="sm"
                >
                  {activeReflection.source === 'llm'
                    ? `大模型 · ${activeReflection.modelUsed ?? 'LLM'}`
                    : '离线本地点评'}
                </Badge>
                {settings.llmEnabled ? (
                  <Button
                    size="sm"
                    variant="outline"
                    loading={llmLoading}
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={() => void handleGenerateLlm()}
                  >
                    生成大模型点评
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSettingsOpen(true)}
                  >
                    配置可选大模型
                  </Button>
                )}
              </div>
            </div>
            <CardDescription className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-jade" aria-hidden="true" />
              仅基于本地数值评分生成复盘，摄像头视频永不离开设备。
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {activeReflection.fallbackNotice && (
              <div className="rounded-xl bg-gold-soft/60 px-3.5 py-2 text-xs text-ink">
                {activeReflection.fallbackNotice}
              </div>
            )}

            <p className="text-sm leading-relaxed text-ink">{activeReflection.summary}</p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-jade/25 bg-jade-soft/35 p-3.5">
                <div className="mb-2 flex items-center gap-1.5 font-serif text-sm font-semibold text-jade">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  本次亮点
                </div>
                <ul className="space-y-1.5 text-xs leading-relaxed text-ink">
                  {activeReflection.strengths.map((s, i) => (
                    <li key={i}>• {s}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-vermilion/25 bg-vermilion-soft/35 p-3.5">
                <div className="mb-2 flex items-center gap-1.5 font-serif text-sm font-semibold text-vermilion">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  针对性精修练习
                </div>
                <ul className="space-y-1.5 text-xs leading-relaxed text-ink">
                  {activeReflection.drills.map((d, i) => (
                    <li key={i}>• {d}</li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Adaptive Next-Step Recommendations */}
      {recommendations.length > 0 && (
        <section aria-label="下一步练习推荐" className="space-y-3">
          <SectionHeader
            title="自适应下一步建议"
            subtitle="根据本次评分与学习进度，为您定制接下来的练学衔接"
          />
          <div className="grid gap-3 md:grid-cols-3">
            {recommendations.map((rec, idx) => (
              <Card
                key={`${rec.to}-${idx}`}
                variant="elevated"
                padding="sm"
                className="flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <Badge variant={idx === 0 ? 'vermilion' : 'indigo'} size="sm">
                    {rec.badge}
                  </Badge>
                  <h3 className="font-serif text-base font-semibold text-ink">
                    {rec.title}
                  </h3>
                  <p className="text-xs text-ink-muted">{rec.subtitle}</p>
                  <p className="rounded-lg bg-paper-subtle/75 p-2 text-[11px] text-ink-muted">
                    {rec.reason}
                  </p>
                </div>

                <Link to={rec.to} className="mt-3 block">
                  <Button
                    fullWidth
                    size="sm"
                    variant={idx === 0 ? 'primary' : 'outline'}
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  >
                    {rec.ctaLabel}
                  </Button>
                </Link>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Bottom Action Footer */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link to={`/coach/session/${result.motionId}?mode=${result.mode}`}>
          <Button variant="primary" size="lg" leftIcon={<RotateCcw className="h-4 w-4" />}>
            再练一次
          </Button>
        </Link>
        {result.mode !== 'diagnose' && (
          <Link to={`/coach/session/${result.motionId}?mode=diagnose`}>
            <Button variant="secondary" size="lg" leftIcon={<Activity className="h-4 w-4" />}>
              开启镜面诊断
            </Button>
          </Link>
        )}
        <Link to="/coach">
          <Button variant="outline" size="lg">
            返回陪练大厅
          </Button>
        </Link>
      </div>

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
