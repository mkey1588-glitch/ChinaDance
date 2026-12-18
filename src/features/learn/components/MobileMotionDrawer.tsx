import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { Box, ChevronDown, ChevronUp, ExternalLink, Sparkles } from 'lucide-react';
import { getMotion } from '@/content/motions';
import type { PracticeSpec } from '@/core/types';
import { Badge, Card } from '@/components/ui';
import type { LessonMotionRef } from '../utils/motionRefs';
import type { ActiveMotionSelection } from './DesktopMotionPanel';
import { LazyMotionPlayer } from './LazyMotionPlayer';

export interface MobileMotionDrawerProps {
  motions: LessonMotionRef[];
  active: ActiveMotionSelection;
  open: boolean;
  onToggleOpen: () => void;
  onSelectMotion: (motionId: string, view?: 'front' | 'side' | 'back' | 'top') => void;
  practice?: PracticeSpec;
}

export function MobileMotionDrawer({
  motions,
  active,
  open,
  onToggleOpen,
  onSelectMotion,
  practice,
}: MobileMotionDrawerProps): ReactElement {
  const motionData = getMotion(active.motionId);
  const activeRef = motions.find((m) => m.motionId === active.motionId);
  const title = motionData?.name ?? activeRef?.label ?? active.motionId;
  const view = active.view ?? activeRef?.view ?? 'front';
  const coachMode = practice?.motionId === active.motionId ? practice.mode : 'follow';

  return (
    <div id="mobile-motion-drawer" className="mb-5 lg:hidden">
      <Card variant="elevated" padding="none" className="overflow-hidden border-vermilion/20">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={open}
          className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-paper-subtle/50 cursor-pointer"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-vermilion-soft text-vermilion">
              <Box className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-serif text-sm font-semibold text-ink truncate">
                  3D 动作示范 · {title}
                </span>
                {motions.length > 1 && (
                  <Badge variant="default" size="sm">
                    {motions.length} 个动作
                  </Badge>
                )}
              </div>
              <p className="text-xs text-ink-muted">
                {open ? '点击收起 3D 示范以专注阅读' : '点击展开交互式 3D 动作分解与视角切换'}
              </p>
            </div>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-paper-subtle text-ink-muted">
            {open ? <ChevronUp className="h-4.5 w-4.5" /> : <ChevronDown className="h-4.5 w-4.5" />}
          </span>
        </button>

        {open && (
          <div className="border-t border-border">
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
                          ? 'bg-vermilion text-white'
                          : 'border border-border bg-paper-elevated text-ink-muted'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="p-3">
              <LazyMotionPlayer
                key={`mobile:${active.motionId}:${view}:${active.t ?? 'start'}:${active.requestKey}`}
                motionId={active.motionId}
                initialView={view}
                initialTime={active.t}
                showExpandLink={false}
                compact
                className="min-h-[260px]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-paper-subtle/40 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5">
                {motionData && (
                  <>
                    <Badge variant="indigo">{motionData.meter}</Badge>
                    <Badge variant="gold">{motionData.bpm} BPM</Badge>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to={`/motion/${encodeURIComponent(active.motionId)}`}
                  className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-paper-elevated px-3 text-xs font-medium text-ink"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>全屏</span>
                </Link>
                <Link
                  to={`/coach/session/${encodeURIComponent(active.motionId)}?mode=${coachMode}`}
                  className="inline-flex min-h-11 items-center gap-1 rounded-lg bg-vermilion px-3 text-xs font-medium text-white"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>AI 陪练</span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
