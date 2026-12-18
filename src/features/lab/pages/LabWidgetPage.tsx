import type { ReactElement } from 'react';
import { Link, useParams } from 'react-router';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Sparkles,
  Star,
} from 'lucide-react';
import { useProgress } from '@/core/progress';
import { Badge, Card, EmptyState, cn } from '@/components/ui';
import { InteractiveWidget } from '../components/InteractiveWidget';
import { isValidWidgetId, widgetList, widgets } from '../registry';
import { useLabStore } from '../store';
import { scoreToStars } from '../types';

export function LabWidgetPage(): ReactElement {
  const { widgetId } = useParams<{ widgetId: string }>();
  const records = useLabStore((s) => s.records);
  const globalLabStats = useProgress((s) => s.labStats);

  if (!isValidWidgetId(widgetId)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          seal="空"
          title="未找到该互动实验"
          description="请返回中国舞实验室大厅，从 8 个专项微实验中选择一项开始练习。"
          action={
            <Link
              to="/lab"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-vermilion px-5 text-sm font-medium text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              返回实验室大厅
            </Link>
          }
        />
      </div>
    );
  }

  const meta = widgets[widgetId];
  const currentIdx = widgetList.findIndex((w) => w.id === widgetId);
  const prevWidget = widgetList[(currentIdx - 1 + widgetList.length) % widgetList.length];
  const nextWidget = widgetList[(currentIdx + 1) % widgetList.length];

  const rec = records[widgetId];
  const bestScore = Math.max(rec?.bestScore ?? 0, globalLabStats[widgetId]?.bestScore ?? 0);
  const stars = scoreToStars(bestScore);

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-5 sm:px-6 lg:py-8">
      {/* Top Breadcrumb & Best Record */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/lab"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-paper-elevated px-3.5 text-xs font-medium text-ink-muted transition-colors hover:border-vermilion/40 hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          返回实验室
        </Link>

        <div className="flex items-center gap-2">
          <Badge variant="vermilion" size="md">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            达标 +{meta.xpReward} XP
          </Badge>
          {bestScore > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold-soft px-3 py-1 text-xs font-medium text-gold">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={cn(
                      'h-3 w-3',
                      s <= stars ? 'fill-gold text-gold' : 'text-gold/30',
                    )}
                  />
                ))}
              </div>
              <span>最高 {bestScore} 分</span>
            </div>
          )}
        </div>
      </div>

      {/* Header */}
      <div className="flex items-start gap-3.5">
        <div className="wy-seal h-12 w-12 shrink-0 rounded-xl text-xl font-bold">
          {meta.sealChar}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-2xl font-bold text-ink sm:text-3xl">
              {meta.title}
            </h1>
            <Badge variant="indigo" size="md">
              {meta.categoryLabel}
            </Badge>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            {meta.trainingGoal}
          </p>
        </div>
      </div>

      {/* Main Interactive Widget Workspace */}
      <InteractiveWidget id={widgetId} inline={false} />

      {/* Practice Tips */}
      <Card variant="subtle" padding="md">
        <div className="flex items-center gap-2 text-xs font-semibold text-ink">
          <Lightbulb className="h-4 w-4 text-gold" aria-hidden="true" />
          训练小贴士
        </div>
        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-ink-muted">
          {meta.tips.map((tip) => (
            <li key={tip} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-vermilion/70" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </Card>

      {/* Prev / Next Lab Switcher */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        <Link
          to={`/lab/${prevWidget.id}`}
          className="flex min-h-14 items-center gap-2.5 rounded-2xl border border-border bg-paper-elevated px-3.5 py-2.5 transition-colors hover:border-vermilion/40"
        >
          <ChevronLeft className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-[11px] text-ink-faint">上一项实验</div>
            <div className="truncate font-serif text-sm font-semibold text-ink">
              {prevWidget.title}
            </div>
          </div>
        </Link>

        <Link
          to={`/lab/${nextWidget.id}`}
          className="flex min-h-14 items-center justify-end gap-2.5 rounded-2xl border border-border bg-paper-elevated px-3.5 py-2.5 text-right transition-colors hover:border-vermilion/40"
        >
          <div className="min-w-0">
            <div className="text-[11px] text-ink-faint">下一项实验</div>
            <div className="truncate font-serif text-sm font-semibold text-ink">
              {nextWidget.title}
            </div>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
