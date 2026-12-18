import type { ReactElement } from 'react';
import type { WidgetId, WidgetMeta } from '@/core/types';

export interface InteractiveWidgetProps {
  id: WidgetId;
  props?: Record<string, unknown>;
  inline?: boolean;
  className?: string;
}

export const widgets: Record<WidgetId, WidgetMeta> = {
  'rhythm-tap': {
    id: 'rhythm-tap',
    title: '节奏感训练',
    description: '跟随中国舞常见拍号与民族鼓点敲击节拍。',
  },
  'hand-shape': {
    id: 'hand-shape',
    title: '手型实验室',
    description: '拆解兰花掌、兰花指、虎口掌、剑指、孔雀手等经典手型。',
  },
  'direction-points': {
    id: 'direction-points',
    title: '八个方位点',
    description: '掌握舞台 1 点至 8 点的方向感与转身方位。',
  },
  'circle-trace': {
    id: 'circle-trace',
    title: '圆的轨迹',
    description: '沿平圆、立圆、8 字圆描绘身韵的圆融运动路线。',
  },
  'breath-tichen': {
    id: 'breath-tichen',
    title: '呼吸与提沉',
    description: '配合呼吸引导体会古典舞身韵的提、沉韵律。',
  },
  'pose-puzzle': {
    id: 'pose-puzzle',
    title: '姿态拼图',
    description: '调整上肢与下肢姿态匹配经典中国舞基础造型。',
  },
  'style-quiz': {
    id: 'style-quiz',
    title: '舞种风格辨识',
    description: '从体态、节奏与动律特征辨识各民族与古典舞风格。',
  },
  'balance-lab': {
    id: 'balance-lab',
    title: '重心与平衡实验',
    description: '观察不同舞步支撑面下的重心投影与移动规律。',
  },
};

export function InteractiveWidget({ id, className }: InteractiveWidgetProps): ReactElement {
  const meta = widgets[id];
  return (
    <div
      className={`rounded-2xl border border-ink/10 bg-paper-elevated p-5 text-sm text-ink-muted ${className ?? ''}`}
    >
      <div className="font-serif text-base font-medium text-ink">{meta?.title ?? id}</div>
      <p className="mt-1">{meta?.description ?? '交互实验室组件加载中…'}</p>
    </div>
  );
}

export function LabHubPage(): ReactElement {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-serif text-2xl font-semibold text-ink">中国舞实验室</h1>
      <p className="mt-2 text-sm text-ink-muted">正在建设 8 个互动微实验与节奏训练器…</p>
    </div>
  );
}

export function LabWidgetPage(): ReactElement {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="font-serif text-2xl font-semibold text-ink">互动实验</h1>
      <p className="mt-2 text-sm text-ink-muted">正在加载实验室项目…</p>
    </div>
  );
}
