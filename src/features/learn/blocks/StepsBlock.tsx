import type { ReactElement } from 'react';
import { Box, ListOrdered } from 'lucide-react';
import type { Block } from '@/core/types';
import { getMotion } from '@/content/motions';
import { PoseFigure } from '@/features/motion3d';
import { Badge, Card, cn } from '@/components/ui';
import { InlineRichText } from '../components/InlineRichText';

type StepsBlockData = Extract<Block, { type: 'steps' }>;

export interface StepsBlockProps {
  block: StepsBlockData;
  activeMotionId?: string;
  onActivateMotion: (motionId: string, t?: number) => void;
}

export function StepsBlock({
  block,
  activeMotionId,
  onActivateMotion,
}: StepsBlockProps): ReactElement {
  return (
    <Card variant="elevated" padding="md">
      <div className="mb-4 flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-soft text-indigo">
          <ListOrdered className="h-4 w-4" />
        </span>
        <h3 className="font-serif text-base font-semibold tracking-wide text-ink">
          {block.title ?? '动作分步拆解'}
        </h3>
        <Badge variant="outline" className="ml-auto">
          共 {block.steps.length} 步
        </Badge>
      </div>

      <ol className="relative space-y-3.5">
        {block.steps.map((step, index) => {
          const motion = step.motionId ? getMotion(step.motionId) : undefined;
          const isStepActive = Boolean(step.motionId && activeMotionId === step.motionId);

          return (
            <li
              key={index}
              className={cn(
                'relative flex flex-col gap-3 rounded-xl border border-border bg-paper/65 p-3.5 sm:flex-row sm:items-start sm:p-4 transition-colors',
                isStepActive && 'border-vermilion/45 bg-vermilion-soft/20',
              )}
            >
              {/* Step Number + Content */}
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-vermilion font-serif text-xs font-semibold text-white shadow-xs">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-serif text-[15px] font-semibold text-ink">
                      {step.title}
                    </h4>
                    {step.count && (
                      <Badge variant="seal" size="sm">
                        {step.count}
                      </Badge>
                    )}
                    {typeof step.t === 'number' && !step.count && (
                      <Badge variant="gold" size="sm">
                        第 {step.t} 拍
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                    <InlineRichText text={step.detail} />
                  </p>
                  {step.motionId && (
                    <div className="mt-2.5">
                      <button
                        type="button"
                        onClick={() => onActivateMotion(step.motionId!, step.t)}
                        className={cn(
                          'inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer',
                          isStepActive
                            ? 'border-vermilion/40 bg-vermilion-soft text-vermilion'
                            : 'border-border bg-paper-elevated text-ink-muted hover:border-vermilion/35 hover:text-ink',
                        )}
                      >
                        <Box className="h-3.5 w-3.5" />
                        <span>
                          {isStepActive
                            ? `3D 示范同步：${motion?.name ?? step.motionId}`
                            : `查看 3D 示范：${motion?.name ?? step.motionId}`}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Optional 2D Pose Preview */}
              {step.motionId && (
                <button
                  type="button"
                  onClick={() => onActivateMotion(step.motionId!, step.t)}
                  aria-label={`在 3D 视图中查看 ${motion?.name ?? step.title}`}
                  className="group flex shrink-0 items-center justify-center self-center rounded-xl border border-border bg-paper-elevated p-2 transition-colors hover:border-vermilion/40 cursor-pointer sm:self-start"
                >
                  <PoseFigure motionId={step.motionId} t={step.t} size={76} />
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
