import type { ReactElement } from 'react';
import type { DanceSystem } from '@/core/types';
import { cn } from './cn';

export interface CourseCoverProps {
  title: string;
  subtitle?: string;
  system?: DanceSystem;
  coverStyle?: string;
  ethnicity?: string;
  level?: 1 | 2 | 3 | 4;
  imageSrc?: string;
  aspect?: 'wide' | 'card' | 'square';
  className?: string;
}

interface PaletteConfig {
  bgFrom: string;
  bgTo: string;
  hill1: string;
  hill2: string;
  accent: string;
  seal: string;
  label: string;
  motif: 'bamboo' | 'ribbon' | 'cloud' | 'apsara' | 'fan' | 'sealgrid';
}

const SYSTEM_PALETTES: Record<DanceSystem, PaletteConfig> = {
  foundation: {
    bgFrom: '#F3EEE3',
    bgTo: '#E1D9C9',
    hill1: '#355460',
    hill2: '#5B7883',
    accent: '#B08A44',
    seal: '基',
    label: '成人基础',
    motif: 'bamboo',
  },
  grading: {
    bgFrom: '#F5EFE2',
    bgTo: '#E6D9BE',
    hill1: '#7E352B',
    hill2: '#B08A44',
    accent: '#C8102E',
    seal: '考',
    label: '考级体系',
    motif: 'sealgrid',
  },
  'classical-jixun': {
    bgFrom: '#F1EFEA',
    bgTo: '#DAD5CA',
    hill1: '#23313C',
    hill2: '#4A5D6A',
    accent: '#C8102E',
    seal: '训',
    label: '古典基训',
    motif: 'bamboo',
  },
  'classical-shenyun': {
    bgFrom: '#F6F0E6',
    bgTo: '#E2D4C0',
    hill1: '#2F4F5F',
    hill2: '#6B5A4E',
    accent: '#C8102E',
    seal: '韵',
    label: '古典身韵',
    motif: 'ribbon',
  },
  hantang: {
    bgFrom: '#F4EAE0',
    bgTo: '#DCC0AB',
    hill1: '#7B2D26',
    hill2: '#A75D3B',
    accent: '#C8102E',
    seal: '汉',
    label: '汉唐古典',
    motif: 'cloud',
  },
  dunhuang: {
    bgFrom: '#F4ECE0',
    bgTo: '#DAC39D',
    hill1: '#2E6268',
    hill2: '#B4793B',
    accent: '#C85A28',
    seal: '敦',
    label: '敦煌飞天',
    motif: 'apsara',
  },
  folk: {
    bgFrom: '#F4ECE5',
    bgTo: '#E0D2C6',
    hill1: '#3A6B5A',
    hill2: '#814954',
    accent: '#C8102E',
    seal: '民',
    label: '民族民间',
    motif: 'fan',
  },
};

