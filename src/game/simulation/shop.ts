import { getBaseSquadCap } from '../constants';
import { getHeroDef, getHeroTierMultipliers, HEROES } from '../data/heroes';
import { RELICS, getRelicDef } from '../data/relics';
import { computeSynergies, getSynergyTier } from '../data/synergies';
import { pickWeighted, shuffle } from '../rng';
import type { HeroInstance, RelicShopSlot, RunState, ShopSlot } from '../types';

export interface MergeEvent {
  defId: string;
  newTier: 2 | 3;
}

export function getMaxSquadSize(state: RunState): number {
  const bannerBonus = state.relics.filter((r) => r === 'twin_banner').length;
  return getBaseSquadCap(state.wave) + bannerBonus;
}

export function computeHeroMaxHp(
  defId: string,
  tier: 1 | 2 | 3,
  isHead: boolean,
  state: RunState,
): number {
  const def = getHeroDef(defId);
  const mult = getHeroTierMultipliers(tier);
  const synergies = computeSynergies(state.squad);
  const vanguardTier = getSynergyTier(synergies, 'vanguard');

  let hpMult = mult.hp;
  if (vanguardTier === 2) hpMult *= 1.2;
  else if (vanguardTier === 4) hpMult *= 1.45;

  if (state.relics.includes('giants_biscuit')) hpMult *= 1.25;
  if (isHead && state.relics.includes('headstrong_crown')) hpMult *= 1.35;

  return Math.round(def.baseHp * hpMult);
}

/**
 * Recomputes maxHp for every hero (preserving current HP ratio or delta).
 */
export function refreshSquadStats(state: RunState): void {
  for (let i = 0; i < state.squad.length; i++) {
    const hero = state.squad[i];
    const oldMax = hero.maxHp || 1;
    const newMax = computeHeroMaxHp(hero.defId, hero.tier, i === 0, state);
    if (newMax !== oldMax) {
      const ratio = hero.alive ? hero.hp / oldMax : 0;
      hero.maxHp = newMax;
      if (hero.alive) {
        hero.hp = Math.max(1, Math.min(newMax, Math.round(ratio * newMax)));
      }
    }
  }
}

export function createHeroInstance(
  uid: number,
  defId: string,
  tier: 1 | 2 | 3,
  state: RunState,
): HeroInstance {
  const maxHp = computeHeroMaxHp(defId, tier, state.squad.length === 0, state);
  return {
    uid,
    defId,
    tier,
    x: 560,
    y: 350,
    angle: 0,
    hp: maxHp,
    maxHp,
    alive: true,
    attackCooldown: Math.random() * 0.25,
    attackAnimTimer: 0,
    animPhase: Math.random() * Math.PI * 2,
    flashTimer: 0,
    shieldTimer: 0,
    hasShield: false,
    totalDamage: 0,
    attackCounter: 0,
  };
}

export function getShopLevelUpCost(level: number): number {
  if (level <= 1) return 4;
  if (level === 2) return 6;
  if (level === 3) return 8;
  if (level === 4) return 10;
  return 0;
}

export function getRarityOddsForShopLevel(level: number): Record<3 | 4 | 5, number> {
  if (level <= 1) return { 3: 85, 4: 15, 5: 0 };
  if (level === 2) return { 3: 65, 4: 30, 5: 5 };
  if (level === 3) return { 3: 45, 4: 40, 5: 15 };
  if (level === 4) return { 3: 30, 4: 42, 5: 28 };
  return { 3: 18, 4: 40, 5: 42 };
}

export function upgradeShopLevel(state: RunState): boolean {
  if (state.shopLevel >= 5) return false;
  const cost = getShopLevelUpCost(state.shopLevel);
  if (state.gold < cost) return false;
  state.gold -= cost;
  state.shopLevel += 1;
  return true;
}

