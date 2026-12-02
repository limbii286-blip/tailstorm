import type { ActiveSynergy, HeroInstance, SynergyDef, TraitId } from '../types';
import { getHeroDef } from './heroes';

export const SYNERGIES: Record<TraitId, SynergyDef> = {
  vanguard: {
    id: 'vanguard',
    name: 'Vanguard',
    color: '#2D9CDB',
    bgColor: '#E0F2FE',
    icon: '🛡️',
    bonus2: '+20% Squad Max HP & stronger knockback',
    bonus4: '+45% Squad Max HP & regenerating Golden Shield every 8s',
  },
  ranger: {
    id: 'ranger',
    name: 'Ranger',
    color: '#27AE60',
    bgColor: '#DCFCE7',
    icon: '🏹',
    bonus2: '+20% Attack Speed & +15% Attack Range',
    bonus4: '+45% Attack Speed & +1 Projectile Pierce',
  },
  arcane: {
    id: 'arcane',
    name: 'Arcane',
    color: '#9B51E0',
    bgColor: '#F3E8FF',
    icon: '✨',
    bonus2: '+25% AoE Radius & Ability Damage',
    bonus4: '+55% Ability Damage & every 3rd attack echoes',
  },
  blaze: {
    id: 'blaze',
    name: 'Blaze',
    color: '#F26419',
    bgColor: '#FFEDD5',
    icon: '🔥',
    bonus2: 'All hero attacks ignite enemies (burning DoT)',
    bonus4: 'Burning enemies explode in fiery blasts on death',
  },
  frost: {
    id: 'frost',
    name: 'Frost',
    color: '#00B4D8',
    bgColor: '#CFFAFE',
    icon: '❄️',
    bonus2: 'All hero attacks chill enemies (-25% speed)',
    bonus4: 'Chilled foes take +30% damage & shatter on death',
  },
  gale: {
    id: 'gale',
    name: 'Gale',
    color: '#10B981',
    bgColor: '#D1FAE5',
    icon: '🌪️',
    bonus2: '+15% Move Speed & -20% Dash Cooldown',
    bonus4: '+30% Move Speed & Dashing fires wind blades from all heroes',
  },
};

export const TRAIT_ORDER: TraitId[] = [
  'vanguard',
  'ranger',
  'arcane',
  'blaze',
  'frost',
  'gale',
];

/**
 * Counts unique hero definitions in the squad to determine active synergies.
 */
export function computeSynergies(squad: readonly HeroInstance[]): ActiveSynergy[] {
  const uniqueIds = new Set<string>();
  for (const h of squad) {
    uniqueIds.add(h.defId);
  }
  const counts: Record<TraitId, number> = {
    vanguard: 0,
    ranger: 0,
    arcane: 0,
    blaze: 0,
    frost: 0,
    gale: 0,
  };
  for (const id of uniqueIds) {
    const def = getHeroDef(id);
    for (const trait of def.traits) {
      counts[trait] += 1;
    }
  }
  return TRAIT_ORDER.map((id) => {
    const count = counts[id];
    const tier: 0 | 2 | 4 = count >= 4 ? 4 : count >= 2 ? 2 : 0;
    return { id, count, tier };
  });
}

export function getSynergyTier(synergies: readonly ActiveSynergy[], id: TraitId): 0 | 2 | 4 {
  return synergies.find((s) => s.id === id)?.tier ?? 0;
}
