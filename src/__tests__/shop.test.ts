import { describe, expect, it } from 'vitest';
import { computeSynergies } from '../game/data/synergies';
import { createInitialRunState, GameEngine } from '../game/simulation/engine';
import {
  buyHero,
  canBuyHero,
  computeBaseInterest,
  computeWaveRewardGold,
  createHeroInstance,
  getMaxSquadSize,
  getRarityOddsForShopLevel,
  healSquadInShop,
  sellHero,
  upgradeShopLevel,
} from '../game/simulation/shop';

describe('Shop, Merging & Synergies', () => {
  it('merges 3x Tier 1 into Tier 2 and 3x Tier 2 into Tier 3', () => {
    const state = createInitialRunState('meadow_scouts');
    state.gold = 100;
    // Already has 1 bramble (T1)
    state.squad.push(createHeroInstance(state.nextUid++, 'bramble', 1, state));
    state.shopSlots = [
      { heroId: 'bramble', locked: false, sold: false },
      { heroId: null, locked: false, sold: true },
      { heroId: null, locked: false, sold: true },
      { heroId: null, locked: false, sold: true },
    ];

    const res = buyHero(state, 0);
    expect(res.ok).toBe(true);
    expect(res.merges).toHaveLength(1);
    expect(res.merges[0]).toEqual({ defId: 'bramble', newTier: 2 });
    const brambles = state.squad.filter((h) => h.defId === 'bramble');
    expect(brambles).toHaveLength(1);
    expect(brambles[0].tier).toBe(2);

    // Now add 1 more T2 bramble and buy 2x T1 -> T2? Wait: add 1 T2 bramble + 2 T1 bramble, then buy 1 T1 bramble -> T2 -> T3!
    state.squad.push(createHeroInstance(state.nextUid++, 'bramble', 2, state));
    state.squad.push(createHeroInstance(state.nextUid++, 'bramble', 1, state));
    state.squad.push(createHeroInstance(state.nextUid++, 'bramble', 1, state));
    state.shopSlots[0] = { heroId: 'bramble', locked: false, sold: false };
    const res2 = buyHero(state, 0);
    expect(res2.ok).toBe(true);
    expect(res2.merges.map((m) => m.newTier)).toEqual([2, 3]);
    expect(state.squad.filter((h) => h.defId === 'bramble')[0].tier).toBe(3);
  });

  it('allows buying at full squad cap ONLY if it triggers a merge', () => {
    const state = createInitialRunState('meadow_scouts');
    state.gold = 50;
    const cap = getMaxSquadSize(state);
    while (state.squad.length < cap) {
      state.squad.push(createHeroInstance(state.nextUid++, 'bramble', 1, state));
    }
    state.shopSlots = [
      { heroId: 'ember', locked: false, sold: false },
      { heroId: 'bramble', locked: false, sold: false },
      { heroId: null, locked: false, sold: true },
      { heroId: null, locked: false, sold: true },
    ];

    expect(canBuyHero(state, 0)).toBe(false); // Ember wouldn't merge
    expect(canBuyHero(state, 1)).toBe(true); // Bramble merges 3x T1 -> T2
  });

  it('prevents selling the last remaining hero and refunds gold otherwise', () => {
    const state = createInitialRunState('meadow_scouts');
    const startGold = state.gold;
    const refund1 = sellHero(state, 1);
    expect(refund1).toBeGreaterThan(0);
    expect(state.gold).toBe(startGold + refund1);
    expect(state.squad).toHaveLength(1);

    const refundLast = sellHero(state, 0);
    expect(refundLast).toBe(0);
    expect(state.squad).toHaveLength(1);
  });

  it('counts unique hero types for synergy breakpoints', () => {
    const state = createInitialRunState('meadow_scouts'); // bramble (vanguard, gale), pip (ranger, gale)
    // Duplicate pip should NOT increase gale to 3
    state.squad.push(createHeroInstance(state.nextUid++, 'pip', 1, state));
    let syns = computeSynergies(state.squad);
    expect(syns.find((s) => s.id === 'gale')?.count).toBe(2);
    expect(syns.find((s) => s.id === 'gale')?.tier).toBe(2);

    // Adding clover (arcane, gale) + zephyra (vanguard, gale) unlocks Gale 4!
    state.squad.push(createHeroInstance(state.nextUid++, 'clover', 1, state));
    state.squad.push(createHeroInstance(state.nextUid++, 'zephyra', 1, state));
    syns = computeSynergies(state.squad);
    expect(syns.find((s) => s.id === 'gale')?.count).toBe(4);
    expect(syns.find((s) => s.id === 'gale')?.tier).toBe(4);
  });

  it('computes interest at +1 per 10 gold capped at +5 (50g+) and adds +2 for Golden Piggy', () => {
    const state = createInitialRunState('meadow_scouts');
    state.wave = 4;
    expect(computeBaseInterest(9)).toBe(0);
    expect(computeBaseInterest(10)).toBe(1);
    expect(computeBaseInterest(20)).toBe(2);
    expect(computeBaseInterest(50)).toBe(5);
    expect(computeBaseInterest(60)).toBe(5);
    expect(computeBaseInterest(100)).toBe(5);

    state.gold = 50;
    const withoutPiggy = computeWaveRewardGold(state);
    state.relics.push('golden_piggy');
    const withPiggy = computeWaveRewardGold(state);
    expect(withPiggy - withoutPiggy).toBe(2);
  });

  it('allows healing the squad once per shop for 3 gold', () => {
    const state = createInitialRunState('meadow_scouts');
    state.gold = 10;
    state.squad[0].hp = 40;
    state.squad[1].alive = false;
    state.squad[1].hp = 0;

    expect(healSquadInShop(state)).toBe(true);
    expect(state.gold).toBe(7);
    expect(state.squad[0].hp).toBeGreaterThan(40);
    expect(state.squad[1].alive).toBe(true);
    expect(healSquadInShop(state)).toBe(false); // once per shop
  });

  it('upgrades shop level up to 5 and shifts rarity odds', () => {
    const state = createInitialRunState('meadow_scouts');
    state.gold = 50;
    expect(state.shopLevel).toBe(1);
    expect(getRarityOddsForShopLevel(1)[5]).toBe(0);

    expect(upgradeShopLevel(state)).toBe(true);
    expect(state.shopLevel).toBe(2);
    expect(state.gold).toBe(44);
    expect(getRarityOddsForShopLevel(2)[5]).toBeGreaterThan(0);

    state.shopLevel = 5;
    expect(upgradeShopLevel(state)).toBe(false);
  });

  it('preserves both hero shop and item market across rounds when shopLocked is true', () => {
    const engine = new GameEngine();
    engine.startRun('meadow_scouts');
    engine.openShop();
    const savedHeroes = engine.state.shopSlots.map((sl) => ({ ...sl }));
    const savedRelics = engine.state.relicShopSlots.map((sl) => ({ ...sl }));

    engine.state.shopLocked = true;
    engine.openShop();

    expect(engine.state.shopLocked).toBe(false);
    expect(engine.state.shopSlots).toEqual(savedHeroes);
    expect(engine.state.relicShopSlots).toEqual(savedRelics);
  });
});
