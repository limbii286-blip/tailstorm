import type { RelicDef, StarterSquadDef } from '../types';

export const RELICS: RelicDef[] = [
  {
    id: 'magnet_bell',
    name: 'Mıknatıs Çanı',
    icon: '🔔',
    cost: 4,
    color: '#F59E0B',
    description: 'Altın, kalp ve yıldız toplama menzilini +%90 artırır.',
  },
  {
    id: 'spiky_saddle',
    name: 'Dikenli Eyer',
    icon: '🦔',
    cost: 5,
    color: '#10B981',
    description: 'Arena duvarına çarptığında dışarıya 6 dikenli ok fırlatır.',
  },
  {
    id: 'tail_whip',
    name: 'Kuyruk Kamçısı',
    icon: '⚡',
    cost: 5,
    color: '#8B5CF6',
    description: 'Yılanının en sonundaki kahraman %45 daha hızlı saldırır.',
  },
  {
    id: 'headstrong_crown',
    name: 'Dikbaşlı Taç',
    icon: '👑',
    cost: 5,
    color: '#EAB308',
    description: 'Öncü kahramanın +%35 Maks Can kazanır & atılmada düşmanları ezer.',
  },
  {
    id: 'lucky_clover',
    name: 'Şanslı Yonca',
    icon: '🍀',
    cost: 4,
    color: '#22C55E',
    description: 'Her dalga sonrası +2 Altın & dükkanda +1 Ücretsiz Yenileme.',
  },
  {
    id: 'honey_pot',
    name: 'Bal Küpü',
    icon: '🍯',
    cost: 5,
    color: '#F97316',
    description: 'Dalgalar arası takımı %25 daha fazla iyileştirir & düşenleri canlandırır.',
  },
  {
    id: 'static_ribbon',
    name: 'Statik Şerit',
    icon: '🌩️',
    cost: 6,
    color: '#06B6D4',
    description: 'Takımını bağlayan şerit elektriklenir ve değen düşmanları çarpar.',
  },
  {
    id: 'prism_lens',
    name: 'Prizma Mercek',
    icon: '🔮',
    cost: 5,
    color: '#EC4899',
    description: 'Kahraman mermileri arena duvarlarından bir kez seker.',
  },
  {
    id: 'frostbite_core',
    name: 'Ayaz Çekirdeği',
    icon: '🧊',
    cost: 5,
    color: '#38BDF8',
    description: 'Üşüyen düşmanlar tüm kaynaklardan +%25 ekstra hasar alır.',
  },
  {
    id: 'wildfire_wick',
    name: 'Alev Fitili',
    icon: '🕯️',
    cost: 5,
    color: '#EF4444',
    description: 'Yanma hasarı %60 daha sert vurur ve daha uzun sürer.',
  },
  {
    id: 'turbo_boots',
    name: 'Turbo Çizme',
    icon: '🪽',
    cost: 4,
    color: '#3B82F6',
    description: '+%15 Yılan Hızı & -%25 Atılma Bekleme Süresi.',
  },
  {
    id: 'vampiric_fang',
    name: 'Vampir Dişi',
    icon: '🦇',
    cost: 6,
    color: '#BE123C',
    description: 'Düşman alt etmek yaralı bir kahramanı iyileştirme şansı verir.',
  },
  {
    id: 'echo_drum',
    name: 'Yankı Davulu',
    icon: '🥁',
    cost: 6,
    color: '#A855F7',
    description: 'Tüm takımdaki kahramanlara +%18 Saldırı Hızı sağlar.',
  },
  {
    id: 'twin_banner',
    name: 'İkiz Sancak',
    icon: '🚩',
    cost: 7,
    color: '#E11D48',
    description: 'Maksimum Takım Boyutunu hemen +1 artırır!',
  },
  {
    id: 'giants_biscuit',
    name: 'Dev Bisküvisi',
    icon: '🍪',
    cost: 5,
    color: '#D97706',
    description: 'Mevcut ve gelecek tüm kahramanlar için +%25 Maks Can.',
  },
  {
    id: 'golden_piggy',
    name: 'Altın Kumbara',
    icon: '🐷',
    cost: 5,
    color: '#FBBF24',
    description: 'Dalga sonrası biriken her 5 Altın için +1 faiz (en fazla +5).',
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
    name: 'Çayır İzci Takımı',
    tagline: 'Fırtına (2) • Çevik dönüş saldırısı & ikiz rüzgar oku',
    heroIds: ['bramble', 'pip'],
    accentColor: '#52B788',
  },
  {
    id: 'ember_sparks',
    name: 'Köz Kıvılcımları',
    tagline: 'Gizem (2) • Alev havuzları & şifalı spor atışları',
    heroIds: ['ember', 'clover'],
    accentColor: '#FF7B54',
  },
  {
    id: 'frost_guard',
    name: 'Buz Muhafızları',
    tagline: 'Kontrol • Dondurucu kaplumbağa & seri oklar',
    heroIds: ['pebble', 'pip'],
    accentColor: '#38BDF8',
  },
];
