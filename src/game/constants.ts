import type { BiomeId } from './types';

export const CANVAS_W = 1120;
export const CANVAS_H = 700;

export const ARENA = {
  x: 24,
  y: 54,
  w: 1072,
  h: 586,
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
    outerBg: '#3A825B',
    outerAccent: '#529E73',
    fenceOuter: '#2B2440',
    fenceInner: '#EED9A4',
    floorA: '#BDEEE7',
    floorB: '#8EDCE6',
    floorLine: 'rgba(255, 255, 255, 0.42)',
    lanternGlow: 'rgba(255, 245, 200, 0.35)',
    petalColor: '#FFFFFF',
    decorColors: ['#FFFFFF', '#FFD166', '#FF8FAB', '#34D399'],
  },
  cove: {
    id: 'cove',
    name: 'Nilüfer Bahçesi',
    outerBg: '#0369A1',
    outerAccent: '#0EA5E9',
    fenceOuter: '#2B2440',
    fenceInner: '#FDE2E4',
    floorA: '#D0F0FD',
    floorB: '#93D5F6',
    floorLine: 'rgba(255, 255, 255, 0.44)',
    lanternGlow: 'rgba(255, 228, 236, 0.32)',
    petalColor: '#FFB3C6',
    decorColors: ['#FFB3C6', '#FFD166', '#34D399', '#38BDF8'],
  },
  canyon: {
    id: 'canyon',
    name: 'Piknik Parkı',
    outerBg: '#9A3412',
    outerAccent: '#C2410C',
    fenceOuter: '#2B2440',
    fenceInner: '#FCD34D',
    floorA: '#C7EFE6',
    floorB: '#7EC8D9',
    floorLine: 'rgba(255, 251, 235, 0.4)',
    lanternGlow: 'rgba(255, 224, 150, 0.32)',
    petalColor: '#FFFBEB',
    decorColors: ['#FF6B6B', '#FFD166', '#34D399', '#FFFBEB'],
  },
  citadel: {
    id: 'citadel',
    name: 'Kraliyet Mutfağı',
    outerBg: '#4C1D95',
    outerAccent: '#6D28D9',
    fenceOuter: '#2B2440',
    fenceInner: '#FDE68A',
    floorA: '#DDD6FE',
    floorB: '#B8B5F8',
    floorLine: 'rgba(255, 255, 255, 0.36)',
    lanternGlow: 'rgba(254, 240, 138, 0.32)',
    petalColor: '#FEF08A',
    decorColors: ['#FBBF24', '#C084FC', '#FF8FAB', '#38BDF8'],
  },
};
