import { describe, expect, it } from 'vitest';
import { HEROES } from '../game/data/heroes';
import { getWaveDef } from '../game/data/waves';
import { fireHeroAttack, spawnEnemy, updateEnemies, updateProjectiles, updateZones } from '../game/simulation/combat';
import { createInitialRunState, GameEngine } from '../game/simulation/engine';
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

  it('executes all 12 hero attack styles cleanly without NaN', () => {
    const state = createInitialRunState('meadow_scouts');
    state.squad = HEROES.map((def, idx) => {
      const h = createHeroInstance(state.nextUid++, def.id, 1, state);
      h.x = 400 + idx * 10;
      h.y = 350;
      return h;
    });

    const target = spawnEnemy(state, 'shield_crab', 460, 350, 10, 1, 0);
    const syns: ActiveSynergy[] = [];
    for (let i = 0; i < state.squad.length; i++) {
      const fired = fireHeroAttack(state, state.squad[i], i, syns);
      expect(fired).toBe(true);
    }

    updateProjectiles(state, 0.05);
    updateZones(state, 0.6);
    updateEnemies(state, 0.05);

    expect(Number.isNaN(target.hp)).toBe(false);
    expect(target.hp).toBeLessThan(target.maxHp);
  });

  it('transitions to relic_draft after boss wave 5 and victory after wave 20', () => {
    const engine = new GameEngine();
    engine.startRun('meadow_scouts');

    // Wave 5 boss clear -> relic_draft
    engine.startWave(5);
    engine.state.pendingGroups = [];
    engine.state.enemies = [];
    engine.update(0.016, { left: false, right: false, dashPressed: false, mouseX: 0, mouseY: 0, mouseActive: false });
    expect(engine.state.phase).toBe('wave_clear');
    engine.state.waveClearTimer = 0.01;
    engine.update(0.02, { left: false, right: false, dashPressed: false, mouseX: 0, mouseY: 0, mouseActive: false });
    expect(engine.state.phase).toBe('relic_draft');
    expect(engine.state.relicDraftOptions).toHaveLength(3);

    // Wave 20 boss clear -> victory
    engine.startWave(20);
    engine.state.pendingGroups = [];
    engine.state.enemies = [];
    engine.update(0.016, { left: false, right: false, dashPressed: false, mouseX: 0, mouseY: 0, mouseActive: false });
    engine.state.waveClearTimer = 0.01;
    engine.update(0.02, { left: false, right: false, dashPressed: false, mouseX: 0, mouseY: 0, mouseActive: false });
    expect(engine.state.phase).toBe('victory');
  });
});
