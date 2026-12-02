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
export const SEGMENT_SPACING = 34;
export const TRAIL_SAMPLE_STEP = 3;

export const INK_COLOR = '#1F1926';
export const ENEMY_BULLET_COLOR = '#FF2A7A';
export const ENEMY_BULLET_CORE = '#FFE5F0';
export const HAZARD_COLOR = '#FF4757';

export const MAX_PARTICLES = 220;
export const MAX_FLOATING_TEXTS = 45;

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
    outerBg: '#5CB85C',
    outerAccent: '#489E48',
    fenceOuter: '#8B5A2B',
    fenceInner: '#C68B59',
    floorA: '#78C864',
    floorB: '#70BE5C',
    floorLine: 'rgba(255, 255, 255, 0.12)',
    decorColors: ['#FFE066', '#FF8FA3', '#FFFFFF', '#74C0FC'],
  },
  cove: {
    id: 'cove',
    name: 'Mercan Koyu',
    outerBg: '#2B9EB3',
    outerAccent: '#1E7E91',
    fenceOuter: '#7A6352',
    fenceInner: '#D6B89C',
    floorA: '#F3D9A4',
    floorB: '#EAD098',
    floorLine: 'rgba(43, 158, 179, 0.14)',
    decorColors: ['#FF7B7B', '#6EE7B7', '#FFF3B0', '#A5F3FC'],
  },
  canyon: {
    id: 'canyon',
    name: 'Kehribar Kanyonu',
    outerBg: '#C86D44',
    outerAccent: '#A6522E',
    fenceOuter: '#5E3A2E',
    fenceInner: '#A86446',
    floorA: '#E8A87C',
    floorB: '#DF9D70',
    floorLine: 'rgba(94, 58, 46, 0.12)',
    decorColors: ['#FFD166', '#EF476F', '#F7B267', '#FDE68A'],
  },
  citadel: {
    id: 'citadel',
    name: 'Yıldız Hisarı',
    outerBg: '#3D3166',
    outerAccent: '#2B224C',
    fenceOuter: '#4C3D7A',
    fenceInner: '#8E7CC3',
    floorA: '#55468A',
    floorB: '#4D3F7E',
    floorLine: 'rgba(255, 224, 130, 0.13)',
    decorColors: ['#FFE066', '#C084FC', '#67E8F9', '#F472B6'],
  },
};