export function rollHeroShop(
  shopLevel: number,
  existingSlots?: readonly ShopSlot[],
): ShopSlot[] {
  const weights = getRarityOddsForShopLevel(shopLevel);
  const byCost: Record<3 | 4 | 5, typeof HEROES> = {
    3: HEROES.filter((h) => h.cost === 3),
    4: HEROES.filter((h) => h.cost === 4),
    5: HEROES.filter((h) => h.cost === 5),
  };

  const slots: ShopSlot[] = [];
  for (let i = 0; i < 4; i++) {
    const prev = existingSlots?.[i];
    if (prev && prev.locked && !prev.sold && prev.heroId) {
      slots.push({ heroId: prev.heroId, locked: true, sold: false });
      continue;
    }
    const rarity = pickWeighted([
      { item: 3 as const, weight: weights[3] },
      { item: 4 as const, weight: weights[4] },
      { item: 5 as const, weight: weights[5] },
    ]);
    const pool = byCost[rarity];
    const picked = pool[Math.floor(Math.random() * pool.length)];
    slots.push({ heroId: picked.id, locked: false, sold: false });
  }
  return slots;
}

export function rollRelicShop(ownedRelicIds: readonly string[], count = 2): RelicShopSlot[] {
  const available = shuffle(RELICS.filter((r) => !ownedRelicIds.includes(r.id)));
  const slots: RelicShopSlot[] = [];
  for (let i = 0; i < count; i++) {
    const r = available[i];
    slots.push({ relicId: r ? r.id : null, sold: !r });
  }
  return slots;
}

export function rollRelicDraftOptions(ownedRelicIds: readonly string[], count = 3): string[] {
  const available = shuffle(RELICS.filter((r) => !ownedRelicIds.includes(r.id)));
  return available.slice(0, count).map((r) => r.id);
}

/**
 * Returns true if adding 1 Tier-1 copy of `heroId` would trigger a 3-of-a-kind merge.
 */
export function wouldMergeOnBuy(squad: readonly HeroInstance[], heroId: string): boolean {
  const t1Count = squad.filter((h) => h.defId === heroId && h.tier === 1).length;
  return t1Count >= 2;
}

export function canBuyHero(state: RunState, slotIndex: number): boolean {
  const slot = state.shopSlots[slotIndex];
  if (!slot || slot.sold || !slot.heroId) return false;
  const def = getHeroDef(slot.heroId);
  if (state.gold < def.cost) return false;
  if (state.squad.length < getMaxSquadSize(state)) return true;
  return wouldMergeOnBuy(state.squad, slot.heroId);
}

/**
 * Resolves 3-of-a-kind merges recursively (3x T1 -> T2, 3x T2 -> T3).
 */
export function resolveMerges(state: RunState): MergeEvent[] {
  const events: MergeEvent[] = [];
  let merged = true;

  while (merged) {
    merged = false;
    for (const tier of [1, 2] as const) {
      const counts = new Map<string, number[]>();
      for (let i = 0; i < state.squad.length; i++) {
        const h = state.squad[i];
        if (h.tier === tier) {
          const arr = counts.get(h.defId) ?? [];
          arr.push(i);
          counts.set(h.defId, arr);
        }
      }

      for (const [defId, indices] of counts.entries()) {
        if (indices.length >= 3) {
          const keepIdx = indices[0];
          const removeSet = new Set([indices[1], indices[2]]);
          const totalDmg =
            state.squad[indices[0]].totalDamage +
            state.squad[indices[1]].totalDamage +
            state.squad[indices[2]].totalDamage;

          const newTier = (tier + 1) as 2 | 3;
          const keeper = state.squad[keepIdx];
          keeper.tier = newTier;
          keeper.alive = true;
          keeper.totalDamage = totalDmg;
          keeper.maxHp = computeHeroMaxHp(defId, newTier, keepIdx === 0, state);
          keeper.hp = keeper.maxHp;

          state.squad = state.squad.filter((_, idx) => !removeSet.has(idx));
          state.stats.mergesCompleted += 1;
          events.push({ defId, newTier });
          merged = true;
          break;
        }
      }
      if (merged) break;
    }
  }

  refreshSquadStats(state);
  return events;
}

export function buyHero(
  state: RunState,
  slotIndex: number,
): { ok: boolean; merges: MergeEvent[] } {
  if (!canBuyHero(state, slotIndex)) return { ok: false, merges: [] };
  const slot = state.shopSlots[slotIndex];
  if (!slot.heroId) return { ok: false, merges: [] };

  const def = getHeroDef(slot.heroId);
  state.gold -= def.cost;
  slot.sold = true;
  slot.locked = false;

  const newHero = createHeroInstance(state.nextUid++, slot.heroId, 1, state);
  state.squad.push(newHero);
  const merges = resolveMerges(state);
  return { ok: true, merges };
}

