import { useMemo, type ReactElement } from 'react';
import { courses } from '@/content';
import {
  getRecentDateKeys,
  parseLocalDateKey,
  toLocalDateKey,
  useProgress,
} from '@/core/progress';
import type { DanceSystem } from '@/core/types';
import { Badge, Card, ProgressBar, cn } from '@/components/ui';
import { SYSTEM_LABELS } from '../plan';

const WEEKDAY_SHORT = ['日', '一', '二', '三', '四', '五', '六'];

export function StatsCharts(): ReactElement {
  const dailyActivity = useProgress((s) => s.dailyActivity);
  const dailyGoalMin = useProgress((s) => s.dailyGoalMin);
  const practiceSessions = useProgress((s) => s.practiceSessions);
  const completedLessons = useProgress((s) => s.completedLessons);

  const todayKey = toLocalDateKey();

  // 1. 7-day minutes data
  const last7Days = useMemo(() => {
    const keys = getRecentDateKeys(7);
    return keys.map((key) => {
      const d = parseLocalDateKey(key);
      const act = dailyActivity[key];
      const mins = act?.minutes ?? 0;
      return {
        key,
        label: key === todayKey ? '今日' : `周${WEEKDAY_SHORT[d.getDay()]}`,
        minutes: mins,
        metGoal: mins >= dailyGoalMin,
      };
    });
  }, [dailyActivity, dailyGoalMin, todayKey]);

  const maxMinutes = Math.max(dailyGoalMin, ...last7Days.map((d) => d.minutes), 15);
  const weekTotalMin = last7Days.reduce((sum, d) => sum + d.minutes, 0);
  const weekGoalDays = last7Days.filter((d) => d.metGoal).length;

  // 2. Recent practice score trend (up to 12 oldest -> newest)
  const scorePoints = useMemo(() => {
    return [...practiceSessions]
      .slice(0, 12)
      .reverse()
      .map((s, idx) => ({
        idx,
        score: s.score,
        grade: s.grade,
        dateLabel: `${new Date(s.startedAt).getMonth() + 1}/${new Date(s.startedAt).getDate()}`,
      }));
  }, [practiceSessions]);

  const avgScore = useMemo(() => {
    if (scorePoints.length === 0) return 0;
    return Math.round(scorePoints.reduce((s, p) => s + p.score, 0) / scorePoints.length);
  }, [scorePoints]);

  // 3. 28-day ink activity heatmap
  const heatmapDays = useMemo(() => {
    const keys = getRecentDateKeys(28);
    return keys.map((key) => {
      const mins = dailyActivity[key]?.minutes ?? 0;
      let level: 0 | 1 | 2 | 3 = 0;
      if (mins >= dailyGoalMin) level = 3;
      else if (mins >= Math.max(5, Math.round(dailyGoalMin * 0.5))) level = 2;
      else if (mins > 0) level = 1;
      return { key, mins, level, isToday: key === todayKey };
    });
  }, [dailyActivity, dailyGoalMin, todayKey]);

  const activeDays28 = heatmapDays.filter((d) => d.mins > 0).length;
  const totalMin28 = heatmapDays.reduce((s, d) => s + d.mins, 0);

  // 4. Course system completion distribution
  const systemStats = useMemo(() => {
    const doneSet = new Set(completedLessons);
    const map = new Map<DanceSystem, { total: number; done: number }>();
    for (const c of courses) {
      const lessons = c.units.flatMap((u) => u.lessons);
      const prev = map.get(c.system) ?? { total: 0, done: 0 };
      prev.total += lessons.length;
      prev.done += lessons.filter((l) => doneSet.has(l.id)).length;
      map.set(c.system, prev);
    }
    const order: DanceSystem[] = [
      'foundation',
      'classical-jixun',
      'classical-shenyun',
      'hantang',
      'dunhuang',
      'folk',
      'grading',
    ];
    return order
      .map((sys) => {
        const entry = map.get(sys) ?? { total: 0, done: 0 };
        const percent = entry.total > 0 ? Math.round((entry.done / entry.total) * 100) : 0;
        return { system: sys, label: SYSTEM_LABELS[sys], ...entry, percent };
      })
      .filter((item) => item.total > 0);
  }, [completedLessons]);

  const goalLineY = 100 - Math.min(92, Math.round((dailyGoalMin / maxMinutes) * 84)) - 6;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* 7-day minutes bar chart */}
      <Card variant="elevated" padding="md">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-serif text-base font-semibold text-ink">近 7 日习舞时长</h3>
            <p className="mt-0.5 text-xs text-ink-muted">
              累计 {weekTotalMin} 分钟 · 达标 {weekGoalDays} / 7 天
            </p>
          </div>
          <Badge variant="outline" size="sm">
            目标 {dailyGoalMin} 分/日
          </Badge>
        </div>

        <div className="mt-4">
          <svg
            viewBox="0 0 320 132"
            className="h-36 w-full overflow-visible"
            role="img"
            aria-label="近 7 日习舞时长柱状图"
          >
            {/* Daily goal dashed line */}
            <line
              x1="8"
              y1={goalLineY}
              x2="312"
              y2={goalLineY}
              stroke="currentColor"
              strokeDasharray="4 4"
              strokeWidth="1"
              className="text-vermilion/55"
            />
            <text
              x="312"
              y={Math.max(10, goalLineY - 4)}
              textAnchor="end"
              className="fill-vermilion text-[9px] font-medium"
            >
              目标 {dailyGoalMin}m
            </text>

            {last7Days.map((d, i) => {
              const slotW = 304 / 7;
              const barW = 22;
              const cx = 8 + slotW * i + slotW / 2;
              const barH = d.minutes > 0 ? Math.max(6, Math.round((d.minutes / maxMinutes) * 84)) : 4;
              const y = 100 - barH;
              return (
                <g key={d.key}>
                  <rect
                    x={cx - barW / 2}
                    y={y}
                    width={barW}
                    height={barH}
                    rx={6}
                    className={cn(
                      'transition-all duration-300',
                      d.metGoal
                        ? 'fill-vermilion'
                        : d.minutes > 0
                          ? 'fill-indigo/80'
                          : 'fill-ink/10',
                    )}
                  />
                  {d.minutes > 0 && (
                    <text
                      x={cx}
                      y={y - 4}
                      textAnchor="middle"
                      className="fill-ink-muted text-[9px] font-medium tabular-nums"
                    >
                      {d.minutes}
                    </text>
                  )}
                  <text
                    x={cx}
                    y={118}
                    textAnchor="middle"
                    className={cn(
                      'text-[10px]',
                      d.key === todayKey ? 'fill-vermilion font-semibold' : 'fill-ink-faint',
                    )}
                  >
                    {d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </Card>

      {/* AI Practice Score Trend */}
      <Card variant="elevated" padding="md">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-serif text-base font-semibold text-ink">AI 陪练得分曲线</h3>
            <p className="mt-0.5 text-xs text-ink-muted">
              {scorePoints.length > 0
                ? `近 ${scorePoints.length} 次平均 ${avgScore} 分`
                : '完成 AI 陪练后自动绘出成长曲线'}
            </p>
          </div>
          {scorePoints.length > 0 && (
            <Badge variant="jade" size="sm">
              最高 {Math.max(...scorePoints.map((p) => p.score))} 分
            </Badge>
          )}
        </div>

        <div className="mt-4">
          {scorePoints.length >= 2 ? (
            <svg
              viewBox="0 0 320 132"
              className="h-36 w-full overflow-visible"
              role="img"
              aria-label="近期 AI 陪练得分趋势图"
            >
              {/* Horizontal guides */}
              {[60, 80, 100].map((v) => {
                const y = 104 - (v / 100) * 86;
                return (
                  <g key={v}>
                    <line
                      x1="22"
                      y1={y}
                      x2="312"
                      y2={y}
                      stroke="currentColor"
                      strokeDasharray={v === 80 ? '3 3' : undefined}
                      strokeWidth="0.75"
                      className="text-ink/10"
                    />
                    <text
                      x="18"
                      y={y + 3}
                      textAnchor="end"
                      className="fill-ink-faint text-[9px] tabular-nums"
                    >
                      {v}
                    </text>
                  </g>
                );
              })}

              {/* Area fill */}
              {(() => {
                const step = 280 / Math.max(1, scorePoints.length - 1);
                const coords = scorePoints.map((p, i) => ({
                  x: 28 + i * step,
                  y: 104 - (Math.max(0, Math.min(100, p.score)) / 100) * 86,
                  ...p,
                }));
                const lineD = coords
                  .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
                  .join(' ');
                const areaD = `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} 104 L ${coords[0].x.toFixed(1)} 104 Z`;
                return (
                  <>
                    <path d={areaD} className="fill-vermilion/10" />
                    <path
                      d={lineD}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-vermilion"
                    />
                    {coords.map((c) => (
                      <g key={c.idx}>
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r={3.8}
                          className={cn(
                            'stroke-paper-elevated stroke-2',
                            c.grade === 'S'
                              ? 'fill-gold'
                              : c.grade === 'A'
                                ? 'fill-vermilion'
                                : 'fill-indigo',
                          )}
                        />
                        {(c.idx === 0 ||
                          c.idx === coords.length - 1 ||
                          coords.length <= 6) && (
                          <text
                            x={c.x}
                            y={120}
                            textAnchor="middle"
                            className="fill-ink-faint text-[9px]"
                          >
                            {c.dateLabel}
                          </text>
                        )}
                      </g>
                    ))}
                  </>
                );
              })()}
            </svg>
          ) : (
            <div className="flex h-36 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-paper-subtle/40 px-4 text-center">
              <p className="font-serif text-sm text-ink">
                {scorePoints.length === 1
                  ? `已完成 1 次陪练（${scorePoints[0].score} 分）`
                  : '尚无陪练得分记录'}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                完成 2 次以上 AI 陪练后，这里将呈现你的精准度成长趋势。
              </p>
            </div>
          )}
        </div>
      </Card>

      {/* 28-day ink activity calendar heatmap */}
      <Card variant="elevated" padding="md">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-serif text-base font-semibold text-ink">28 日练功印记</h3>
            <p className="mt-0.5 text-xs text-ink-muted">
              活跃 {activeDays28} 天 · 累计 {totalMin28} 分钟
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-ink-faint">
            <span>浅</span>
            <span className="h-3 w-3 rounded-[3px] bg-paper-subtle border border-border" />
            <span className="h-3 w-3 rounded-[3px] bg-indigo/30" />
            <span className="h-3 w-3 rounded-[3px] bg-indigo/75" />
            <span className="h-3 w-3 rounded-[3px] bg-vermilion" />
            <span>达标</span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-2">
          {heatmapDays.map((d) => (
            <div
              key={d.key}
              title={`${d.key}：${d.mins} 分钟`}
              className={cn(
                'flex aspect-square items-center justify-center rounded-lg text-[10px] font-medium tabular-nums transition-transform',
                d.level === 0 && 'border border-border/70 bg-paper-subtle/60 text-ink-faint',
                d.level === 1 && 'bg-indigo/25 text-indigo',
                d.level === 2 && 'bg-indigo/75 text-white',
                d.level === 3 && 'bg-vermilion text-white shadow-xs',
                d.isToday && 'ring-2 ring-gold ring-offset-1 ring-offset-paper-elevated',
              )}
            >
              {d.mins > 0 ? d.mins : Number(d.key.slice(-2))}
            </div>
          ))}
        </div>
      </Card>

      {/* Dance System Course Breakdown */}
      <Card variant="elevated" padding="md">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-serif text-base font-semibold text-ink">体系修习分布</h3>
            <p className="mt-0.5 text-xs text-ink-muted">
              按北舞课程体系追踪各板块完成度
            </p>
          </div>
          <Badge variant="indigo" size="sm">
            已修 {completedLessons.length} 课
          </Badge>
        </div>

        {systemStats.length > 0 ? (
          <div className="mt-4 space-y-3">
            {systemStats.map((s) => (
              <div key={s.system} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-ink">{s.label}</span>
                  <span className="tabular-nums text-ink-muted">
                    {s.done} / {s.total} 课（{s.percent}%）
                  </span>
                </div>
                <ProgressBar
                  value={s.percent}
                  tone={
                    s.system === 'classical-shenyun' || s.system === 'classical-jixun'
                      ? 'vermilion'
                      : s.system === 'folk'
                        ? 'gold'
                        : s.system === 'foundation'
                          ? 'jade'
                          : 'indigo'
                  }
                  size="sm"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 flex h-32 items-center justify-center rounded-xl border border-dashed border-border bg-paper-subtle/40 px-4 text-center text-xs text-ink-muted">
            课程内容加载完成后，将在此自动展示古典基训、身韵与民族民间舞各体系修习进度。
          </div>
        )}
      </Card>
    </div>
  );
}
