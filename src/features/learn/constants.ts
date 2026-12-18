import type { DanceSystem, PracticeSpec, WidgetId } from '@/core/types';
import type { BadgeVariant } from '@/components/ui';

export interface DanceSystemMeta {
  id: DanceSystem;
  label: string;
  shortLabel: string;
  seal: string;
  badgeVariant: BadgeVariant;
  description: string;
}

export const DANCE_SYSTEM_ORDER: DanceSystem[] = [
  'foundation',
  'classical-jixun',
  'classical-shenyun',
  'hantang',
  'dunhuang',
  'folk',
  'grading',
];

export const DANCE_SYSTEM_META: Record<DanceSystem, DanceSystemMeta> = {
  foundation: {
    id: 'foundation',
    label: '基础与科学训练',
    shortLabel: '成人基础',
    seal: '基',
    badgeVariant: 'jade',
    description: '身体认知、安全热身、科学柔韧与舞乐入门',
  },
  'classical-jixun': {
    id: 'classical-jixun',
    label: '中国古典舞基训',
    shortLabel: '古典基训',
    seal: '训',
    badgeVariant: 'indigo',
    description: '地面、把杆、中间与跳转翻的成人科学适配',
  },
  'classical-shenyun': {
    id: 'classical-shenyun',
    label: '中国古典舞身韵',
    shortLabel: '古典身韵',
    seal: '韵',
    badgeVariant: 'vermilion',
    description: '提沉冲靠含腆移、手眼身法步与经典短组合',
  },
  hantang: {
    id: 'hantang',
    label: '汉唐古典舞',
    shortLabel: '汉唐古典',
    seal: '汉',
    badgeVariant: 'gold',
    description: '溯源汉唐乐舞气韵，体验子午相与宽袖行步',
  },
  dunhuang: {
    id: 'dunhuang',
    label: '敦煌舞',
    shortLabel: '敦煌飞天',
    seal: '敦',
    badgeVariant: 'gold',
    description: '石窟壁画静态塑形与三道弯、反弹琵琶韵律',
  },
  folk: {
    id: 'folk',
    label: '中国民族民间舞',
    shortLabel: '民族民间',
    seal: '民',
    badgeVariant: 'vermilion',
    description: '汉族秧歌花灯与藏、蒙、维、朝、傣等民族风情',
  },
  grading: {
    id: 'grading',
    label: '中国舞考级体系',
    shortLabel: '考级体系',
    seal: '考',
    badgeVariant: 'indigo',
    description: '参照北舞考级体系结构与成人系统进阶参考',
  },
};

export interface LevelMeta {
  level: 1 | 2 | 3 | 4;
  label: string;
  badgeVariant: BadgeVariant;
}

export const LEVEL_ORDER: Array<1 | 2 | 3 | 4> = [1, 2, 3, 4];

export const LEVEL_META: Record<1 | 2 | 3 | 4, LevelMeta> = {
  1: { level: 1, label: '入门', badgeVariant: 'jade' },
  2: { level: 2, label: '初级', badgeVariant: 'indigo' },
  3: { level: 3, label: '中级', badgeVariant: 'gold' },
  4: { level: 4, label: '高级', badgeVariant: 'vermilion' },
};

export const PRACTICE_MODE_META: Record<
  PracticeSpec['mode'],
  { label: string; shortLabel: string; description: string }
> = {
  follow: {
    label: '跟练模式',
    shortLabel: '跟练',
    description: '跟随 3D 示范同步起舞，实时对比体态与节拍连击',
  },
  hold: {
    label: '定点定格',
    shortLabel: '定点',
    description: '保持关键舞姿定格，精准检验身体线条与稳定性',
  },
  rhythm: {
    label: '节奏闯关',
    shortLabel: '节奏闯关',
    description: '踩准节拍窗口命中关键姿态，挑战高分连击',
  },
};

export const CAMERA_VIEW_LABELS: Record<'front' | 'side' | 'back' | 'top', string> = {
  front: '正面视角',
  side: '侧面视角',
  back: '背面视角',
  top: '俯视视角',
};

export const WIDGET_LABELS: Record<WidgetId, { title: string; description: string }> = {
  'rhythm-tap': {
    title: '节奏感训练',
    description: '跟随中国舞常见拍号与民族鼓点敲击节拍',
  },
  'hand-shape': {
    title: '手型实验室',
    description: '拆解兰花掌、兰花指、虎口掌、剑指、孔雀手等经典手型',
  },
  'direction-points': {
    title: '八个方位点',
    description: '掌握舞台 1 点至 8 点的方向感与转身方位',
  },
  'circle-trace': {
    title: '圆的轨迹',
    description: '沿平圆、立圆、8 字圆描绘身韵圆融轨迹',
  },
  'breath-tichen': {
    title: '呼吸与提沉',
    description: '配合呼吸引导体会古典舞身韵的提、沉韵律',
  },
  'pose-puzzle': {
    title: '姿态拼图',
    description: '调整上肢与下肢姿态匹配经典中国舞基础造型',
  },
  'style-quiz': {
    title: '舞种风格辨识',
    description: '从体态、节奏与动律特征辨识各民族与古典舞风格',
  },
  'balance-lab': {
    title: '重心与平衡实验',
    description: '观察不同舞步支撑面下的重心投影与移动规律',
  },
};