export function getHeroSellValue(hero: HeroInstance): number {
  const def = getHeroDef(hero.defId);
  if (hero.tier === 1) return Math.max(2, def.cost - 1);
  if (hero.tier === 2) return def.cost * 2;
  return def.cost * 4;
}

export function sellHero(state: RunState, heroIndex: number): number {
  if (state.squad.length <= 1) return 0;
  const hero = state.squad[heroIndex];
  if (!hero) return 0;
  const refund = getHeroSellValue(hero);
  state.squad.splice(heroIndex, 1);
  state.gold += refund;
  refreshSquadStats(state);
  return refund;
}

export function moveHeroOrder(state: RunState, index: number, delta: -1 | 1): boolean {
  const target = index + delta;
  if (index < 0 || index >= state.squad.length) return false;
  if (target < 0 || target >= state.squad.length) return false;
  const temp = state.squad[index];
  state.squad[index] = state.squad[target];
  state.squad[target] = temp;
  refreshSquadStats(state);
  return true;
}

export function buyRelic(state: RunState, slotIndex: number): boolean {
  const slot = state.relicShopSlots[slotIndex];
  if (!slot || slot.sold || !slot.relicId) return false;
  const def = getRelicDef(slot.relicId);
  if (state.gold < def.cost) return false;
  state.gold -= def.cost;
  slot.sold = true;
  state.relics.push(slot.relicId);
  refreshSquadStats(state);
  return true;
}

export function pickRelicDraft(state: RunState, relicId: string): boolean {
  if (!state.relicDraftOptions.includes(relicId)) return false;
  if (!state.relics.includes(relicId)) {
    state.relics.push(relicId);
    refreshSquadStats(state);
  }
  state.relicDraftOptions = [];
  return true;
}

export function rerollShop(state: RunState): boolean {
  if (state.freeRerolls > 0) {
    state.freeRerolls -= 1;
    state.shopSlots = rollHeroShop(state.shopLevel, state.shopSlots);
    return true;
  }
  if (state.gold < state.rerollCost) return false;
  state.gold -= state.rerollCost;
  state.shopSlots = rollHeroShop(state.shopLevel, state.shopSlots);
  return true;
}

export function computeBaseInterest(gold: number): number {
  return Math.min(3, Math.floor(gold / 5));
}

export function computeWaveRewardGold(state: RunState): number {
  const base = 4 + Math.floor(state.wave / 2);
  const baseInterest = computeBaseInterest(state.gold);
  const clover = state.relics.includes('lucky_clover') ? 2 : 0;
  const piggy = state.relics.includes('golden_piggy')
    ? Math.min(5, Math.floor(state.gold / 5))
    : 0;
  return base + baseInterest + clover + piggy;
}

export function applyBetweenWaveHealing(state: RunState): void {
  const hasHoney = state.relics.includes('honey_pot');
  for (const hero of state.squad) {
    if (!hero.alive) {
      hero.alive = true;
      hero.hp = Math.max(1, Math.round(hero.maxHp * (hasHoney ? 0.5 : 0.25)));
    } else {
      const healPct = hasHoney ? 0.28 : 0.1;
      hero.hp = Math.min(hero.maxHp, hero.hp + Math.round(hero.maxHp * healPct));
    }
    hero.flashTimer = 0;
    hero.hasShield = false;
  }
}

export function canHealSquadInShop(state: RunState): boolean {
  if (state.healedThisShop || state.gold < state.healCost) return false;
  return state.squad.some((h) => !h.alive || h.hp < h.maxHp);
}

export function healSquadInShop(state: RunState): boolean {
  if (!canHealSquadInShop(state)) return false;
  state.gold -= state.healCost;
  state.healedThisShop = true;
  for (const hero of state.squad) {
    if (!hero.alive) {
      hero.alive = true;
      hero.hp = Math.max(1, Math.round(hero.maxHp * 0.35));
    } else {
      hero.hp = Math.min(hero.maxHp, hero.hp + Math.round(hero.maxHp * 0.35));
    }
  }
  return true;
}
