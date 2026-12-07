export type TraitId =
  | 'vanguard'
  | 'ranger'
  | 'arcane'
  | 'blaze'
  | 'frost'
  | 'gale'
  | 'shadow'
  | 'summoner';

export type BiomeId = 'meadow' | 'cove' | 'canyon' | 'citadel';

export type GamePhase =
  | 'title'
  | 'wave'
  | 'wave_clear'
  | 'crossroads'
  | 'relic_draft'
  | 'shop'
  | 'victory'
  | 'gameover';

export type ControlMode = 'keys' | 'mouse';

export type HeroAttackStyle =
  | 'spin_slash'
  | 'twin_arrows'
  | 'bouncing_fire'
  | 'frost_pulse'
  | 'heal_spore'
  | 'flame_fan'
  | 'icicle_snipe'
  | 'ember_mine'
  | 'storm_zone'
  | 'boomerang'
  | 'solar_flare'
  | 'chain_lightning'
  | 'shadow_blink'
  | 'phantom_scythe'
  | 'shadow_volley'
  | 'summon_puppet'
  | 'summon_bees'
  | 'summon_turret';

export interface HeroDef {
  id: string;
  name: string;
  title: string;
  traits: [TraitId, TraitId];
  cost: 3 | 4 | 5;
  baseHp: number;
  baseDamage: number;
  attackInterval: number;
  range: number;
  attackStyle: HeroAttackStyle;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  abilitySummary: string;
  t2Bonus: string;
  t3Bonus: string;
}

export interface HeroInstance {
  uid: number;
  defId: string;
  tier: 1 | 2 | 3;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  attackCooldown: number;
  attackAnimTimer: number;
  animPhase: number;
  flashTimer: number;
  shieldTimer: number;
  hasShield: boolean;
  totalDamage: number;
  attackCounter: number;
}

export interface SynergyDef {
  id: TraitId;
  name: string;
  color: string;
  bgColor: string;
  icon: string;
  bonus2: string;
  bonus4: string;
}

export interface ActiveSynergy {
  id: TraitId;
  count: number;
  tier: 0 | 2 | 4;
}

export interface RelicDef {
  id: string;
  name: string;
  icon: string;
  cost: number;
  color: string;
  description: string;
}

export type AchievementId =
  | 'first_blood'
  | 'merge_master'
  | 'boss_slayer_1'
  | 'shadow_dancer'
  | 'golden_legend'
  | 'synergy_max'
  | 'rich_tail'
  | 'shop_tycoon'
  | 'cove_conqueror'
  | 'canyon_tamer'
  | 'citadel_victor'
  | 'storm_veteran';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  rewardText?: string;
}

export interface StarterSquadDef {
  id: string;
  name: string;
  tagline: string;
  heroIds: [string, string];
  accentColor: string;
  unlockAchievement?: AchievementId;
}

export type EnemyKind =
  | 'slime_hopper'
  | 'spore_puffer'
  | 'bramble_charger'
  | 'splitter_slime'
  | 'hex_turret'
  | 'shield_crab'
  | 'boomling'
  | 'void_weaver'
  | 'boss_slimeshroom'
  | 'boss_snapclaw'
  | 'boss_pyroclast'
  | 'boss_nyxara';

export interface EnemyDef {
  kind: EnemyKind;
  name: string;
  isBoss: boolean;
  radius: number;
  baseHp: number;
  speed: number;
  contactDamage: number;
  scoreValue: number;
  goldChance: number;
  primaryColor: string;
  secondaryColor: string;
}

export interface WormSegment {
  x: number;
  y: number;
}

export interface EnemyInstance {
  uid: number;
  kind: EnemyKind;
  isBoss: boolean;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  contactDamage: number;
  spawnDelay: number; // >0 means spawning portal telegraph
  flashTimer: number;
  burnTimer: number;
  burnDps: number;
  chillTimer: number;
  aiTimer: number;
  aiState: 'chase' | 'windup' | 'dash' | 'cooldown' | 'cast';
  aimAngle: number;
  targetX: number;
  targetY: number;
  ribbonCooldown: number;
  phase2: boolean;
  isElite?: boolean;
  enraged?: boolean;
  auraKind?: 'healer' | 'haster' | 'shielder';
  auraTimer?: number;
  segments?: WormSegment[]; // For Pyroclast Worm boss
  trail?: { x: number; y: number }[];
}

export interface Projectile {
  uid: number;
  fromPlayer: boolean;
  ownerHeroUid?: number;
  kind:
    | 'arrow'
    | 'fireball'
    | 'spore'
    | 'flame'
    | 'icicle'
    | 'boomerang'
    | 'wind_blade'
    | 'ice_shard'
    | 'enemy_orb'
    | 'enemy_star'
    | 'enemy_bubble'
    | 'enemy_dart'
    | 'enemy_spike'
    | 'enemy_wave'
    | 'enemy_slime'
    | 'enemy_venom';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  pierce: number;
  bouncesLeft: number;
  returning?: boolean;
  color: string;
  glowColor?: string;
  hitIds: Set<number>;
  applyChill?: boolean;
  applyBurn?: boolean;
  leaveFirePool?: boolean;
  homing?: boolean;
  trail?: { x: number; y: number }[];
}

