import type { BiomeId, EnemyKind, WaveDef } from '../types';

export function getBiomeForWave(wave: number): BiomeId {
  const cycle = ((wave - 1) % 20) + 1;
  if (cycle <= 5) return 'meadow';
  if (cycle <= 10) return 'cove';
  if (cycle <= 15) return 'canyon';
  return 'citadel';
}

const HANDCRAFTED_WAVES: WaveDef[] = [
  {
    wave: 1,
    biome: 'meadow',
    isBossWave: false,
    previewTitle: 'Meadow Warmup',
    previewHint: 'Bouncy Grumpy Slimes — steer & collect gold!',
    hpScale: 0.85,
    speedScale: 0.9,
    groups: [
      { delay: 0.4, kind: 'slime_hopper', count: 5, formation: 'ring' },
      { delay: 4.0, kind: 'slime_hopper', count: 5, formation: 'edges' },
    ],
  },
  {
    wave: 2,
    biome: 'meadow',
    isBossWave: false,
    previewTitle: 'Spore Drift',
    previewHint: 'Spore Puffers join in and lob telegraphed bursts.',
    hpScale: 0.95,
    speedScale: 0.95,
    groups: [
      { delay: 0.3, kind: 'slime_hopper', count: 6, formation: 'ring' },
      { delay: 3.5, kind: 'spore_puffer', count: 3, formation: 'edges' },
      { delay: 6.5, kind: 'slime_hopper', count: 5, formation: 'cluster' },
    ],
  },
  {
    wave: 3,
    biome: 'meadow',
    isBossWave: false,
    previewTitle: 'Rolling Swarm',
    previewHint: 'Denser slime packs from multiple sides.',
    hpScale: 1.05,
    speedScale: 1.0,
    groups: [
      { delay: 0.3, kind: 'slime_hopper', count: 7, formation: 'edges' },
      { delay: 2.5, kind: 'spore_puffer', count: 4, formation: 'ring' },
      { delay: 6.0, kind: 'slime_hopper', count: 7, formation: 'cluster' },
    ],
  },
  {
    wave: 4,
    biome: 'meadow',
    isBossWave: false,
    previewTitle: 'Horned Stampede',
    previewHint: 'Watch for Horned Beetles — dash away from red aim lines!',
    hpScale: 1.15,
    speedScale: 1.02,
    groups: [
      { delay: 0.3, kind: 'slime_hopper', count: 7, formation: 'ring' },
      { delay: 2.2, kind: 'bramble_charger', count: 3, formation: 'edges' },
      { delay: 5.5, kind: 'spore_puffer', count: 4, formation: 'edges' },
      { delay: 8.0, kind: 'bramble_charger', count: 2, formation: 'edges' },
    ],
  },
  {
    wave: 5,
    biome: 'meadow',
    isBossWave: true,
    bossKind: 'boss_slimeshroom',
    previewTitle: 'BOSS: King Slimeshroom',
    previewHint: 'Dodge his giant leap slams & spore rings!',
    hpScale: 1.0,
    speedScale: 1.0,
    groups: [
      { delay: 0.4, kind: 'boss_slimeshroom', count: 1, formation: 'ring' },
      { delay: 2.0, kind: 'slime_hopper', count: 4, formation: 'edges' },
      { delay: 9.0, kind: 'spore_puffer', count: 3, formation: 'edges' },
    ],
  },
  {
    wave: 6,
    biome: 'cove',
    isBossWave: false,
    previewTitle: 'Coral Cove Arrival',
    previewHint: 'Bubble Jellies split into mini-slimes on defeat!',
    hpScale: 1.25,
    speedScale: 1.05,
    groups: [
      { delay: 0.3, kind: 'splitter_slime', count: 4, formation: 'ring' },
      { delay: 3.0, kind: 'slime_hopper', count: 7, formation: 'edges' },
      { delay: 6.5, kind: 'splitter_slime', count: 3, formation: 'cluster' },
    ],
  },
  {
    wave: 7,
    biome: 'cove',
    isBossWave: false,
    previewTitle: 'Tidepool Crossfire',
    previewHint: 'Chargers and Puffers team up across the cove.',
    hpScale: 1.38,
    speedScale: 1.06,
    groups: [
      { delay: 0.3, kind: 'splitter_slime', count: 4, formation: 'edges' },
      { delay: 2.5, kind: 'bramble_charger', count: 4, formation: 'ring' },
      { delay: 6.0, kind: 'spore_puffer', count: 5, formation: 'edges' },
    ],
  },
  {
    wave: 8,
    biome: 'cove',
    isBossWave: false,
    previewTitle: 'Hex Totems',
    previewHint: 'Stationary Hex Totems fire crisp orb patterns.',
    hpScale: 1.5,
    speedScale: 1.08,
    groups: [
      { delay: 0.3, kind: 'hex_turret', count: 4, formation: 'ring' },
      { delay: 2.0, kind: 'slime_hopper', count: 8, formation: 'edges' },
      { delay: 6.0, kind: 'splitter_slime', count: 4, formation: 'cluster' },
      { delay: 8.5, kind: 'hex_turret', count: 2, formation: 'edges' },
    ],
  },
  {
    wave: 9,
    biome: 'cove',
    isBossWave: false,
    previewTitle: 'Riptide Rush',
    previewHint: 'Fast wave before the Cove Boss — stay moving!',
    hpScale: 1.62,
    speedScale: 1.1,
    groups: [
      { delay: 0.3, kind: 'bramble_charger', count: 5, formation: 'ring' },
      { delay: 2.5, kind: 'hex_turret', count: 4, formation: 'edges' },
      { delay: 5.5, kind: 'splitter_slime', count: 5, formation: 'cluster' },
      { delay: 8.5, kind: 'spore_puffer', count: 4, formation: 'edges' },
    ],
  },
  {
    wave: 10,
    biome: 'cove',
    isBossWave: true,
    bossKind: 'boss_snapclaw',
    previewTitle: 'BOSS: Captain Snapclaw',
    previewHint: 'Watch his pincer dashes and spinning bubble vortex!',
    hpScale: 1.0,
    speedScale: 1.0,
    groups: [
      { delay: 0.4, kind: 'boss_snapclaw', count: 1, formation: 'ring' },
      { delay: 3.0, kind: 'splitter_slime', count: 3, formation: 'edges' },
      { delay: 10.0, kind: 'hex_turret', count: 2, formation: 'edges' },
    ],
  },
  {
    wave: 11,
    biome: 'canyon',
    isBossWave: false,
    previewTitle: 'Amber Canyon',
    previewHint: 'Tough Coral Bruisers march in with heavy armor.',
    hpScale: 1.78,
    speedScale: 1.1,
    groups: [
      { delay: 0.3, kind: 'shield_crab', count: 4, formation: 'ring' },
      { delay: 2.5, kind: 'hex_turret', count: 4, formation: 'edges' },
      { delay: 6.0, kind: 'bramble_charger', count: 4, formation: 'edges' },
    ],
  },
  {
    wave: 12,
    biome: 'canyon',
    isBossWave: false,
    previewTitle: 'Spark Imps!',
    previewHint: 'Quick Spark Imps telegraph a blast ring before popping.',
    hpScale: 1.9,
    speedScale: 1.12,
    groups: [
      { delay: 0.3, kind: 'boomling', count: 6, formation: 'ring' },
      { delay: 2.8, kind: 'shield_crab', count: 4, formation: 'edges' },
      { delay: 6.0, kind: 'boomling', count: 6, formation: 'cluster' },
      { delay: 8.5, kind: 'spore_puffer', count: 4, formation: 'edges' },
    ],
  },
  {
    wave: 13,
    biome: 'canyon',
    isBossWave: false,
    previewTitle: 'Canyon Gauntlet',
    previewHint: 'Heavy bruisers, totems & chargers in tight waves.',
    hpScale: 2.05,
    speedScale: 1.14,
    groups: [
      { delay: 0.3, kind: 'shield_crab', count: 5, formation: 'edges' },
      { delay: 2.5, kind: 'bramble_charger', count: 5, formation: 'ring' },
      { delay: 5.5, kind: 'hex_turret', count: 5, formation: 'edges' },
      { delay: 8.5, kind: 'boomling', count: 5, formation: 'cluster' },
    ],
  },
  {
    wave: 14,
    biome: 'canyon',
    isBossWave: false,
    previewTitle: 'Magma Surge',
    previewHint: 'Survive the canyon swarm to face Pyroclast Worm!',
    hpScale: 2.2,
    speedScale: 1.15,
    groups: [
      { delay: 0.3, kind: 'boomling', count: 7, formation: 'ring' },
      { delay: 2.5, kind: 'splitter_slime', count: 5, formation: 'edges' },
      { delay: 5.5, kind: 'shield_crab', count: 5, formation: 'cluster' },
      { delay: 8.5, kind: 'bramble_charger', count: 5, formation: 'edges' },
    ],
  },
  {
    wave: 15,
    biome: 'canyon',
    isBossWave: true,
    bossKind: 'boss_pyroclast',
    previewTitle: 'BOSS: Pyroclast Worm',
    previewHint: 'A rival fiery serpent! Avoid its lava trail & fire fans.',
    hpScale: 1.0,
    speedScale: 1.0,
    groups: [
      { delay: 0.4, kind: 'boss_pyroclast', count: 1, formation: 'ring' },
      { delay: 4.0, kind: 'boomling', count: 4, formation: 'edges' },
      { delay: 11.0, kind: 'shield_crab', count: 2, formation: 'edges' },
    ],
  },
  {
    wave: 16,
    biome: 'citadel',
    isBossWave: false,
    previewTitle: 'Starlight Citadel',
    previewHint: 'Star Weavers teleport-glide and fire starlight volleys.',
    hpScale: 2.4,
    speedScale: 1.16,
    groups: [
      { delay: 0.3, kind: 'void_weaver', count: 4, formation: 'ring' },
      { delay: 2.5, kind: 'shield_crab', count: 5, formation: 'edges' },
      { delay: 6.0, kind: 'hex_turret', count: 5, formation: 'edges' },
    ],
  },
  {
    wave: 17,
    biome: 'citadel',
    isBossWave: false,
    previewTitle: 'Astral Blitz',
    previewHint: 'Spark Imps + Star Weavers test your steering.',
    hpScale: 2.6,
    speedScale: 1.18,
    groups: [
      { delay: 0.3, kind: 'boomling', count: 7, formation: 'edges' },
      { delay: 2.5, kind: 'void_weaver', count: 5, formation: 'ring' },
      { delay: 6.0, kind: 'bramble_charger', count: 6, formation: 'edges' },
      { delay: 9.0, kind: 'splitter_slime', count: 5, formation: 'cluster' },
    ],
  },
  {
    wave: 18,
    biome: 'citadel',
    isBossWave: false,
    previewTitle: 'Cosmic Siege',
    previewHint: 'Dense citadel formations — use Frost/Blaze synergies!',
    hpScale: 2.85,
    speedScale: 1.2,
    groups: [
      { delay: 0.3, kind: 'shield_crab', count: 6, formation: 'ring' },
      { delay: 2.5, kind: 'void_weaver', count: 5, formation: 'edges' },
      { delay: 5.5, kind: 'hex_turret', count: 6, formation: 'ring' },
      { delay: 8.5, kind: 'boomling', count: 7, formation: 'cluster' },
    ],
  },
  {
    wave: 19,
    biome: 'citadel',
    isBossWave: false,
    previewTitle: 'Royal Guard',
    previewHint: 'Final vanguard before Empress Nyxara!',
    hpScale: 3.1,
    speedScale: 1.22,
    groups: [
      { delay: 0.3, kind: 'void_weaver', count: 6, formation: 'ring' },
      { delay: 2.2, kind: 'shield_crab', count: 6, formation: 'edges' },
      { delay: 5.0, kind: 'bramble_charger', count: 6, formation: 'edges' },
      { delay: 8.0, kind: 'boomling', count: 8, formation: 'cluster' },
    ],
  },
  {
    wave: 20,
    biome: 'citadel',
    isBossWave: true,
    bossKind: 'boss_nyxara',
    previewTitle: 'FINAL BOSS: Empress Nyxara',
    previewHint: 'Two-phase celestial showdown — watch for sweeping lasers!',
    hpScale: 1.0,
    speedScale: 1.0,
    groups: [
      { delay: 0.4, kind: 'boss_nyxara', count: 1, formation: 'ring' },
      { delay: 5.0, kind: 'void_weaver', count: 3, formation: 'edges' },
    ],
  },
];

