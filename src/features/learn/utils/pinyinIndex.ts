export const ALPHABET = [
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
  'I',
  'J',
  'K',
  'L',
  'M',
  'N',
  'O',
  'P',
  'Q',
  'R',
  'S',
  'T',
  'U',
  'V',
  'W',
  'X',
  'Y',
  'Z',
] as const;

// Boundary characters for GB2312 / pinyin collation fallback when `pinyin` is omitted
const ZH_PINYIN_BOUNDARIES: Array<[string, string]> = [
  ['A', '阿'],
  ['B', '芭'],
  ['C', '擦'],
  ['D', '搭'],
  ['E', '蛾'],
  ['F', '发'],
  ['G', '噶'],
  ['H', '哈'],
  ['J', '击'],
  ['K', '喀'],
  ['L', '垃'],
  ['M', '妈'],
  ['N', '拿'],
  ['O', '哦'],
  ['P', '啪'],
  ['Q', '期'],
  ['R', '然'],
  ['S', '撒'],
  ['T', '塌'],
  ['W', '挖'],
  ['X', '昔'],
  ['Y', '压'],
  ['Z', '匝'],
];

const zhCollator = new Intl.Collator('zh-CN');

export function normalizePinyin(input?: string): string {
  if (!input) return '';
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function getPinyinInitial(term: string, pinyin?: string): string {
  const cleanPinyin = normalizePinyin(pinyin);
  if (cleanPinyin) {
    const match = cleanPinyin.match(/[a-z]/i);
    if (match) return match[0].toUpperCase();
  }

  const trimmed = term.trim();
  if (!trimmed) return '#';

  const asciiMatch = trimmed[0].match(/[a-z]/i);
  if (asciiMatch) return asciiMatch[0].toUpperCase();

  // Fallback for CJK characters without explicit pinyin
  const firstChar = trimmed[0];
  if (/[\u4e00-\u9fff]/.test(firstChar)) {
    let letter = 'A';
    for (const [key, boundary] of ZH_PINYIN_BOUNDARIES) {
      if (zhCollator.compare(firstChar, boundary) >= 0) {
        letter = key;
      } else {
        break;
      }
    }
    return letter;
  }

  return '#';
}
