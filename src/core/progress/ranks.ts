export interface DanceRank {
  level: number; // 1..7
  name: string;
  shortSeal: string;
  minXp: number;
  motto: string;
  description: string;
  tone: 'indigo' | 'jade' | 'gold' | 'vermilion';
  sealColor: string;
}

export const DANCE_RANKS: readonly DanceRank[] = [
  {
    level: 1,
    name: '初入舞门',
    shortSeal: '初门',
    minXp: 0,
    motto: '立身端正，始知形韵之门',
    description: '建立正确体态与呼吸意识，迈出成人中国舞第一步。',
    tone: 'indigo',
    sealColor: '#4A5568',
  },
  {
    level: 2,
    name: '舒筋展骨',
    shortSeal: '展骨',
    minXp: 200,
    motto: '松肩沉气，渐通四肢百骸',
    description: '熟悉基本手位脚位与科学热身，关节灵活度稳步提升。',
    tone: 'indigo',
    sealColor: '#2F4F5F',
  },
  {
    level: 3,
    name: '气韵初生',
    shortSeal: '气韵',
    minXp: 600,
    motto: '一呼一吸，提沉自有章法',
    description: '领悟呼吸与动作的联动，能以气息带动躯干律动。',
    tone: 'jade',
    sealColor: '#3F7A68',
  },
  {
    level: 4,
    name: '身韵兼备',
    shortSeal: '身韵',
    minXp: 1400,
    motto: '形神相合，手眼身法步贯通',
    description: '兼顾基训功底与身韵神采，动作连贯且富有线条美感。',
    tone: 'gold',
    sealColor: '#B08A44',
  },
  {
    level: 5,
    name: '舞林雅士',
    shortSeal: '雅士',
    minXp: 2800,
    motto: '古典民间，各展风骨与韵致',
    description: '融汇多舞种风格与节奏特质，演绎张弛有度、风雅从容。',
    tone: 'vermilion',
    sealColor: '#8B2635',
  },
  {
    level: 6,
    name: '丹青入舞',
    shortSeal: '丹青',
    minXp: 5000,
    motto: '举手投足，如水墨挥洒画卷',
    description: '控制力与表现力炉火纯青，一招一式皆成写意画境。',
    tone: 'vermilion',
    sealColor: '#C8102E',
  },
  {
    level: 7,
    name: '大成宗师',
    shortSeal: '宗师',
    minXp: 8500,
    motto: '形意无界，心手合一自成气象',
    description: '深谙中国舞形神劲律之妙，久练成韵，自成一派风骨。',
    tone: 'gold',
    sealColor: '#C59B27',
  },
] as const;

export function getRankForXP(xp: number): DanceRank {
  const safeXp = Math.max(0, Number.isFinite(xp) ? xp : 0);
  let current = DANCE_RANKS[0];
  for (const rank of DANCE_RANKS) {
    if (safeXp >= rank.minXp) {
      current = rank;
    } else {
      break;
    }
  }
  return current;
}

export function getNextRank(xp: number): DanceRank | null {
  const current = getRankForXP(xp);
  return DANCE_RANKS.find((r) => r.level === current.level + 1) ?? null;
}

export interface RankProgress {
  current: DanceRank;
  next: DanceRank | null;
  xpInRank: number;
  xpNeededForNext: number;
  remainingXp: number;
  percent: number;
}

export function getRankProgress(xp: number): RankProgress {
  const safeXp = Math.max(0, Number.isFinite(xp) ? xp : 0);
  const current = getRankForXP(safeXp);
  const next = getNextRank(safeXp);

  if (!next) {
    return {
      current,
      next: null,
      xpInRank: safeXp - current.minXp,
      xpNeededForNext: 0,
      remainingXp: 0,
      percent: 100,
    };
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const xpInRank = Math.max(0, safeXp - current.minXp);
  const remainingXp = Math.max(0, next.minXp - safeXp);
  const percent = Math.min(100, Math.round((xpInRank / span) * 100));

  return {
    current,
    next,
    xpInRank,
    xpNeededForNext: span,
    remainingXp,
    percent,
  };
}
