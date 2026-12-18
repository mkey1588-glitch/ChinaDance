import type { DanceSystem } from '@/core/types';

export type CardRarity = 'common' | 'rare' | 'epic';

export interface DanceCard {
  id: string;
  title: string;
  subtitle: string;
  system: DanceSystem;
  rarity: CardRarity;
  motionId: string;
  poem: string;
  unlockHint: string;
  minPracticeScore?: number;
}

export const CARD_RARITY_META: Record<
  CardRarity,
  { label: string; sealLabel: string; badgeVariant: 'default' | 'vermilion' | 'gold' }
> = {
  common: { label: '墨韵', sealLabel: '墨', badgeVariant: 'default' },
  rare: { label: '朱印', sealLabel: '朱', badgeVariant: 'vermilion' },
  epic: { label: '泥金', sealLabel: '金', badgeVariant: 'gold' },
};

export const DANCE_CARDS: readonly DanceCard[] = [
  // Positions & Arm Positions (4)
  {
    id: 'card-pos-zhengbu',
    title: '正步立身',
    subtitle: '基础脚位 · 立身之始',
    system: 'classical-jixun',
    rarity: 'common',
    motionId: 'pos-zhengbu',
    poem: '双足并立中正稳，百会领起一线牵。',
    unlockHint: '完成含「正步」的课程，或 AI 陪练该动作 ≥ 70 分',
  },
  {
    id: 'card-pos-dingzi',
    title: '丁字步',
    subtitle: '基础脚位 · 收放之根',
    system: 'classical-jixun',
    rarity: 'common',
    motionId: 'pos-dingzi',
    poem: '前脚外开后跟抵，含蓄收放见根基。',
    unlockHint: '完成含「丁字步」的课程，或 AI 陪练该动作 ≥ 70 分',
  },
  {
    id: 'card-arm-shanbang',
    title: '山膀',
    subtitle: '古典手位 · 沉肩坠肘',
    system: 'classical-jixun',
    rarity: 'common',
    motionId: 'arm-shanbang',
    poem: '沉肩坠肘圆如抱，气贯指尖势自开。',
    unlockHint: '完成含「山膀」的课程，或 AI 陪练该动作 ≥ 70 分',
  },
  {
    id: 'card-arm-shunfengqi',
    title: '顺风旗',
    subtitle: '古典手位 · 亭亭舒展',
    system: 'classical-jixun',
    rarity: 'rare',
    motionId: 'arm-shunfengqi',
    poem: '一臂托天一臂展，眼随掌势望长风。',
    unlockHint: '完成含「顺风旗」的课程，或 AI 陪练该动作 ≥ 70 分',
  },

  // Classical Shenyun (6)
  {
    id: 'card-sy-tichen',
    title: '提沉',
    subtitle: '古典身韵 · 气息之源',
    system: 'classical-shenyun',
    rarity: 'common',
    motionId: 'sy-tichen',
    poem: '吸气上提如拔竹，呼气下沉意归田。',
    unlockHint: '完成含「提沉」的课程，或 AI 陪练该动作 ≥ 70 分',
  },
  {
    id: 'card-sy-chongkao',
    title: '冲靠',
    subtitle: '古典身韵 · 拧倾韵味',
    system: 'classical-shenyun',
    rarity: 'rare',
    motionId: 'sy-chongkao',
    poem: '拧倾前冲含蓄力，斜身微靠韵悠长。',
    unlockHint: '完成含「冲靠」的课程，或 AI 陪练该动作 ≥ 70 分',
  },
  {
    id: 'card-sy-hantian',
    title: '含腆',
    subtitle: '古典身韵 · 吐纳开合',
    system: 'classical-shenyun',
    rarity: 'rare',
    motionId: 'sy-hantian',
    poem: '含胸收拢蓄内劲，腆胸舒展纳清风。',
    unlockHint: '完成含「含腆」的课程，或 AI 陪练该动作 ≥ 70 分',
  },
  {
    id: 'card-sy-yunshou',
    title: '云手',
    subtitle: '古典身韵 · 平圆行云',
    system: 'classical-shenyun',
    rarity: 'rare',
    motionId: 'sy-yunshou',
    poem: '双臂平圆划雾过，身随腕转似行云。',
    unlockHint: '完成含「云手」的课程，或 AI 陪练该动作 ≥ 70 分',
  },
  {
    id: 'card-sy-panwan',
    title: '盘腕',
    subtitle: '古典身韵 · 绕指生花',
    system: 'classical-shenyun',
    rarity: 'rare',
    motionId: 'sy-panwan',
    poem: '绕指轻翻花自绽，腕中藏圆韵无穷。',
    unlockHint: '完成含「盘腕」的课程，或 AI 陪练该动作 ≥ 70 分',
  },
  {
    id: 'card-sy-fenghuolun',
    title: '风火轮',
    subtitle: '古典身韵 · 立圆抡臂',
    system: 'classical-shenyun',
    rarity: 'epic',
    motionId: 'sy-fenghuolun',
    poem: '立圆抡臂势如虹，腰肋带动气贯通。',
    unlockHint: '完成含「风火轮」的课程，或 AI 陪练该动作 ≥ 75 分',
    minPracticeScore: 75,
  },

  // Classical Jixun (4)
  {
    id: 'card-jx-goubeng',
    title: '勾绷脚',
    subtitle: '古典基训 · 地面启蒙',
    system: 'classical-jixun',
    rarity: 'common',
    motionId: 'jx-goubeng',
    poem: '脚背延展如弯月，回勾有力筋骨明。',
    unlockHint: '完成含「勾绷脚」的课程，或 AI 陪练该动作 ≥ 70 分',
  },
  {
    id: 'card-jx-dun',
    title: '蹲',
    subtitle: '古典基训 · 把杆根基',
    system: 'classical-jixun',
    rarity: 'common',
    motionId: 'jx-dun',
    poem: '膝对脚尖慢沉降，起落匀柔弹力生。',
    unlockHint: '完成含「蹲」的课程，或 AI 陪练该动作 ≥ 70 分',
  },
  {
    id: 'card-jx-tanhai',
    title: '探海',
    subtitle: '古典基训 · 舞姿控制',
    system: 'classical-jixun',
    rarity: 'epic',
    motionId: 'jx-tanhai',
    poem: '俯身亮掌后腿展，如燕掠海定乾坤。',
    unlockHint: '完成含「探海」的课程，或 AI 陪练该动作 ≥ 75 分',
    minPracticeScore: 75,
  },
  {
    id: 'card-jx-pingzhuan',
    title: '平转',
    subtitle: '古典基训 · 旋转技巧',
    system: 'classical-jixun',
    rarity: 'epic',
    motionId: 'jx-pingzhuan',
    poem: '留头甩头轴如柱，足尖轻点若游龙。',
    unlockHint: '完成含「平转」的课程，或 AI 陪练该动作 ≥ 75 分',
    minPracticeScore: 75,
  },

  // Folk (8)
  {
    id: 'card-fk-db-raohua',
    title: '东北秧歌 · 绕花',
    subtitle: '汉族民间 · 稳中带浪',
    system: 'folk',
    rarity: 'rare',
    motionId: 'fk-db-raohua',
    poem: '稳中带浪手绢飞，艮劲泼辣韵味浓。',
    unlockHint: '完成含「绕花」的东北秧歌课程，或 AI 陪练 ≥ 70 分',
  },
  {
    id: 'card-fk-jz-niu',
    title: '胶州秧歌 · 扭',
    subtitle: '汉族民间 · 韧中见脆',
    system: 'folk',
    rarity: 'rare',
    motionId: 'fk-jz-niu',
    poem: '辗转拧推三道弯，韧中见脆风采扬。',
    unlockHint: '完成含「胶州扭」的课程，或 AI 陪练 ≥ 70 分',
  },
  {
    id: 'card-fk-hd-wai',
    title: '云南花灯 · 崴',
    subtitle: '汉族民间 · 轻崴小颠',
    system: 'folk',
    rarity: 'common',
    motionId: 'fk-hd-wai',
    poem: '轻崴小颠似水波，彩扇摇春意轻盈。',
    unlockHint: '完成云南花灯相关课程，或 AI 陪练「崴」≥ 70 分',
  },
  {
    id: 'card-fk-zang-xianzi',
    title: '藏族 · 弦子',
    subtitle: '民族民间 · 长袖翩跹',
    system: 'folk',
    rarity: 'rare',
    motionId: 'fk-zang-xianzi',
    poem: '屈伸绵长一步一撩，长袖翩跹颂高原。',
    unlockHint: '完成藏族弦子相关课程，或 AI 陪练 ≥ 70 分',
  },
  {
    id: 'card-fk-meng-yingjian',
    title: '蒙古族 · 硬肩',
    subtitle: '民族民间 · 豪迈舒朗',
    system: 'folk',
    rarity: 'rare',
    motionId: 'fk-meng-yingjian',
    poem: '胸膛豪迈肩头颤，策马草原意气昂。',
    unlockHint: '完成蒙古族舞相关课程，或 AI 陪练「硬肩」≥ 70 分',
  },
  {
    id: 'card-fk-wei-yijing',
    title: '维吾尔族 · 移颈',
    subtitle: '民族民间 · 昂首灵动',
    system: 'folk',
    rarity: 'rare',
    motionId: 'fk-wei-yijing',
    poem: '昂首微颤眼神亮，移颈灵动乐声扬。',
    unlockHint: '完成维吾尔族舞相关课程，或 AI 陪练「移颈」≥ 70 分',
  },
  {
    id: 'card-fk-chx-huxi',
    title: '朝鲜族 · 呼吸',
    subtitle: '民族民间 · 鹤息悠长',
    system: 'folk',
    rarity: 'epic',
    motionId: 'fk-chx-huxi',
    poem: '鹤步轻移鹤息缓，动静之间韵深沉。',
    unlockHint: '完成朝鲜族舞相关课程，或 AI 陪练「呼吸律动」≥ 70 分',
  },
  {
    id: 'card-fk-dai-sandaowan',
    title: '傣族 · 三道弯',
    subtitle: '民族民间 · 孔雀清姿',
    system: 'folk',
    rarity: 'epic',
    motionId: 'fk-dai-sandaowan',
    poem: '曲颈收腰立姿柔，孔雀轻栖碧水边。',
    unlockHint: '完成傣族舞相关课程，或 AI 陪练「三道弯」≥ 70 分',
  },

  // Warmup / Foundation (2)
  {
    id: 'card-wu-shoulder',
    title: '活肩松颈',
    subtitle: '科学热身 · 唤醒上肢',
    system: 'foundation',
    rarity: 'common',
    motionId: 'wu-shoulder',
    poem: '绕肩舒颈除僵滞，柔润关节启新章。',
    unlockHint: '完成热身基础课程，或 AI 陪练「肩部热身」≥ 70 分',
  },
  {
    id: 'card-wu-hip',
    title: '髋部唤醒',
    subtitle: '科学热身 · 护膝润髋',
    system: 'foundation',
    rarity: 'common',
    motionId: 'wu-hip',
    poem: '温和画圆润髋臼，稳健护膝步步安。',
    unlockHint: '完成热身基础课程，或 AI 陪练「髋部热身」≥ 70 分',
  },
] as const;

const cardMap = new Map<string, DanceCard>(DANCE_CARDS.map((c) => [c.id, c]));
const cardsByMotion = new Map<string, DanceCard[]>();
for (const card of DANCE_CARDS) {
  const list = cardsByMotion.get(card.motionId) ?? [];
  list.push(card);
  cardsByMotion.set(card.motionId, list);
}

export function getDanceCard(id: string): DanceCard | undefined {
  return cardMap.get(id);
}

export function getDanceCardsForMotion(motionId: string): DanceCard[] {
  return cardsByMotion.get(motionId) ?? [];
}
