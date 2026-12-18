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
}

const SYSTEM_PALETTES: Record<DanceSystem, PaletteConfig> = {
  foundation: {
    bgFrom: '#F3EEE3',
    bgTo: '#E3DCD0',
    hill1: '#3A5A66',
    hill2: '#5E7C86',
    accent: '#B08A44',
    seal: '基',
    label: '成人基础',
  },
  grading: {
    bgFrom: '#F5EFE2',
    bgTo: '#E8DEC8',
    hill1: '#8A3B30',
    hill2: '#B08A44',
    accent: '#C8102E',
    seal: '考',
    label: '考级体系',
  },
  'classical-jixun': {
    bgFrom: '#F2EFEA',
    bgTo: '#DFDBD2',
    hill1: '#26343F',
    hill2: '#4A5D6A',
    accent: '#C8102E',
    seal: '训',
    label: '古典基训',
  },
  'classical-shenyun': {
    bgFrom: '#F6F0E6',
    bgTo: '#E4D8C7',
    hill1: '#2F4F5F',
    hill2: '#6B5A4E',
    accent: '#C8102E',
    seal: '韵',
    label: '古典身韵',
  },
  hantang: {
    bgFrom: '#F4EAE2',
    bgTo: '#DFC7B5',
    hill1: '#7B2D26',
    hill2: '#A75D3B',
    accent: '#C8102E',
    seal: '汉',
    label: '汉唐古典',
  },
  dunhuang: {
    bgFrom: '#F3ECDF',
    bgTo: '#DECBA8',
    hill1: '#3D6A6C',
    hill2: '#A8763E',
    accent: '#C86D2E',
    seal: '敦',
    label: '敦煌飞天',
  },
  folk: {
    bgFrom: '#F4EDE6',
    bgTo: '#E2D6CC',
    hill1: '#3F6E5D',
    hill2: '#7D4E57',
    accent: '#C8102E',
    seal: '民',
    label: '民族民间',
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
  const palette = SYSTEM_PALETTES[system] ?? SYSTEM_PALETTES['classical-shenyun'];
  const seed = hashSeed(`${coverStyle ?? ''}:${title}:${ethnicity ?? ''}`);
  const sunX = 240 + (seed % 90);
  const sunY = 38 + (seed % 34);
  const waveOffset = (seed % 36) - 18;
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
              <stop offset="0%" stopColor={palette.hill1} stopOpacity="0.46" />
              <stop offset="100%" stopColor={palette.hill1} stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id={`${uid}-h2`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.hill2} stopOpacity="0.34" />
              <stop offset="100%" stopColor={palette.hill2} stopOpacity="0.04" />
            </linearGradient>
            <radialGradient id={`${uid}-sun`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={palette.accent} stopOpacity="0.32" />
              <stop offset="100%" stopColor={palette.accent} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Xuan paper wash */}
          <rect width="400" height="240" fill={`url(#${uid}-bg)`} />

          {/* Sun / moon vermilion wash */}
          <circle cx={sunX} cy={sunY} r="58" fill={`url(#${uid}-sun)`} />
          <circle cx={sunX} cy={sunY} r="18" fill={palette.accent} fillOpacity="0.22" />

          {/* Distant ink mountain */}
          <path
            d={`M-20 240 L-20 ${136 + waveOffset} Q 85 ${78 - waveOffset / 2} 175 ${128 + waveOffset / 2} T 420 ${112 - waveOffset / 2} L 420 240 Z`}
            fill={`url(#${uid}-h2)`}
          />

          {/* Foreground ink mountain */}
          <path
            d={`M-20 240 L-20 ${170 - waveOffset / 2} Q 110 ${118 + waveOffset / 2} 225 ${166 - waveOffset / 3} T 420 ${154 + waveOffset / 2} L 420 240 Z`}
            fill={`url(#${uid}-h1)`}
          />

          {/* Flowing ribbon / water-sleeve calligraphic brush arc */}
          <path
            d={`M 24 ${194 + waveOffset / 3} C 110 ${140 - waveOffset}, 210 ${210 + waveOffset / 2}, 366 ${98 - waveOffset / 3}`}
            fill="none"
            stroke={palette.hill1}
            strokeOpacity="0.28"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d={`M 48 ${204 + waveOffset / 4} C 138 ${158 - waveOffset / 2}, 228 ${218 + waveOffset / 3}, 372 ${118 - waveOffset / 4}`}
            fill="none"
            stroke={palette.accent}
            strokeOpacity="0.3"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      )}

      {/* Subtle bottom scrim for legibility */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1A1815]/75 via-[#1A1815]/15 to-transparent" />

      {/* Top row: system label + traditional seal */}
      <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-[#FFFDF8]/88 px-2.5 py-0.5 text-[11px] font-medium text-[#1F1F1F] backdrop-blur-xs">
            {ethnicity ? `${palette.label} · ${ethnicity}` : palette.label}
          </span>
          {level && (
            <span className="rounded-full bg-[#1F1F1F]/65 px-2 py-0.5 text-[10px] font-medium text-[#F7F3EB] backdrop-blur-xs">
              {LEVEL_NAMES[level]}
            </span>
          )}
        </div>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#C8102E]/85 bg-[#FFFDF8]/90 font-serif text-xs font-bold text-[#C8102E] shadow-xs">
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
