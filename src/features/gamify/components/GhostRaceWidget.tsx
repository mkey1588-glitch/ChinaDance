import { useMemo, useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Flame, Ghost, Medal, Sparkles, Star } from 'lucide-react';
import { formatShortDate, useProgress } from '@/core/progress';
import { PoseFigure } from '@/features/motion3d';
import { Badge, Button, Card, cn } from '@/components/ui';
import { getMotionDisplayName } from '../plan';

const DEFAULT_GHOST_MOTIONS = ['sy-tichen', 'arm-shanbang', 'sy-yunshou', 'pos-zhengbu'] as const;

export function GhostRaceWidget(): ReactElement {
  const bestMotionScores = useProgress((s) => s.bestMotionScores);
  const practiceSessions = useProgress((s) => s.practiceSessions);
  const ghostWins = useProgress((s) => s.ghostWins);

  const motionChoices = useMemo(() => {
    const practiced = Object.values(bestMotionScores)
      .sort((a, b) => b.achievedAt - a.achievedAt)
      .map((m) => m.motionId);
    const merged = [...practiced];
    for (const fallback of DEFAULT_GHOST_MOTIONS) {
      if (!merged.includes(fallback)) merged.push(fallback);
    }
    return merged.slice(0, 8);
  }, [bestMotionScores]);

  const [selectedId, setSelectedId] = useState<string>(() => motionChoices[0] ?? 'sy-tichen');
  const activeMotionId = motionChoices.includes(selectedId) ? selectedId : motionChoices[0];

  const pb = bestMotionScores[activeMotionId];
  const sessionsForMotion = useMemo(
    () => practiceSessions.filter((s) => s.motionId === activeMotionId),
    [practiceSessions, activeMotionId],
  );
  const latest = sessionsForMotion[0];
  const prevBestBeforeLatest = useMemo(() => {
    if (sessionsForMotion.length < 2) return null;
    return sessionsForMotion.slice(1).reduce((max, s) => Math.max(max, s.score), 0);
  }, [sessionsForMotion]);

  const beatGhostOnLatest =
    Boolean(latest && prevBestBeforeLatest !== null && latest.score > prevBestBeforeLatest);
  const scoreDelta =
    latest && pb
      ? beatGhostOnLatest && prevBestBeforeLatest !== null
        ? latest.score - prevBestBeforeLatest
        : latest.score - pb.bestScore
      : 0;

  return (
    <Card variant="elevated" padding="md" className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-soft text-indigo">
              <Ghost className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-serif text-lg font-semibold text-ink">往日残影 · 自我竞速</h3>
              <p className="text-xs text-ink-muted">与自己历史最佳表现同台比肩，次次精进一分</p>
            </div>
          </div>
        </div>
        {ghostWins > 0 && (
          <Badge variant="gold" size="md">
            <Medal className="h-3.5 w-3.5" />
            已破纪录 {ghostWins} 次
          </Badge>
        )}
      </div>

      {/* Motion picker pills */}
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
        {motionChoices.map((mid) => {
          const hasPb = Boolean(bestMotionScores[mid]);
          const active = mid === activeMotionId;
          return (
            <button
              key={mid}
              type="button"
              onClick={() => setSelectedId(mid)}
              className={cn(
                'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer',
                active
                  ? 'border-vermilion bg-vermilion text-white'
                  : 'border-border bg-paper-subtle/70 text-ink-muted hover:border-ink/25 hover:text-ink',
              )}
            >
              <span>{getMotionDisplayName(mid)}</span>
              {hasPb && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] tabular-nums',
                    active ? 'bg-white/20 text-white' : 'bg-paper-elevated text-ink',
                  )}
                >
                  {bestMotionScores[mid].bestScore}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {pb && latest ? (
        <div className="mt-4 space-y-4">
          {/* Ghost vs Latest comparison grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-indigo/20 bg-indigo-soft/45 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-indigo">历史最佳残影</span>
                <Badge variant="seal" size="sm">
                  {pb.bestGrade} 级
                </Badge>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-serif text-3xl font-bold tabular-nums text-ink">
                  {pb.bestScore}
                </span>
                <span className="text-xs text-ink-muted">分</span>
                <div className="ml-auto flex items-center gap-0.5 text-gold">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={cn(
                        'h-3.5 w-3.5',
                        n <= pb.bestStars ? 'fill-current' : 'opacity-25',
                      )}
                    />
                  ))}
                </div>
              </div>
              <p className="mt-1.5 text-[11px] text-ink-muted">
                最高连击 {pb.bestCombo} · 共练 {pb.attempts} 次 · {formatShortDate(pb.achievedAt)}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-paper-subtle/50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink-muted">最近一次成绩</span>
                {beatGhostOnLatest ? (
                  <Badge variant="jade" size="sm">
                    <Sparkles className="h-3 w-3" />
                    超越残影 +{scoreDelta}
                  </Badge>
                ) : scoreDelta === 0 ? (
                  <Badge variant="gold" size="sm">
                    持平最佳纪录
                  </Badge>
                ) : (
                  <Badge variant="vermilion" size="sm">
                    距残影差 {Math.abs(scoreDelta)} 分
                  </Badge>
                )}
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-serif text-3xl font-bold tabular-nums text-ink">
                  {latest.score}
                </span>
                <span className="text-xs text-ink-muted">分</span>
                <span className="ml-auto text-xs text-ink-muted">
                  连击 {latest.maxCombo} · {latest.grade} 级
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-ink-muted">
                {formatShortDate(latest.startedAt)} · 本地记录可随时复盘
              </p>
            </div>
          </div>

          {/* 0-100 Comparative Ink Race Track */}
          <div className="rounded-xl border border-border/80 bg-paper-subtle/40 px-4 py-3.5">
            <div className="flex items-center justify-between text-[11px] text-ink-faint">
              <span>0</span>
              <span>60 · 合格</span>
              <span>80 · 良</span>
              <span>92 · S 级</span>
              <span>100</span>
            </div>
            <div className="relative mt-2.5 h-8">
              {/* Track rail */}
              <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-ink/10" />
              {/* S zone highlight */}
              <div
                className="absolute top-1/2 right-0 h-2 -translate-y-1/2 rounded-r-full bg-gold/30"
                style={{ width: '8%' }}
              />
              {/* Fill up to latest */}
              <div
                className="absolute top-1/2 left-0 h-2 -translate-y-1/2 rounded-full bg-gradient-to-r from-indigo/70 to-vermilion transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(4, latest.score))}%` }}
              />
              {/* Ghost PB Marker */}
              <div
                className="absolute top-0 bottom-0 flex -translate-x-1/2 flex-col items-center justify-center"
                style={{ left: `${Math.min(98, Math.max(2, pb.bestScore))}%` }}
                title={`历史最佳残影 ${pb.bestScore} 分`}
              >
                <span className="h-6 w-0.5 border-l-2 border-dashed border-indigo" />
                <span className="absolute -top-1 rounded bg-indigo px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap text-white shadow-xs">
                  残影 {pb.bestScore}
                </span>
              </div>
              {/* Latest Attempt Marker */}
              <div
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${Math.min(98, Math.max(2, latest.score))}%` }}
                title={`最近得分 ${latest.score} 分`}
              >
                <span className="block h-4 w-4 rounded-full border-2 border-paper-elevated bg-vermilion shadow-sm" />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <Link
              to={`/coach/report/${pb.sessionId}`}
              className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-ink-muted hover:text-vermilion"
            >
              查看最佳报告
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link to={`/coach/session/${activeMotionId}?mode=follow`}>
              <Button variant="primary" size="md" rightIcon={<Flame className="h-4 w-4" />}>
                挑战残影纪录
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-4 rounded-xl border border-dashed border-border bg-paper-subtle/40 p-4 sm:flex-row">
          <div className="shrink-0">
            <PoseFigure motionId={activeMotionId} size={84} className="bg-paper-elevated" />
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <p className="font-serif text-base font-semibold text-ink">
              尚未为「{getMotionDisplayName(activeMotionId)}」留下练功残影
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              完成首次 AI 陪练（支持无摄像头模拟演示），系统将在本地留存你的个人最高分标杆，后续每次练习都能与过去的自己实时竞速。
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              <Link to={`/coach/session/${activeMotionId}?mode=follow`}>
                <Button variant="primary" size="md" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  树立第一道残影
                </Button>
              </Link>
              <Link to={`/motion/${activeMotionId}`}>
                <Button variant="outline" size="md">
                  先看 3D 示范
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
