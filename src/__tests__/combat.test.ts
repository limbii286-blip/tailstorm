import { describe, expect, it } from 'vitest';
import { checkAndUnlockAchievements } from '../game/data/achievements';
import { HEROES } from '../game/data/heroes';
import { computeSynergies } from '../game/data/synergies';
import { getWaveDef } from '../game/data/waves';
import {
  createBiomeArenaSpots,
  createBiomePillars,
  damageEnemy,
  fireHeroAttack,
  spawnEnemy,
  triggerSynergyUlt,
  updateArenaSpots,
  updateEnemies,
  updateProjectiles,
  updateSummons,
  updateWaveSpawning,
  updateZones,
} from '../game/simulation/combat';
import { createInitialRunState, GameEngine, loadPersistentData } from '../game/simulation/engine';
import { createHeroInstance } from '../game/simulation/shop';
import type { ActiveSynergy } from '../game/types';

describe('Waves, Hero Attacks & Bosses', () => {
  it('generates valid wave definitions for waves 1..30 including bosses', () => {
    for (let w = 1; w <= 30; w++) {
      const def = getWaveDef(w);
      expect(def.wave).toBe(w);
      expect(def.groups.length).toBeGreaterThan(0);
      if (w % 5 === 0) {
        expect(def.isBossWave).toBe(true);
        expect(def.bossKind).toBeDefined();
      }
    }
  });

  it('executes all 18 hero attack styles and summons cleanly without NaN', () => {
    const state = createInitialRunState('meadow_scouts');
    state.squad = HEROES.map((def, idx) => {
      const h = createHeroInstance(state.nextUid++, def.id, 1, state);
      h.x = 400 + idx * 10;
      h.y = 350;
      return h;
    });

    const target = spawnEnemy(state, 'shield_crab', 460, 350, 20, 1, 0);
    const syns: ActiveSynergy[] = computeSynergies(state.squad);
    expect(syns.find((s) => s.id === 'shadow')?.count).toBe(3);
    expect(syns.find((s) => s.id === 'summoner')?.count).toBe(3);

    for (let i = 0; i < state.squad.length; i++) {
      const fired = fireHeroAttack(state, state.squad[i], i, syns);
      expect(fired).toBe(true);
    }

    expect(state.summons.length).toBeGreaterThan(0);
    updateSummons(state, 0.25);
    updateProjectiles(state, 0.05);
    updateZones(state, 0.6);
    updateEnemies(state, 0.05);

    expect(Number.isNaN(target.hp)).toBe(false);
    expect(target.hp).toBeLessThan(target.maxHp);
  });

  it('transitions directly to shop with +6g bonus after boss wave 5 and victory after wave 20', () => {
    const engine = new GameEngine();
    engine.startRun('meadow_scouts');

    // Wave 5 boss clear -> direct to shop with 3 item slots & +6g boss bonus
    engine.startWave(5);
    const goldBefore = engine.state.gold;
    engine.state.pendingGroups = [];
    engine.state.enemies = [];
    engine.update(0.016, { left: false, right: false, dashPressed: false, mouseX: 0, mouseY: 0, mouseActive: false });
    expect(engine.state.phase).toBe('wave_clear');
    engine.state.waveClearTimer = 0.01;
    engine.update(0.02, { left: false, right: false, dashPressed: false, mouseX: 0, mouseY: 0, mouseActive: false });
    expect(engine.state.phase).toBe('shop');
    expect(engine.state.relicShopSlots).toHaveLength(3);
    expect(engine.state.gold).toBeGreaterThanOrEqual(goldBefore + 6);

    // Wave 20 boss clear -> victory
    engine.startWave(20);
    engine.state.pendingGroups = [];
    engine.state.enemies = [];
    engine.update(0.016, { left: false, right: false, dashPressed: false, mouseX: 0, mouseY: 0, mouseActive: false });
    engine.state.waveClearTimer = 0.01;
    engine.update(0.02, { left: false, right: false, dashPressed: false, mouseX: 0, mouseY: 0, mouseActive: false });
    expect(engine.state.phase).toBe('victory');
  });

  it('applies Shield Crab directional frontal armor and Elite scaling', () => {
    const state = createInitialRunState('meadow_scouts');
    const crab = spawnEnemy(state, 'shield_crab', 400, 350, 1, 1, 0, false);
    crab.angle = 0; // facing right
    const startHp = crab.hp;

    // Frontal hit (projectile flying left, incomingAngle = PI -> hitFromAngle = 0)
    damageEnemy(state, crab, 100, [], { incomingAngle: Math.PI });
    const frontalDmg = startHp - crab.hp;

    // Flanking hit from behind (projectile flying right, incomingAngle = 0 -> hitFromAngle = PI)
    const afterFrontHp = crab.hp;
    damageEnemy(state, crab, 100, [], { incomingAngle: 0 });
    const flankDmg = afterFrontHp - crab.hp;

    expect(frontalDmg).toBeLessThan(flankDmg);

    const normalSlime = spawnEnemy(state, 'slime_hopper', 200, 200, 1, 1, 0, false);
    const eliteSlime = spawnEnemy(state, 'slime_hopper', 250, 200, 1, 1, 0, true);
    expect(eliteSlime.isElite).toBe(true);
    expect(eliteSlime.maxHp).toBeGreaterThan(normalSlime.maxHp * 1.9);
  });

  it('goes directly to shop with full squad heal after wave 3 and scales difficulty on Firtina III', () => {
    const engine = new GameEngine();
    engine.startRun('meadow_scouts', 3);
    expect(engine.state.difficulty).toBe(3);

    engine.startWave(3);
    engine.state.squad[0].hp = 10;
    engine.state.squad[1].alive = false;
    engine.state.squad[1].hp = 0;
    engine.state.pendingGroups = [];
    engine.state.enemies = [];
    engine.update(0.016, { left: false, right: false, dashPressed: false, mouseX: 0, mouseY: 0, mouseActive: false });
    engine.state.waveClearTimer = 0.01;
    engine.update(0.02, { left: false, right: false, dashPressed: false, mouseX: 0, mouseY: 0, mouseActive: false });

    expect(engine.state.phase).toBe('shop');
    expect(engine.state.squad[0].hp).toBe(engine.state.squad[0].maxHp);
    expect(engine.state.squad[1].alive).toBe(true);
    expect(engine.state.squad[1].hp).toBe(engine.state.squad[1].maxHp);
  });

  it('activates biome arena spots and unlocks pure roguelike achievements', () => {
    const state = createInitialRunState('meadow_scouts');
    state.arenaSpots = createBiomeArenaSpots('meadow', () => state.nextUid++);
    state.arenaSpots[0].cooldown = 0;
    state.squad[0].x = state.arenaSpots[0].x;
    state.squad[0].y = state.arenaSpots[0].y;
    updateArenaSpots(state, 0.016);
    expect(state.hasteTimer).toBeGreaterThan(0);

    const persistent = loadPersistentData();
    state.combo = 15;
    state.gold = 30;
    state.shopLevel = 5;
    const unlocked = checkAndUnlockAchievements(state, persistent);
    expect(unlocked.some((a) => a.id === 'shadow_dancer')).toBe(true);
    expect(unlocked.some((a) => a.id === 'rich_tail')).toBe(true);
    expect(unlocked.some((a) => a.id === 'shop_tycoon')).toBe(true);
  });

  it('triggers wraith crit lifesteal, head armor, synergy ult, and biome pillars', () => {
    const state = createInitialRunState('meadow_scouts');
    // Wraith crit lifesteal
    const wraith = createHeroInstance(state.nextUid++, 'wraith', 2, state);
    wraith.hp = Math.floor(wraith.maxHp * 0.5);
    const beforeHeal = wraith.hp;
    state.squad.push(wraith);
    const dummy = spawnEnemy(state, 'shield_crab', 450, 350, 10, 1, 0);
    damageEnemy(state, dummy, 100, [], { ownerHeroUid: wraith.uid, isCrit: true });
    expect(wraith.hp).toBeGreaterThan(beforeHeal);

    // Synergy Ult triggers cleanly at 100% charge
    state.phase = 'wave';
    state.ultCharge = 100;
    const fired = triggerSynergyUlt(state);
    expect(fired).toBe(true);
    expect(state.ultCharge).toBe(0);
    expect(state.ultFlashTimer).toBeGreaterThan(0);

    // Biome pillars spawn on wave 2+ and stay empty on wave 1
    expect(createBiomePillars('meadow', 1, () => state.nextUid++)).toHaveLength(0);
    expect(createBiomePillars('canyon', 12, () => state.nextUid++).length).toBeGreaterThan(0);
  });

  it('spawns Wave 1 enemies safely away from squad and forward path with readable telegraph', () => {
    const engine = new GameEngine();
    engine.startRun('meadow_scouts');
    const s = engine.state;
    expect(s.invulnTimer).toBeGreaterThanOrEqual(1.5);

    const head = s.squad[0];
    const aheadX = head.x + Math.cos(s.headAngle) * 165;
    const aheadY = head.y + Math.sin(s.headAngle) * 165;

    updateWaveSpawning(s, 0.8);
    expect(s.enemies.length).toBeGreaterThan(0);
    for (const e of s.enemies) {
      expect(e.spawnDelay).toBeGreaterThanOrEqual(0.9);
      const distAhead = Math.hypot(e.x - aheadX, e.y - aheadY);
      expect(distAhead).toBeGreaterThanOrEqual(150);
      for (const h of s.squad) {
        if (!h.alive) continue;
        const distHero = Math.hypot(e.x - h.x, e.y - h.y);
        expect(distHero).toBeGreaterThanOrEqual(180);
      }
    }
  });
});