export interface HazardZone {
  uid: number;
  fromPlayer: boolean;
  ownerHeroUid?: number;
  kind:
    | 'fire_pool'
    | 'storm_zone'
    | 'solar_flare'
    | 'ember_mine'
    | 'frost_nova'
    | 'heal_ripple'
    | 'enemy_slam'
    | 'enemy_laser'
    | 'lava_pool'
    | 'boom_telegraph';
  x: number;
  y: number;
  radius: number;
  damage: number;
  timer: number;
  duration: number;
  triggered: boolean;
  angle?: number;
  length?: number;
  tickTimer?: number;
  color: string;
}

export interface Pickup {
  uid: number;
  kind: 'gold' | 'heart' | 'star';
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  life: number;
  bobPhase: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity?: number;
  ring?: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface LightningArc {
  points: { x: number; y: number }[];
  color: string;
  life: number;
  maxLife: number;
  width: number;
}

export interface ShopSlot {
  heroId: string | null;
  locked: boolean;
  sold: boolean;
}

export interface RelicShopSlot {
  relicId: string | null;
  sold: boolean;
}

export interface WaveSpawnGroup {
  delay: number;
  kind: EnemyKind;
  count: number;
  formation?: 'ring' | 'cluster' | 'edges';
}

export interface WaveDef {
  wave: number;
  biome: BiomeId;
  isBossWave: boolean;
  bossKind?: EnemyKind;
  previewTitle: string;
  previewHint: string;
  groups: WaveSpawnGroup[];
  hpScale: number;
  speedScale: number;
  eliteChance?: number;
}

export interface TrailPoint {
  x: number;
  y: number;
}

export interface RunStats {
  enemiesDefeated: number;
  goldEarned: number;
  mergesCompleted: number;
  damageDealt: number;
}

export interface TutorialProgress {
  steered: boolean;
  dashed: boolean;
  hintAlpha: number;
}

export interface FloorDecal {
  kind: 'ink_splat' | 'scorch' | 'frost_crack' | 'slash_arc';
  x: number;
  y: number;
  radius: number;
  angle: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface SummonInstance {
  uid: number;
  ownerHeroUid: number;
  kind: 'puppet' | 'bee' | 'turret';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  attackCooldown: number;
  explodeOnDeath: boolean;
  color: string;
}

export interface ArenaSpot {
  uid: number;
  kind: 'wind_gust' | 'tide_spring' | 'lava_vent' | 'astral_amp';
  x: number;
  y: number;
  radius: number;
  cooldown: number;
  maxCooldown: number;
  activeTimer: number;
}

export interface ArenaPillar {
  uid: number;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  destructible: boolean;
  color: string;
}

export interface CrossroadsOption {
  id: 'elite_rush' | 'heal_spring' | 'smuggler';
  title: string;
  subtitle: string;
  accent: string;
}

export interface WhirlpoolEffect {
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
  count: number;
  polygon: TrailPoint[];
}

export interface RunState {
  phase: GamePhase;
  paused: boolean;
  wave: number;
  difficulty: number;
  endless: boolean;
  biome: BiomeId;
  score: number;
  gold: number;
  shopLevel: number;
  shopLocked: boolean;
  rerollCost: number;
  freeRerolls: number;
  healCost: number;
  healedThisShop: boolean;
  nextWaveEliteBoost: boolean;
  controlMode: ControlMode;

  squad: HeroInstance[];
  trail: TrailPoint[];
  headAngle: number;
  dashTimer: number;
  dashCooldown: number;
  hasteTimer: number;
  frenzyTimer: number;
  critBoostTimer: number;
  invulnTimer: number;
  ultCharge: number;
  ultFlashTimer: number;
  perfectDashTimer: number;
  perfectDashCooldown: number;
  lassoCooldown: number;

  relics: string[];
  shopSlots: ShopSlot[];
  relicShopSlots: RelicShopSlot[];
  relicDraftOptions: string[];
  crossroadsOptions: CrossroadsOption[];

  enemies: EnemyInstance[];
  summons: SummonInstance[];
  arenaSpots: ArenaSpot[];
  pillars: ArenaPillar[];
  whirlpools: WhirlpoolEffect[];
  projectiles: Projectile[];
  zones: HazardZone[];
  pickups: Pickup[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  lightningArcs: LightningArc[];
  decals: FloorDecal[];
  mergeToast: { text: string; tier: 2 | 3; ts: number } | null;
  achievementToast: { title: string; subtitle: string; ts: number } | null;

  pendingGroups: WaveSpawnGroup[];
  waveElapsed: number;
  waveTotalEnemies: number;
  waveBannerTimer: number;
  waveClearTimer: number;
  bossBannerTimer: number;
  bossBannerName: string;

  cameraShake: number;
  hitstopTimer: number;
  coinCombo: number;
  coinComboTimer: number;
  combo: number;
  comboTimer: number;
  dashGhosts: { x: number; y: number; angle: number; defId: string; alpha: number }[];

  stats: RunStats;
  tutorial: TutorialProgress;
  nextUid: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  dashPressed: boolean;
  ultPressed?: boolean;
  mouseX: number;
  mouseY: number;
  mouseActive: boolean;
  touchActive?: boolean;
  joyActive?: boolean;
  joyAngle?: number;
}

export interface PersistentData {
  bestWave: number;
  bestScore: number;
  totalRuns: number;
  victories: number;
  totalEnemiesDefeated: number;
  maxUnlockedDifficulty: number;
  achievements: string[];
  discoveredHeroes: string[];
  discoveredRelics: string[];
  sfxEnabled: boolean;
  musicEnabled: boolean;
  controlMode: ControlMode;
}
