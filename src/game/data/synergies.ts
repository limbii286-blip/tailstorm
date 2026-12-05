import type { ActiveSynergy, HeroInstance, SynergyDef, TraitId } from '../types';
import { getHeroDef } from './heroes';

export const SYNERGIES: Record<TraitId, SynergyDef> = {
  vanguard: {
    id: 'vanguard',
    name: 'Öncü',
    color: '#2D9CDB',
    bgColor: '#E0F2FE',
    icon: '🛡️',
    bonus2: '+%20 Takım Maks Can & daha güçlü geri itme',
    bonus4: '+%45 Takım Maks Can & her 8 sn Altın Kalkan',
  },
  ranger: {
    id: 'ranger',
    name: 'Nişancı',
    color: '#27AE60',
    bgColor: '#DCFCE7',
    icon: '🏹',
    bonus2: '+%20 Saldırı Hızı & +%15 Menzil',
    bonus4: '+%45 Saldırı Hızı & +1 Mermi Delme',
  },
  arcane: {
    id: 'arcane',
    name: 'Gizem',
    color: '#9B51E0',
    bgColor: '#F3E8FF',
    icon: '✨',
    bonus2: '+%25 Alan Çapı & Yetenek Hasarı',
    bonus4: '+%55 Yetenek Hasarı & her 3. saldırı yankılanır',
  },
  blaze: {
    id: 'blaze',
    name: 'Alev',
    color: '#F26419',
    bgColor: '#FFEDD5',
    icon: '🔥',
    bonus2: 'Tüm saldırılar düşmanları yakar (sürekli hasar)',
    bonus4: 'Yanan düşmanlar ölünce alev patlaması yaratır',
  },
  frost: {
    id: 'frost',
    name: 'Buz',
    color: '#00B4D8',
    bgColor: '#CFFAFE',
    icon: '❄️',
    bonus2: 'Tüm saldırılar düşmanları üşütür (-%25 hız)',
    bonus4: 'Üşüyenler +%30 hasar alır & ölünce buz saçar',
  },
  gale: {
    id: 'gale',
    name: 'Fırtına',
    color: '#10B981',
    bgColor: '#D1FAE5',
    icon: '🌪️',
    bonus2: '+%15 Hareket Hızı & -%20 Atılma Bekleme',
    bonus4: '+%30 Hareket Hızı & Atılma tüm kahramanlardan rüzgar bıçağı atar',
  },
  shadow: {
    id: 'shadow',
    name: 'Gölge',
    color: '#7C3AED',
    bgColor: '#EDE9FE',
    icon: '🌑',
    bonus2: '+%20 Kritik Şansı (1.75× hasar)',
    bonus4: '+%40 Kritik Şansı (2.2× hasar) & kritik vuruş zırh kırar',
  },
  summoner: {
    id: 'summoner',
    name: 'Çağırıcı',
    color: '#0D9488',
    bgColor: '#CCFBF1',
    icon: '⚙️',
    bonus2: 'Minyon & taretler +%35 daha uzun yaşar ve +%30 hasar verir',
    bonus4: 'Her çağrıda +1 ekstra minyon/taret & ölünce patlar',
  },
};

export const TRAIT_ORDER: TraitId[] = [
  'vanguard',
  'ranger',
  'arcane',
  'blaze',
  'frost',
  'gale',
  'shadow',
  'summoner',
];

let cachedSynergyKey = '';
let cachedSynergyResult: ActiveSynergy[] = [];

/**
 * Counts unique hero definitions in the squad to determine active synergies.
 * Memoized by squad hero IDs so repeated per-frame calls are O(1).
 */
export function computeSynergies(squad: readonly HeroInstance[]): ActiveSynergy[] {
  let key = '';
  for (let i = 0; i < squad.length; i++) {
    key += squad[i].defId + ',';
  }
  if (key === cachedSynergyKey && cachedSynergyResult.length > 0) {
    return cachedSynergyResult;
  }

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
    shadow: 0,
    summoner: 0,
  };
  for (const id of uniqueIds) {
    const def = getHeroDef(id);
    for (const trait of def.traits) {
      counts[trait] += 1;
    }
  }
  cachedSynergyKey = key;
  cachedSynergyResult = TRAIT_ORDER.map((id) => {
    const count = counts[id];
    const tier: 0 | 2 | 4 = count >= 4 ? 4 : count >= 2 ? 2 : 0;
    return { id, count, tier };
  });
  return cachedSynergyResult;
}

export function getSynergyTier(synergies: readonly ActiveSynergy[], id: TraitId): 0 | 2 | 4 {
  return synergies.find((s) => s.id === id)?.tier ?? 0;
}

export function getDominantSynergy(synergies: readonly ActiveSynergy[]): TraitId {
  let best: ActiveSynergy | null = null;
  for (const s of synergies) {
    if (!best || s.tier > best.tier || (s.tier === best.tier && s.count > best.count)) {
      best = s;
    }
  }
  return best && best.count > 0 ? best.id : 'gale';
}
