import { ARENA } from '../constants';
import { checkAndUnlockAchievements } from '../data/achievements';
import { ENEMIES } from '../data/enemies';
import { STARTER_SQUADS } from '../data/relics';
import { getWaveDef } from '../data/waves';
import { computeSynergies } from '../data/synergies';
import { clamp } from '../rng';
import type { ControlMode, InputState, PersistentData, RunState } from '../types';
import {
  createBiomeArenaSpots,
  createBiomePillars,
  spawnEnemy,
  spawnParticles,
  spawnRingParticle,
  triggerSynergyUlt,
  updateArenaSpots,
  updateEnemies,
  updateHeroesCombat,
  updatePickups,
  updateProjectiles,
  updateSummons,
  updateVfx,
  updateWaveSpawning,
  updateZones,
  type CombatCallbacks,
} from './combat';
import {
  applyBetweenWaveHealing,
  computeWaveRewardGold,
  createHeroInstance,
  refreshSquadStats,
  rollHeroShop,
  rollRelicDraftOptions,
  rollRelicShop,
} from './shop';
import { initSnakePositions, updateSnakeMovement } from './snake';

const STORAGE_KEY = 'tailstorm_save_v1';
const RUN_SAVE_KEY = 'tailstorm_active_run_v1';

export interface EngineCallbacks extends CombatCallbacks {
  onWallBounce?: (x: number, y: number, angle: number) => void;
  onDash?: (x: number, y: number, gale4: boolean) => void;
  onWaveStart?: (wave: number, isBoss: boolean) => void;
  onWaveClear?: (wave: number) => void;
  onVictory?: () => void;
  onGameOver?: () => void;
  onStateChange?: () => void;
}

export function loadPersistentData(): PersistentData {
  const defaults: PersistentData = {
    bestWave: 1,
    bestScore: 0,
    totalRuns: 0,
    victories: 0,
    totalEnemiesDefeated: 0,
    maxUnlockedDifficulty: 3,
    achievements: [],
    discoveredHeroes: ['bramble', 'pip', 'ember', 'clover', 'pebble'],
    discoveredRelics: [],
    sfxEnabled: true,
    musicEnabled: true,
    controlMode: 'keys',
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistentData>;
    return {
      ...defaults,
      ...parsed,
      maxUnlockedDifficulty: Math.max(3, parsed.maxUnlockedDifficulty ?? 3),
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      discoveredHeroes: Array.isArray(parsed.discoveredHeroes)
        ? parsed.discoveredHeroes
        : defaults.discoveredHeroes,
      discoveredRelics: Array.isArray(parsed.discoveredRelics) ? parsed.discoveredRelics : [],
    };
  } catch {
    return defaults;
  }
}

