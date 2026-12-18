import type { ReactElement } from 'react';
import type { WidgetId } from '@/core/types';
import { Card } from '@/components/ui';
import { isValidWidgetId } from '../registry';
import type { LabCompletionResult } from '../types';
import { BalanceLabWidget } from '../widgets/BalanceLabWidget';
import { BreathTichenWidget } from '../widgets/BreathTichenWidget';
import { CircleTraceWidget } from '../widgets/CircleTraceWidget';
import { DirectionPointsWidget } from '../widgets/DirectionPointsWidget';
import { HandShapeWidget } from '../widgets/HandShapeWidget';
import { PosePuzzleWidget } from '../widgets/PosePuzzleWidget';
import { RhythmTapWidget } from '../widgets/RhythmTapWidget';
import { StyleQuizWidget } from '../widgets/StyleQuizWidget';

export interface InteractiveWidgetProps {
  id: WidgetId;
  props?: Record<string, unknown>;
  /** Defaults to true when embedded inside a lesson; LabWidgetPage passes false */
  inline?: boolean;
  className?: string;
  onComplete?: (result: LabCompletionResult) => void;
}

export function InteractiveWidget({
  id,
  props,
  inline = true,
  className,
  onComplete,
}: InteractiveWidgetProps): ReactElement {
  if (!isValidWidgetId(id)) {
    return (
      <Card variant="subtle" className={className}>
        <p className="text-sm text-ink-muted">未找到指定的互动实验组件：{String(id)}</p>
      </Card>
    );
  }

  const runtimeProps = { inline, config: props, onComplete };

  return (
    <div className={className}>
      {id === 'rhythm-tap' && <RhythmTapWidget {...runtimeProps} />}
      {id === 'hand-shape' && <HandShapeWidget {...runtimeProps} />}
      {id === 'direction-points' && <DirectionPointsWidget {...runtimeProps} />}
      {id === 'circle-trace' && <CircleTraceWidget {...runtimeProps} />}
      {id === 'breath-tichen' && <BreathTichenWidget {...runtimeProps} />}
      {id === 'pose-puzzle' && <PosePuzzleWidget {...runtimeProps} />}
      {id === 'style-quiz' && <StyleQuizWidget {...runtimeProps} />}
      {id === 'balance-lab' && <BalanceLabWidget {...runtimeProps} />}
    </div>
  );
}