const BOSS_ROTATION: EnemyKind[] = [
  'boss_slimeshroom',
  'boss_snapclaw',
  'boss_pyroclast',
  'boss_nyxara',
];

export function getWaveDef(wave: number): WaveDef {
  if (wave <= HANDCRAFTED_WAVES.length) {
    return HANDCRAFTED_WAVES[wave - 1];
  }

  const extra = wave - 20;
  const biome = getBiomeForWave(wave);
  const isBossWave = wave % 5 === 0;
  const bossIdx = Math.floor((wave / 5 - 1) % BOSS_ROTATION.length);
  const bossKind = isBossWave ? BOSS_ROTATION[bossIdx] : undefined;
  const hpScale = 3.2 + extra * 0.42;
  const speedScale = Math.min(1.45, 1.2 + extra * 0.015);

  if (isBossWave && bossKind) {
    return {
      wave,
      biome,
      isBossWave: true,
      bossKind,
      previewTitle: `ENDLESS BOSS (Wave ${wave})`,
      previewHint: 'Empowered boss + relentless elite escorts!',
      hpScale: 1 + extra * 0.14,
      speedScale: Math.min(1.3, 1.0 + extra * 0.01),
      groups: [
        { delay: 0.4, kind: bossKind, count: 1, formation: 'ring' },
        { delay: 3.0, kind: 'void_weaver', count: 3 + Math.floor(extra / 5), formation: 'edges' },
        { delay: 8.0, kind: 'boomling', count: 5 + Math.floor(extra / 4), formation: 'edges' },
      ],
    };
  }

  return {
    wave,
    biome,
    isBossWave: false,
    previewTitle: `Endless Storm (Wave ${wave})`,
    previewHint: 'Escalating cosmic swarms — push your squad to the limit!',
    hpScale,
    speedScale,
    groups: [
      { delay: 0.3, kind: 'void_weaver', count: 4 + Math.floor(extra / 3), formation: 'ring' },
      { delay: 2.4, kind: 'shield_crab', count: 4 + Math.floor(extra / 3), formation: 'edges' },
      { delay: 5.2, kind: 'boomling', count: 6 + Math.floor(extra / 2), formation: 'cluster' },
      { delay: 8.0, kind: 'bramble_charger', count: 5 + Math.floor(extra / 3), formation: 'edges' },
    ],
  };
}