const LEVEL_NAMES: Record<1 | 2 | 3 | 4, string> = {
  1: '入门',
  2: '初级',
  3: '中级',
  4: '高级',
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function resolveCoverStyleOverrides(coverStyle?: string): Partial<PaletteConfig> {
  if (!coverStyle) return {};
  const s = coverStyle.toLowerCase();
  if (s.includes('dunhuang') || s.includes('gold') || s.includes('feitian')) {
    return { hill1: '#2E6268', hill2: '#B4793B', accent: '#C85A28', motif: 'apsara' };
  }
  if (s.includes('hantang') || s.includes('terracotta') || s.includes('crimson')) {
    return { hill1: '#7B2D26', hill2: '#A75D3B', accent: '#C8102E', motif: 'cloud' };
  }
  if (s.includes('zang') || s.includes('tibet') || s.includes('snow')) {
    return { bgFrom: '#F2F4F7', bgTo: '#D9E1E8', hill1: '#2D4F6C', hill2: '#7A5440', motif: 'cloud' };
  }
  if (s.includes('meng') || s.includes('steppe') || s.includes('grass')) {
    return { bgFrom: '#F2F4EA', bgTo: '#D7E0C8', hill1: '#355E4B', hill2: '#7B6842', motif: 'ribbon' };
  }
  if (s.includes('dai') || s.includes('peacock') || s.includes('jade')) {
    return { bgFrom: '#EDF4F0', bgTo: '#CFE2D9', hill1: '#1F6A62', hill2: '#5B8B77', accent: '#B08A44', motif: 'bamboo' };
  }
  if (s.includes('wei') || s.includes('silk') || s.includes('desert')) {
    return { bgFrom: '#F6EFE3', bgTo: '#E4CEAF', hill1: '#8D3B32', hill2: '#B87A3D', accent: '#C8102E', motif: 'fan' };
  }
  if (s.includes('chx') || s.includes('crane') || s.includes('mist')) {
    return { bgFrom: '#F3F5F4', bgTo: '#DDE5E3', hill1: '#395566', hill2: '#6B8291', accent: '#C8102E', motif: 'ribbon' };
  }
  if (s.includes('yangge') || s.includes('han') || s.includes('fan') || s.includes('red')) {
    return { bgFrom: '#F7EEEA', bgTo: '#E8D3CC', hill1: '#8A2A32', hill2: '#465B66', accent: '#C8102E', motif: 'fan' };
  }
  return {};
}

export function CourseCover({
  title,
  subtitle,
  system = 'classical-shenyun',
  coverStyle,
  ethnicity,
  level,
  imageSrc,
  aspect = 'card',
  className,
}: CourseCoverProps): ReactElement {
  const basePalette = SYSTEM_PALETTES[system] ?? SYSTEM_PALETTES['classical-shenyun'];
  const palette: PaletteConfig = {
    ...basePalette,
    ...resolveCoverStyleOverrides(coverStyle ?? ethnicity),
  };

  const seed = hashSeed(`${coverStyle ?? ''}:${title}:${ethnicity ?? ''}`);
  const sunX = 248 + (seed % 88);
  const sunY = 40 + (seed % 32);
  const waveOffset = (seed % 34) - 17;
  const uid = `wy-cover-${seed.toString(36)}`;

  const aspectClass =
    aspect === 'wide'
      ? 'aspect-[21/9]'
      : aspect === 'square'
        ? 'aspect-square'
        : 'aspect-[16/10]';

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border border-border/80 select-none',
        aspectClass,
        className,
      )}
    >
      {imageSrc ? (
        <img
          src={imageSrc}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      ) : (
        <svg
          viewBox="0 0 400 240"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={palette.bgFrom} />
              <stop offset="100%" stopColor={palette.bgTo} />
            </linearGradient>
            <linearGradient id={`${uid}-h1`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.hill1} stopOpacity="0.52" />
              <stop offset="100%" stopColor={palette.hill1} stopOpacity="0.08" />
            </linearGradient>
            <linearGradient id={`${uid}-h2`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.hill2} stopOpacity="0.38" />
              <stop offset="100%" stopColor={palette.hill2} stopOpacity="0.05" />
            </linearGradient>
            <radialGradient id={`${uid}-sun`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={palette.accent} stopOpacity="0.34" />
              <stop offset="100%" stopColor={palette.accent} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Xuan paper wash */}
          <rect width="400" height="240" fill={`url(#${uid}-bg)`} />

          {/* Sun / moon vermilion ink halo */}
          <circle cx={sunX} cy={sunY} r="62" fill={`url(#${uid}-sun)`} />
          <circle cx={sunX} cy={sunY} r="17" fill={palette.accent} fillOpacity="0.24" />

          {/* Distant ink mountain */}
          <path
            d={`M-20 240 L-20 ${134 + waveOffset} Q 85 ${74 - waveOffset / 2} 175 ${126 + waveOffset / 2} T 420 ${110 - waveOffset / 2} L 420 240 Z`}
            fill={`url(#${uid}-h2)`}
          />

          {/* Foreground ink mountain */}
          <path
            d={`M-20 240 L-20 ${168 - waveOffset / 2} Q 112 ${114 + waveOffset / 2} 226 ${164 - waveOffset / 3} T 420 ${150 + waveOffset / 2} L 420 240 Z`}
            fill={`url(#${uid}-h1)`}
          />

          {/* System-specific ink motif */}
          {palette.motif === 'bamboo' && (
            <g stroke={palette.hill1} strokeOpacity="0.28" fill={palette.hill1} fillOpacity="0.2">
              <path d="M58 240 Q 64 150 52 58" fill="none" strokeWidth="3.2" />
              <path d="M84 240 Q 92 162 82 88" fill="none" strokeWidth="2.2" />
              <ellipse cx="42" cy="112" rx="14" ry="3.5" transform="rotate(-24 42 112)" />
              <ellipse cx="68" cy="96" rx="12" ry="3" transform="rotate(20 68 96)" />
              <ellipse cx="97" cy="134" rx="13" ry="3" transform="rotate(-18 97 134)" />
            </g>
          )}

          {palette.motif === 'apsara' && (
            <g fill="none" strokeLinecap="round">
              <circle cx={sunX} cy={sunY} r="32" stroke={palette.accent} strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="4 4" />
              <path
                d={`M 14 ${188 + waveOffset / 3} C 92 ${88 - waveOffset}, 196 ${208 + waveOffset / 2}, 376 ${72 - waveOffset / 3}`}
                stroke={palette.accent}
                strokeOpacity="0.45"
                strokeWidth="3.5"
              />
              <path
                d={`M 36 ${202 + waveOffset / 4} C 122 ${108 - waveOffset}, 220 ${222 + waveOffset / 3}, 386 ${96 - waveOffset / 4}`}
                stroke={palette.hill1}
                strokeOpacity="0.34"
                strokeWidth="2"
              />
            </g>
          )}

          {palette.motif === 'fan' && (
            <g fill="none" stroke={palette.accent} strokeOpacity="0.26">
              <path d="M 320 212 L 246 136 A 104 104 0 0 1 388 124 Z" fill={palette.accent} fillOpacity="0.1" strokeWidth="1.8" />
              <path d="M 320 212 L 280 120" strokeWidth="1" />
              <path d="M 320 212 L 320 112" strokeWidth="1" />
              <path d="M 320 212 L 356 118" strokeWidth="1" />
            </g>
          )}

          {palette.motif === 'cloud' && (
            <g fill="none" stroke={palette.hill1} strokeOpacity="0.28" strokeWidth="2.4" strokeLinecap="round">
              <path d="M 42 128 C 68 106, 98 108, 114 124 C 132 108, 166 116, 174 134" />
              <path d="M 228 96 C 254 78, 286 80, 302 96 C 320 82, 352 90, 360 106" stroke={palette.accent} strokeOpacity="0.3" />
            </g>
          )}

          {palette.motif === 'sealgrid' && (
            <g fill="none" stroke={palette.hill1} strokeOpacity="0.16" strokeWidth="1">
              <rect x="28" y="42" width="344" height="156" rx="6" />
              <line x1="200" y1="42" x2="200" y2="198" strokeDasharray="4 4" />
              <line x1="28" y1="120" x2="372" y2="120" strokeDasharray="4 4" />
            </g>
          )}

          {/* Flowing water-sleeve calligraphic arc */}
          <path
            d={`M 22 ${194 + waveOffset / 3} C 110 ${140 - waveOffset}, 210 ${210 + waveOffset / 2}, 368 ${98 - waveOffset / 3}`}
            fill="none"
            stroke={palette.hill1}
            strokeOpacity="0.3"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d={`M 48 ${204 + waveOffset / 4} C 138 ${158 - waveOffset / 2}, 228 ${218 + waveOffset / 3}, 374 ${118 - waveOffset / 4}`}
            fill="none"
            stroke={palette.accent}
            strokeOpacity="0.3"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      )}

      {/* Subtle bottom scrim for high-contrast title legibility */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#181613]/80 via-[#181613]/20 to-transparent" />

      {/* Top row: system badge + traditional vermilion seal */}
      <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-[#FFFDF8]/90 px-2.5 py-0.5 text-[11px] font-medium text-[#1F1F1F] backdrop-blur-xs">
            {ethnicity ? `${palette.label} · ${ethnicity}` : palette.label}
          </span>
          {level && (
            <span className="rounded-full bg-[#1F1F1F]/68 px-2 py-0.5 text-[10px] font-medium text-[#F7F3EB] backdrop-blur-xs">
              {LEVEL_NAMES[level]}
            </span>
          )}
        </div>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#C8102E]/85 bg-[#FFFDF8]/92 font-serif text-xs font-bold text-[#C8102E] shadow-xs">
          {palette.seal}
        </span>
      </div>

      {/* Bottom title overlay */}
      <div className="absolute inset-x-3.5 bottom-3">
        <div className="font-serif text-base font-semibold leading-snug text-[#FFFDF8] drop-shadow-xs line-clamp-2">
          {title}
        </div>
        {subtitle && (
          <div className="mt-0.5 text-xs text-[#F2ECE1]/85 line-clamp-1">{subtitle}</div>
        )}
      </div>
    </div>
  );
}
