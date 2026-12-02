import type { RelicDef, StarterSquadDef } from '../types';

export const RELICS: RelicDef[] = [
  {
    id: 'magnet_bell',
    name: 'Magnet Bell',
    icon: '🔔',
    cost: 4,
    color: '#F59E0B',
    description: '+90% pickup attraction range for gold, hearts & stars.',
  },
  {
    id: 'spiky_saddle',
    name: 'Spiky Saddle',
    icon: '🦔',
    cost: 5,
    color: '#10B981',
    description: 'Bouncing off an arena wall blasts 6 thorny spikes outward.',
  },
  {
    id: 'tail_whip',
    name: 'Tail Whip',
    icon: '⚡',
    cost: 5,
    color: '#8B5CF6',
    description: 'The last hero in your snake attacks 45% faster.',
  },
  {
    id: 'headstrong_crown',
    name: 'Headstrong Crown',
    icon: '👑',
    cost: 5,
    color: '#EAB308',
    description: 'Your Head hero gains +35% Max HP & slams foes on dash.',
  },
  {
    id: 'lucky_clover',
    name: 'Lucky Clover',
    icon: '🍀',
    cost: 4,
    color: '#22C55E',
    description: '+2 bonus Gold after every wave & +1 Free Reroll per shop.',
  },
  {
    id: 'honey_pot',
    name: 'Honey Pot',
    icon: '🍯',
    cost: 5,
    color: '#F97316',
    description: 'Heals your squad 25% HP & revives fallen heroes between waves.',
  },
  {
    id: 'static_ribbon',
    name: 'Static Ribbon',
    icon: '🌩️',
    cost: 6,
    color: '#06B6D4',
    description: 'The tether linking your squad crackles and zaps enemies touching it.',
  },
  {
    id: 'prism_lens',
    name: 'Prism Lens',
    icon: '🔮',
    cost: 5,
    color: '#EC4899',
    description: 'Player projectiles bounce once off arena walls.',
  },
  {
    id: 'frostbite_core',
    name: 'Frostbite Core',
    icon: '🧊',
    cost: 5,
    color: '#38BDF8',
    description: 'Chilled enemies take +25% extra damage from all sources.',
  },
  {
    id: 'wildfire_wick',
    name: 'Wildfire Wick',
    icon: '🕯️',
    cost: 5,
    color: '#EF4444',
    description: 'Burning damage ticks 60% harder and lasts longer.',
  },
  {
    id: 'turbo_boots',
    name: 'Turbo Boots',
    icon: '🪽',
    cost: 4,
    color: '#3B82F6',
    description: '+15% Snake Speed & -25% Dash Cooldown.',
  },
  {
    id: 'vampiric_fang',
    name: 'Vampiric Fang',
    icon: '🦇',
    cost: 6,
    color: '#BE123C',
    description: 'Defeating enemies has a chance to heal a wounded hero.',
  },
  {
    id: 'echo_drum',
    name: 'Echo Drum',
    icon: '🥁',
    cost: 6,
    color: '#A855F7',
    description: '+18% Squad Attack Speed across every hero.',
  },
  {
    id: 'twin_banner',
    name: 'Twin Banner',
    icon: '🚩',
    cost: 7,
    color: '#E11D48',
    description: '+1 Maximum Squad Size immediately!',
  },
  {
    id: 'giants_biscuit',
    name: "Giant's Biscuit",
    icon: '🍪',
    cost: 5,
    color: '#D97706',
    description: '+25% Max HP for all current and future heroes.',
  },
  {
    id: 'golden_piggy',
    name: 'Golden Piggy',
    icon: '🐷',
    cost: 5,
    color: '#FBBF24',
    description: 'Earn +1 interest Gold per 5g saved after waves (up to +5g).',
  },
];

export const RELIC_MAP: Record<string, RelicDef> = Object.fromEntries(
  RELICS.map((r) => [r.id, r]),
);

export function getRelicDef(id: string): RelicDef {
  return RELIC_MAP[id] ?? RELICS[0];
}

export const STARTER_SQUADS: StarterSquadDef[] = [
  {
    id: 'meadow_scouts',
    name: 'Meadow Scouts',
    tagline: 'Gale (2) • Agile spin-slash & twin wind-arrows',
    heroIds: ['bramble', 'pip'],
    accentColor: '#52B788',
  },
  {
    id: 'ember_sparks',
    name: 'Ember Sparks',
    tagline: 'Arcane (2) • Fiery pools & healing spore bolts',
    heroIds: ['ember', 'clover'],
    accentColor: '#FF7B54',
  },
  {
    id: 'frost_guard',
    name: 'Frost Guard',
    tagline: 'Control • Chilling turtle shell & rapid arrows',
    heroIds: ['pebble', 'pip'],
    accentColor: '#38BDF8',
  },
];
