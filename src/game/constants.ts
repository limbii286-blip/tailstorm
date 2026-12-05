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

export const INK_COLOR = '#141124';
export const ENEMY_BULLET_COLOR = '#FF1E6E';
export const ENEMY_BULLET_CORE = '#FFF8F0';
export const HAZARD_COLOR = '#FF2A5F';

export const MAX_PARTICLES = 220;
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
  decorColors: string[];
}

export const BIOMES: Record<BiomeId, BiomePalette> = {
  meadow: {
    id: 'meadow',
    name: 'Güneşli Çayır',
    outerBg: '#1E6B7B',
    outerAccent: '#165361',
    fenceOuter: '#141124',
    fenceInner: '#FFD60A',
    floorA: '#EDF4E0',
    floorB: '#E2EDD0',
    floorLine: 'rgba(20, 17, 36, 0.12)',
    decorColors: ['#FF3B6B', '#FFD60A', '#00C2A8', '#2B4BFF'],
  },
  cove: {
    id: 'cove',
    name: 'Mercan Koyu',
    outerBg: '#0093A6',
    outerAccent: '#007687',
    fenceOuter: '#141124',
    fenceInner: '#FF5E7E',
    floorA: '#FAF0D7',
    floorB: '#F2E4C2',
    floorLine: 'rgba(0, 147, 166, 0.15)',
    decorColors: ['#FF3B6B', '#FFD60A', '#00D4C8', '#2B4BFF'],
  },
  canyon: {
    id: 'canyon',
    name: 'Kehribar Kanyonu',
    outerBg: '#C44536',
    outerAccent: '#9E3326',
    fenceOuter: '#141124',
    fenceInner: '#FF9F1C',
    floorA: '#F9E4C8',
    floorB: '#F0D4B0',
    floorLine: 'rgba(196, 69, 54, 0.14)',
    decorColors: ['#FFD60A', '#FF3B6B', '#00C2A8', '#141124'],
  },
  citadel: {
    id: 'citadel',
    name: 'Yıldız Hisarı',
    outerBg: '#191233',
    outerAccent: '#110C24',
    fenceOuter: '#00D4C8',
    fenceInner: '#FF3B6B',
    floorA: '#241C47',
    floorB: '#1D163B',
    floorLine: 'rgba(0, 212, 200, 0.16)',
    decorColors: ['#FFD60A', '#FF3B6B', '#00D4C8', '#C084FC'],
  },
};
