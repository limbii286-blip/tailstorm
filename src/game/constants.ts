import type { BiomeId } from './types';

export const CANVAS_W = 1120;
export const CANVAS_H = 700;

export const ARENA = {
  x: 80,
  y: 74,
  w: 960,
  h: 560,
  radius: 26,
} as const;

export const BASE_SPEED = 158;
export const TURN_SPEED = 3.55; // rad/s
export const DASH_MULTIPLIER = 2.05;
export const DASH_DURATION = 0.24;
export const DASH_COOLDOWN = 3.1;
export const SEGMENT_SPACING = 40;
export const TRAIL_SAMPLE_STEP = 2;

export const INK_COLOR = '#2B2440';
export const ENEMY_BULLET_COLOR = '#FF2E63';
export const ENEMY_BULLET_CORE = '#FFF9EC';
export const HAZARD_COLOR = '#FF2E63';

export const MAX_PARTICLES = 240;
export const MAX_FLOATING_TEXTS = 45;
export const MAX_DECALS = 55;

export function getBaseSquadCap(wave: number): number {
  if (wave <= 2) return 4;
  if (wave <= 5) return 5;
  if (wave <= 9) return 6;
  if (wave <= 13) return 7;
  return 8;
}

export interface BiomePalette {
  id: BiomeId;
  name: string;
  outerBg: string;
  outerAccent: string;
  fenceOuter: string;
  fenceInner: string;
  floorA: string;
  floorB: string;
  floorLine: string;
  lanternGlow: string;
  petalColor: string;
  decorColors: string[];
}

export const BIOMES: Record<BiomeId, BiomePalette> = {
  meadow: {
    id: 'meadow',
    name: 'Güneşli Gölet',
    outerBg: '#2D6A4F',
    outerAccent: '#40916C',
    fenceOuter: '#8B5A2B',
    fenceInner: '#FFD166',
    floorA: '#D8F3DC',
    floorB: '#C7EFCF',
    floorLine: 'rgba(43, 36, 64, 0.10)',
    lanternGlow: 'rgba(255, 224, 102, 0.35)',
    petalColor: '#FFFFFF',
    decorColors: ['#FFFFFF', '#FFD166', '#FF8FAB', '#72EFDD'],
  },
  cove: {
    id: 'cove',
    name: 'Nilüfer Bahçesi',
    outerBg: '#0284C7',
    outerAccent: '#38BDF8',
    fenceOuter: '#2B2440',
    fenceInner: '#FF8FAB',
    floorA: '#E0F2FE',
    floorB: '#CBEBFF',
    floorLine: 'rgba(2, 132, 199, 0.14)',
    lanternGlow: 'rgba(255, 179, 198, 0.32)',
    petalColor: '#FFB3C6',
    decorColors: ['#FFB3C6', '#FFD166', '#34D399', '#38BDF8'],
  },
  canyon: {
    id: 'canyon',
    name: 'Piknik Parkı',
    outerBg: '#B45309',
    outerAccent: '#D97706',
    fenceOuter: '#78350F',
    fenceInner: '#FF6B6B',
    floorA: '#FEF3C7',
    floorB: '#FDE68A',
    floorLine: 'rgba(180, 83, 9, 0.12)',
    lanternGlow: 'rgba(255, 159, 28, 0.30)',
    petalColor: '#FFFBEB',
    decorColors: ['#FF6B6B', '#FFD166', '#34D399', '#FFFBEB'],
  },
  citadel: {
    id: 'citadel',
    name: 'Kraliyet Mutfağı',
    outerBg: '#5B21B6',
    outerAccent: '#7C3AED',
    fenceOuter: '#2B2440',
    fenceInner: '#FBBF24',
    floorA: '#F3E8FF',
    floorB: '#E9D5FF',
    floorLine: 'rgba(109, 40, 217, 0.13)',
    lanternGlow: 'rgba(251, 191, 36, 0.32)',
    petalColor: '#FEF08A',
    decorColors: ['#FBBF24', '#C084FC', '#FF8FAB', '#38BDF8'],
  },
};
