import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { Box, ExternalLink, Sparkles } from 'lucide-react';
import { getMotion } from '@/content/motions';
import type { PracticeSpec } from '@/core/types';
import { Badge, Card } from '@/components/ui';
import type { LessonMotionRef } from '../utils/motionRefs';
import { CAMERA_VIEW_LABELS } from '../constants';
import { LazyMotionPlayer } from './LazyMotionPlayer';

export interface ActiveMotionSelection {
  motionId: string;
  view?: 'front' | 'side' | 'back' | 'top';
  t?: number;
  requestKey: number;
}

export interface DesktopMotionPanelProps {
  motions: LessonMotionRef[];
  active: ActiveMotionSelection;
  onSelectMotion: (motionId: string, view?: 'front' | 'side' | 'back' | 'top') => void;
  practice?: PracticeSpec;
}

export function DesktopMotionPanel({
  motions,
  active,
  onSelectMotion,
  practice,
}: DesktopMotionPanelProps): ReactElement {
  const motionData = getMotion(active.motionId);
  const activeRef = motions.find((m) => m.motionId === active.motionId);
  const title = motionData?.name ?? activeRef?.label ?? active.motionId;
  const view = active.view ?? activeRef?.view ?? 'front';
  const coachMode = practice?.motionId === active.motionId ? practice.mode : 'follow';

  return (
    <aside
      aria-label="3D 动作示范面板"
      className="hidden lg:block lg:sticky lg:top-6"
    >
      <Card variant="elevated" padding="none" className="overflow-hidden">
        {/* Panel Header */}
        <div className="flex items-center justify-between gap-2 border-b border-border bg-paper-subtle/50 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-vermilion-soft text-vermilion">
              <Box className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate font-serif text-sm font-semibold text-ink">
                3D 动作示范
              </div>
              <div className="truncate text-[11px] text-ink-faint">
                点击左侧动作卡片可即时切换
              </div>
            </div>
          </div>
          <Badge variant="outline" size="sm">
            {CAMERA_VIEW_LABELS[view]}
          </Badge>
        </div>

        {/* Motion Switcher Tabs when lesson has multiple motions */}
        {motions.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border bg-paper/60 px-3 py-2 no-scrollbar">
            {motions.map((item) => {
              const isSelected = item.motionId === active.motionId;
              return (
                <button
                  key={item.motionId}
                  type="button"
                  onClick={() => onSelectMotion(item.motionId, item.view)}
                  className={`min-h-11 shrink-0 rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-vermilion text-white shadow-xs'
                      : 'bg-paper-elevated text-ink-muted border border-border hover:border-vermilion/30 hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {/* 3D Player Canvas */}
        <div className="p-3">
          <LazyMotionPlayer
            key={`${active.motionId}:${view}:${active.t ?? 'start'}:${active.requestKey}`}
            motionId={active.motionId}
            initialView={view}
            initialTime={active.t}
            showExpandLink={false}
            compact
            className="min-h-[320px]"
          />
        </div>

        {/* Active Motion Info & Quick Links */}
        <div className="border-t border-border bg-paper-subtle/35 px-4 py-3.5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-serif text-base font-semibold text-ink">{title}</div>
              {motionData?.pinyin && (
                <div className="text-xs text-ink-faint">{motionData.pinyin}</div>
              )}
            </div>
            {motionData && (
              <div className="flex shrink-0 items-center gap-1.5">
                <Badge variant="indigo">{motionData.meter}</Badge>
                <Badge variant="gold">{motionData.bpm} BPM</Badge>
              </div>
            )}
          </div>

          {motionData?.description && (
            <p className="text-xs leading-relaxed text-ink-muted line-clamp-3">
              {motionData.description}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <Link
              to={`/motion/${encodeURIComponent(active.motionId)}`}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-paper-elevated px-3 text-xs font-medium text-ink transition-colors hover:border-vermilion/35 hover:text-vermilion"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>全屏精研</span>
            </Link>
            <Link
              to={`/coach/session/${encodeURIComponent(active.motionId)}?mode=${coachMode}`}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-vermilion px-3 text-xs font-medium text-white transition-all hover:brightness-110"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI 陪练</span>
            </Link>
          </div>
        </div>
      </Card>
    </aside>
  );
}
