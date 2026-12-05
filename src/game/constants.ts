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

export const INK_COLOR = '#0e0b1a';
export const ENEMY_BULLET_COLOR = '#FF2E63';
export const ENEMY_BULLET_CORE = '#FFF5E4';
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
    name: 'Kiraz Tapınağı',
    outerBg: '#0d1021',
    outerAccent: '#161b33',
    fenceOuter: '#090b16',
    fenceInner: '#d93848',
    floorA: '#171a2e',
    floorB: '#1c2038',
    floorLine: 'rgba(255, 198, 128, 0.12)',
    lanternGlow: 'rgba(255, 138, 92, 0.34)',
    petalColor: '#ff8fb1',
    decorColors: ['#ff8fb1', '#ffd166', '#ff4d5a', '#72efdd'],
  },
  cove: {
    id: 'cove',
    name: 'Fener Nehri',
    outerBg: '#081520',
    outerAccent: '#0f2334',
    fenceOuter: '#060e17',
    fenceInner: '#00bfa6',
    floorA: '#0f2230',
    floorB: '#132a3b',
    floorLine: 'rgba(114, 239, 221, 0.14)',
    lanternGlow: 'rgba(0, 212, 200, 0.32)',
    petalColor: '#72efdd',
    decorColors: ['#72efdd', '#ffd166', '#ff6b8b', '#90e0ef'],
  },
  canyon: {
    id: 'canyon',
    name: 'Kızıl Torii Geçidi',
    outerBg: '#1a0c10',
    outerAccent: '#281218',
    fenceOuter: '#100709',
    fenceInner: '#ff6b35',
    floorA: '#241217',
    floorB: '#2d161d',
    floorLine: 'rgba(255, 159, 28, 0.14)',
    lanternGlow: 'rgba(255, 107, 53, 0.38)',
    petalColor: '#ffb703',
    decorColors: ['#ffb703', '#ff4d5a', '#fb8500', '#ffd166'],
  },
  citadel: {
    id: 'citadel',
    name: 'Yıldız Kutsalı',
    outerBg: '#0a071a',
    outerAccent: '#140e30',
    fenceOuter: '#060411',
    fenceInner: '#c084fc',
    floorA: '#130e2b',
    floorB: '#191338',
    floorLine: 'rgba(192, 132, 252, 0.16)',
    lanternGlow: 'rgba(168, 85, 247, 0.36)',
    petalColor: '#e9d5ff',
    decorColors: ['#ffd166', '#c084fc', '#38bdf8', '#ff4d6d'],
  },
};