export function savePersistentData(data: PersistentData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function createInitialRunState(
  starterId = 'meadow_scouts',
  controlMode: ControlMode = 'keys',
  difficulty = 1,
): RunState {
  const starter = STARTER_SQUADS.find((s) => s.id === starterId) ?? STARTER_SQUADS[0];

  const state: RunState = {
    phase: 'title',
    paused: false,
    wave: 1,
    difficulty: clamp(difficulty, 1, 5),
    endless: false,
    biome: 'meadow',
    score: 0,
    gold: 6,
    shopLevel: 1,
    rerollCost: 2,
    freeRerolls: 0,
    healCost: 3,
    healedThisShop: false,
    nextWaveEliteBoost: false,
    controlMode,

    squad: [],
    trail: [],
    headAngle: 0,
    dashTimer: 0,
    dashCooldown: 0,
    hasteTimer: 0,
    frenzyTimer: 0,
    critBoostTimer: 0,
    invulnTimer: 0,
    ultCharge: 0,
    ultFlashTimer: 0,
    perfectDashTimer: 0,
    perfectDashCooldown: 0,

    relics: [],
    shopSlots: [],
    relicShopSlots: [],
    relicDraftOptions: [],
    crossroadsOptions: [],

    enemies: [],
    summons: [],
    arenaSpots: [],
    pillars: [],
    projectiles: [],
    zones: [],
    pickups: [],
    particles: [],
    floatingTexts: [],
    lightningArcs: [],
    decals: [],
    mergeToast: null,
    achievementToast: null,

    pendingGroups: [],
    waveElapsed: 0,
    waveTotalEnemies: 0,
    waveBannerTimer: 0,
    waveClearTimer: 0,
    bossBannerTimer: 0,
    bossBannerName: '',

    cameraShake: 0,
    hitstopTimer: 0,
    coinCombo: 0,
    coinComboTimer: 0,
    combo: 0,
    comboTimer: 0,
    dashGhosts: [],

    stats: {
      enemiesDefeated: 0,
      goldEarned: 0,
      mergesCompleted: 0,
      damageDealt: 0,
    },
    tutorial: {
      steered: false,
      dashed: false,
      hintAlpha: 1,
    },
    nextUid: 1,
  };

  for (const heroId of starter.heroIds) {
    state.squad.push(createHeroInstance(state.nextUid++, heroId, 1, state));
  }
  refreshSquadStats(state);
  state.trail = initSnakePositions(
    state.squad,
    ARENA.x + ARENA.w * 0.45,
    ARENA.y + ARENA.h * 0.52,
    0,
  );
  return state;
}

export class GameEngine {
  public state: RunState;
  public persistent: PersistentData;
  public callbacks: EngineCallbacks;
  public selectedStarterId = STARTER_SQUADS[0].id;
  public selectedDifficulty = 1;

  constructor(callbacks: EngineCallbacks = {}) {
    this.persistent = loadPersistentData();
    this.callbacks = callbacks;
    this.state = createInitialRunState(
      this.selectedStarterId,
      this.persistent.controlMode,
      this.selectedDifficulty,
    );
  }

  public startRun(starterId: string, difficulty = this.selectedDifficulty): void {
    this.selectedStarterId = starterId;
    this.selectedDifficulty = clamp(difficulty, 1, 5);
    this.state = createInitialRunState(
      starterId,
      this.persistent.controlMode,
      this.selectedDifficulty,
    );
    this.persistent.totalRuns += 1;
    savePersistentData(this.persistent);
    this.startWave(1);
    this.callbacks.onStateChange?.();
  }

  public startWave(waveNum: number): void {
    const waveDef = getWaveDef(waveNum);
    this.state.wave = waveNum;
    this.state.biome = waveDef.biome;
    this.state.phase = 'wave';
    this.state.paused = false;
    this.state.enemies = [];
    this.state.summons = [];
    this.state.arenaSpots = createBiomeArenaSpots(
      waveDef.biome,
      () => this.state.nextUid++,
    );
    this.state.pillars = createBiomePillars(
      waveDef.biome,
      waveNum,
      () => this.state.nextUid++,
    );
    this.state.projectiles = [];
    this.state.zones = [];
    this.state.pickups = [];
    this.state.lightningArcs = [];
    this.state.decals = [];
    this.state.mergeToast = null;
    this.state.critBoostTimer = 0;
    this.state.pendingGroups = waveDef.groups.map((g) => ({ ...g }));
    this.state.waveElapsed = 0;
    this.state.waveTotalEnemies = waveDef.groups.reduce((s, g) => s + g.count, 0);
    this.state.waveBannerTimer = 2.0;
    this.state.waveClearTimer = 0;
    this.state.dashTimer = 0;
    this.state.dashCooldown = 0;
    this.state.invulnTimer = 1.0;
    this.state.combo = 0;
    this.state.comboTimer = 0;
    this.state.dashGhosts = [];

    if (waveDef.isBossWave && waveDef.bossKind) {
      this.state.bossBannerTimer = 2.4;
      this.state.bossBannerName = ENEMIES[waveDef.bossKind].name;
    } else {
      this.state.bossBannerTimer = 0;
      this.state.bossBannerName = '';
    }

    // Center snake cleanly
    this.state.headAngle = 0;
    this.state.trail = initSnakePositions(
      this.state.squad,
      ARENA.x + ARENA.w * 0.42,
      ARENA.y + ARENA.h * 0.55,
      0,
    );

    this.saveActiveRun();
    this.callbacks.onWaveStart?.(waveNum, waveDef.isBossWave);
    this.callbacks.onStateChange?.();
  }

  public update(rawDt: number, input: InputState): void {
    const dt = clamp(rawDt, 0, 0.05);
    if (this.state.paused) return;

    if (this.state.phase === 'title') {
      // Live attract-mode risograph battle on the title background!
      const t = performance.now() * 0.001;
      const attractInput: InputState = {
        left: Math.sin(t * 0.9) > 0.35,
        right: Math.sin(t * 0.9) < -0.35,
        dashPressed: false,
        mouseX: 0,
        mouseY: 0,
        mouseActive: false,
      };
      this.state.controlMode = 'keys';
      for (const h of this.state.squad) {
        h.alive = true;
        h.hp = h.maxHp;
      }
      if (this.state.enemies.length < 4) {
        const angle = Math.random() * Math.PI * 2;
        spawnEnemy(
          this.state,
          Math.random() < 0.3 ? 'spore_puffer' : 'slime_hopper',
          ARENA.x + ARENA.w / 2 + Math.cos(angle) * 280,
          ARENA.y + ARENA.h / 2 + Math.sin(angle) * 160,
          0.7,
          0.85,
          0.3,
        );
      }
      updateSnakeMovement(this.state, attractInput, dt);
      updateHeroesCombat(this.state, dt);
      updateEnemies(this.state, dt);
      updateProjectiles(this.state, dt);
      updateZones(this.state, dt);
      updatePickups(this.state, dt, false);
      updateVfx(this.state, dt);
      return;
    }

    if (this.state.phase !== 'wave' && this.state.phase !== 'wave_clear') {
      return;
    }

    if (this.state.cameraShake > 0) {
      this.state.cameraShake = Math.max(0, this.state.cameraShake - dt * 28);
    }
    if (this.state.waveBannerTimer > 0) {
      this.state.waveBannerTimer = Math.max(0, this.state.waveBannerTimer - dt);
    }
    if (this.state.bossBannerTimer > 0) {
      this.state.bossBannerTimer = Math.max(0, this.state.bossBannerTimer - dt);
    }
    if (this.state.comboTimer > 0) {
      this.state.comboTimer = Math.max(0, this.state.comboTimer - dt);
      if (this.state.comboTimer === 0) this.state.combo = 0;
    }
    for (let i = this.state.dashGhosts.length - 1; i >= 0; i--) {
      this.state.dashGhosts[i].alpha -= dt * 3.5;
      if (this.state.dashGhosts[i].alpha <= 0) this.state.dashGhosts.splice(i, 1);
    }
    if (this.state.dashTimer > 0 && Math.random() < dt * 28) {
      for (const h of this.state.squad) {
        if (h.alive) {
          this.state.dashGhosts.push({
            x: h.x,
            y: h.y,
            angle: h.angle,
            defId: h.defId,
            alpha: 0.42,
          });
        }
      }
    }

    if (this.state.hitstopTimer > 0) {
      this.state.hitstopTimer = Math.max(0, this.state.hitstopTimer - dt);
      return;
    }

    // Tutorial fade-out once player steers & dashes
    if (this.state.wave === 1 && this.state.tutorial.steered && this.state.tutorial.dashed) {
      this.state.tutorial.hintAlpha = Math.max(0, this.state.tutorial.hintAlpha - dt * 1.4);
    }

    updateSnakeMovement(this.state, input, dt, {
      onWallBounce: (x, y, ang) => {
        spawnParticles(this.state, x, y, '#FFE066', 6, 95, 4, 0.28);
        this.callbacks.onWallBounce?.(x, y, ang);

        if (this.state.relics.includes('spiky_saddle')) {
          for (let k = 0; k < 6; k++) {
            const spikeAng = ang + ((k - 2.5) / 3) * 0.9;
            this.state.projectiles.push({
              uid: this.state.nextUid++,
              fromPlayer: true,
              kind: 'arrow',
              x,
              y,
              vx: Math.cos(spikeAng) * 340,
              vy: Math.sin(spikeAng) * 340,
              radius: 7,
              damage: 16 + this.state.wave * 2,
              life: 0.75,
              maxLife: 0.75,
              pierce: 2,
              bouncesLeft: 0,
              color: '#10B981',
              hitIds: new Set(),
            });
          }
        }
      },
      onDash: (x, y, gale4) => {
        spawnRingParticle(this.state, x, y, '#A5F3FC', 42, 0.28);
        spawnParticles(this.state, x, y, '#FFFFFF', 10, 130, 4, 0.3);
        this.callbacks.onDash?.(x, y, gale4);

        if (gale4) {
          for (const hero of this.state.squad) {
            if (!hero.alive) continue;
            this.state.projectiles.push({
              uid: this.state.nextUid++,
              fromPlayer: true,
              ownerHeroUid: hero.uid,
              kind: 'wind_blade',
              x: hero.x,
              y: hero.y,
              vx: Math.cos(hero.angle) * 420,
              vy: Math.sin(hero.angle) * 420,
              radius: 9,
              damage: 20 + this.state.wave * 3,
              life: 0.7,
              maxLife: 0.7,
              pierce: 3,
              bouncesLeft: 0,
              color: '#34D399',
              hitIds: new Set(),
            });
          }
        }
      },
    });

    if (this.state.phase === 'wave') {
      if (input.ultPressed) {
        triggerSynergyUlt(this.state, this.callbacks);
      }
      updateWaveSpawning(this.state, dt);
      updateArenaSpots(this.state, dt, this.callbacks);
      updateHeroesCombat(this.state, dt, this.callbacks);
      updateSummons(this.state, dt, this.callbacks);
      updateEnemies(this.state, dt, this.callbacks);
      updateProjectiles(this.state, dt, this.callbacks);
      updateZones(this.state, dt, this.callbacks);
      updatePickups(this.state, dt, false, this.callbacks);
      updateVfx(this.state, dt);

      // Check defeat
      if (this.state.squad.every((h) => !h.alive)) {
        this.triggerGameOver();
        return;
      }

      // Check wave clear
      if (this.state.pendingGroups.length === 0 && this.state.enemies.length === 0) {
        this.state.phase = 'wave_clear';
        this.state.waveClearTimer = 1.2;
        this.state.projectiles = [];
        this.state.zones = [];
        this.state.summons = [];
        this.callbacks.onWaveClear?.(this.state.wave);
      }
    } else if (this.state.phase === 'wave_clear') {
      updatePickups(this.state, dt, true, this.callbacks);
      updateVfx(this.state, dt);
      this.state.waveClearTimer -= dt;
      if (this.state.waveClearTimer <= 0) {
        this.finishWaveClear();
      }
    }
  }

  public checkAchievements(): void {
    for (const h of this.state.squad) {
      if (!this.persistent.discoveredHeroes.includes(h.defId)) {
        this.persistent.discoveredHeroes.push(h.defId);
      }
    }
    for (const r of this.state.relics) {
      if (!this.persistent.discoveredRelics.includes(r)) {
        this.persistent.discoveredRelics.push(r);
      }
    }
    const newly = checkAndUnlockAchievements(this.state, this.persistent);
    if (newly.length > 0) {
      const first = newly[0];
      this.state.achievementToast = {
        title: `Başarım: ${first.title}`,
        subtitle: first.rewardText ?? first.description,
        ts: Date.now(),
      };
      savePersistentData(this.persistent);
    }
  }

  private finishWaveClear(): void {
    const reward = computeWaveRewardGold(this.state);
    this.state.gold += reward;
    this.state.stats.goldEarned += reward;
    this.state.score += 100 + this.state.wave * 25;
    applyBetweenWaveHealing(this.state);

    if (this.state.wave > this.persistent.bestWave) {
      this.persistent.bestWave = this.state.wave;
    }
    if (this.state.score > this.persistent.bestScore) {
      this.persistent.bestScore = this.state.score;
    }

    // Wave 20 victory!
    if (this.state.wave === 20 && !this.state.endless) {
      this.state.phase = 'victory';
      this.clearSavedRun();
      this.persistent.victories += 1;
      this.persistent.maxUnlockedDifficulty = Math.min(
        5,
        Math.max(this.persistent.maxUnlockedDifficulty, this.state.difficulty + 1),
      );
      this.checkAchievements();
      savePersistentData(this.persistent);
      this.callbacks.onVictory?.();
      this.callbacks.onStateChange?.();
      return;
    }

    savePersistentData(this.persistent);

    // Boss waves (5, 10, 15, or 25/30... in endless) trigger free Relic Draft first
    const waveDef = getWaveDef(this.state.wave);
    if (waveDef.isBossWave) {
      const options = rollRelicDraftOptions(this.state.relics, 3);
      if (options.length > 0) {
        this.state.relicDraftOptions = options;
        this.state.phase = 'relic_draft';
        this.saveActiveRun();
        this.checkAchievements();
        this.callbacks.onStateChange?.();
        return;
      }
    }

    // Crossroads event after Waves 3, 7, 12, 17
    if ([3, 7, 12, 17].includes(this.state.wave)) {
      this.state.crossroadsOptions = [
        {
          id: 'elite_rush',
          title: 'Elit Baskın',
          subtitle: '+6 Altın & +1 Ücretsiz Yenileme kazan, ancak sonraki dalgada daha fazla Elit gelir!',
          accent: '#FF3B6B',
        },
        {
          id: 'heal_spring',
          title: 'Şifa Pınarı',
          subtitle: 'Düşenleri dirilt ve tüm takıma ücretsiz +%50 Maks Can iyileşmesi sağla.',
          accent: '#00D4C8',
        },
        {
          id: 'smuggler',
          title: 'Kaçakçı Pazarı',
          subtitle: 'Ücretsiz +1 Dükkan Seviyesi (Sv.5 ise +5 Altın) ve +1 Ücretsiz Yenileme.',
          accent: '#FFD60A',
        },
      ];
      this.state.phase = 'crossroads';
      this.saveActiveRun();
      this.checkAchievements();
      this.callbacks.onStateChange?.();
      return;
    }

    this.openShop();
  }

  public chooseCrossroads(optionId: 'elite_rush' | 'heal_spring' | 'smuggler'): void {
    if (optionId === 'elite_rush') {
      this.state.gold += 6;
      this.state.stats.goldEarned += 6;
      this.state.nextWaveEliteBoost = true;
      this.openShop();
      this.state.freeRerolls += 1;
    } else if (optionId === 'heal_spring') {
      for (const h of this.state.squad) {
        h.alive = true;
        h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.5));
      }
      this.openShop();
    } else {
      if (this.state.shopLevel < 5) {
        this.state.shopLevel += 1;
      } else {
        this.state.gold += 5;
        this.state.stats.goldEarned += 5;
      }
      this.openShop();
      this.state.freeRerolls += 1;
    }
    this.state.crossroadsOptions = [];
    this.saveActiveRun();
    this.callbacks.onStateChange?.();
  }

  public openShop(): void {
    this.state.phase = 'shop';
    this.state.healedThisShop = false;
    // Gentle automatic shop level catch-up if player is far ahead in waves
    const minLevelByWave =
      this.state.wave >= 13 ? 4 : this.state.wave >= 8 ? 3 : this.state.wave >= 4 ? 2 : 1;
    if (this.state.shopLevel < minLevelByWave) {
      this.state.shopLevel = minLevelByWave;
    }
    this.state.freeRerolls = this.state.relics.includes('lucky_clover') ? 1 : 0;
    this.state.shopSlots = rollHeroShop(this.state.shopLevel, this.state.shopSlots);
    this.state.relicShopSlots = rollRelicShop(this.state.relics, 2);
    this.saveActiveRun();
    this.checkAchievements();
    this.callbacks.onStateChange?.();
  }

  public saveActiveRun(): void {
    try {
      const s = this.state;
      if (s.phase === 'title' || s.phase === 'victory' || s.phase === 'gameover') return;
      const snapshot = {
        selectedStarterId: this.selectedStarterId,
        phase: s.phase === 'wave' || s.phase === 'wave_clear' ? 'wave' : s.phase,
        wave: s.wave,
        difficulty: s.difficulty,
        endless: s.endless,
        biome: s.biome,
        score: s.score,
        gold: s.gold,
        shopLevel: s.shopLevel,
        freeRerolls: s.freeRerolls,
        healedThisShop: s.healedThisShop,
        nextWaveEliteBoost: s.nextWaveEliteBoost,
        ultCharge: s.ultCharge,
        squad: s.squad,
        relics: s.relics,
        shopSlots: s.shopSlots,
        relicShopSlots: s.relicShopSlots,
        relicDraftOptions: s.relicDraftOptions,
        crossroadsOptions: s.crossroadsOptions,
        stats: s.stats,
        nextUid: s.nextUid,
      };
      localStorage.setItem(RUN_SAVE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  public getSavedRunSummary(): { wave: number; difficulty: number; gold: number; squadSize: number } | null {
    try {
      const raw = localStorage.getItem(RUN_SAVE_KEY);
      if (!raw) return null;
      const snap = JSON.parse(raw);
      if (!snap || typeof snap.wave !== 'number' || !Array.isArray(snap.squad) || snap.squad.length === 0) {
        return null;
      }
      return {
        wave: snap.wave,
        difficulty: snap.difficulty ?? 1,
        gold: snap.gold ?? 0,
        squadSize: snap.squad.length,
      };
    } catch {
      return null;
    }
  }

  public resumeSavedRun(): boolean {
    try {
      const raw = localStorage.getItem(RUN_SAVE_KEY);
      if (!raw) return false;
      const snap = JSON.parse(raw);
      if (!snap || !Array.isArray(snap.squad) || snap.squad.length === 0) return false;

      this.selectedStarterId = snap.selectedStarterId ?? this.selectedStarterId;
      this.selectedDifficulty = clamp(snap.difficulty ?? 1, 1, 5);
      this.state = createInitialRunState(
        this.selectedStarterId,
        this.persistent.controlMode,
        this.selectedDifficulty,
      );
      const s = this.state;
      s.wave = snap.wave;
      s.endless = Boolean(snap.endless);
      s.biome = snap.biome ?? s.biome;
      s.score = snap.score ?? 0;
      s.gold = snap.gold ?? 6;
      s.shopLevel = snap.shopLevel ?? 1;
      s.freeRerolls = snap.freeRerolls ?? 0;
      s.healedThisShop = Boolean(snap.healedThisShop);
      s.nextWaveEliteBoost = Boolean(snap.nextWaveEliteBoost);
      s.ultCharge = snap.ultCharge ?? 0;
      s.squad = snap.squad;
      s.relics = Array.isArray(snap.relics) ? snap.relics : [];
      s.shopSlots = Array.isArray(snap.shopSlots) ? snap.shopSlots : [];
      s.relicShopSlots = Array.isArray(snap.relicShopSlots) ? snap.relicShopSlots : [];
      s.relicDraftOptions = Array.isArray(snap.relicDraftOptions) ? snap.relicDraftOptions : [];
      s.crossroadsOptions = Array.isArray(snap.crossroadsOptions) ? snap.crossroadsOptions : [];
      if (snap.stats) s.stats = { ...s.stats, ...snap.stats };
      s.nextUid = Math.max(s.nextUid, snap.nextUid ?? 100);
      refreshSquadStats(s);

      if (snap.phase === 'shop' || snap.phase === 'crossroads' || snap.phase === 'relic_draft') {
        s.phase = snap.phase;
        this.callbacks.onStateChange?.();
      } else {
        this.startWave(s.wave);
      }
      return true;
    } catch {
      return false;
    }
  }

  public clearSavedRun(): void {
    try {
      localStorage.removeItem(RUN_SAVE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  public continueEndless(): void {
    this.state.endless = true;
    this.openShop();
  }

  public triggerGameOver(): void {
    this.state.phase = 'gameover';
    this.clearSavedRun();
    if (this.state.wave > this.persistent.bestWave) {
      this.persistent.bestWave = this.state.wave;
    }
    if (this.state.score > this.persistent.bestScore) {
      this.persistent.bestScore = this.state.score;
    }
    savePersistentData(this.persistent);
    this.callbacks.onGameOver?.();
    this.callbacks.onStateChange?.();
  }

  public setControlMode(mode: ControlMode): void {
    this.state.controlMode = mode;
    this.persistent.controlMode = mode;
    savePersistentData(this.persistent);
    this.callbacks.onStateChange?.();
  }

  public getSynergies() {
    return computeSynergies(this.state.squad);
  }

  public spawnDebugEnemyForTest(kind: Parameters<typeof spawnEnemy>[1]): void {
    spawnEnemy(this.state, kind, ARENA.x + 200, ARENA.y + 200, 1, 1, 0);
  }
}
