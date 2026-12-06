import type { TraitId } from '../types';

export type IconName =
  | 'coin'
  | 'star'
  | 'trophy'
  | 'flame'
  | 'dice'
  | 'lock'
  | 'unlock'
  | 'crown'
  | 'play'
  | 'pause'
  | 'soundOn'
  | 'soundOff'
  | 'musicOn'
  | 'musicOff'
  | 'keyboard'
  | 'mouse'
  | 'bolt'
  | 'heart'
  | 'arrowLeft'
  | 'arrowRight'
  | 'levelUp'
  | 'skull'
  | 'treasure'
  | 'home'
  | 'refresh'
  | 'crossroads'
  | 'shield'
  | 'sword'
  | 'camp'
  | 'spark'
  | 'book'
  | 'medal';

const INK = '#2B2440';

function wrap(inner: string, size: number, extraClass = ''): string {
  return `<svg class="svg-ico ${extraClass}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
}

function wrapItem(inner: string, size: number, extraClass = ''): string {
  return `<svg class="svg-ico ${extraClass}" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
}

const ICONS: Record<IconName, string> = {
  coin: `<circle cx="12" cy="12" r="9" fill="#FFD60A" stroke="${INK}" stroke-width="2.2"/><circle cx="12" cy="12" r="5" fill="#FFF3B0" stroke="${INK}" stroke-width="1.6"/>`,
  star: `<polygon points="12,2 15,8.6 22,9.4 16.8,14.2 18.2,21 12,17.6 5.8,21 7.2,14.2 2,9.4 9,8.6" fill="#FFD60A" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
  trophy: `<path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" fill="#FFD60A" stroke="${INK}" stroke-width="2.2"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`,
  flame: `<path d="M12 2c2 4 6 6 6 11a6 6 0 1 1-12 0c0-3 1.5-5.5 3.5-7.5 0 2 1.2 3 2.5 3C11 6 11.5 4 12 2Z" fill="#FF3B6B" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M12 11c1 1.5 2.5 2.5 2.5 4.5a2.5 2.5 0 1 1-5 0c0-1.5 1-2.8 2.5-4.5Z" fill="#FFD60A"/>`,
  dice: `<rect x="3" y="3" width="18" height="18" rx="3" fill="#FFF8EC" stroke="${INK}" stroke-width="2.2"/><circle cx="8" cy="8" r="1.6" fill="${INK}"/><circle cx="16" cy="8" r="1.6" fill="${INK}"/><circle cx="12" cy="12" r="1.6" fill="#FF3B6B"/><circle cx="8" cy="16" r="1.6" fill="${INK}"/><circle cx="16" cy="16" r="1.6" fill="${INK}"/>`,
  lock: `<rect x="5" y="10" width="14" height="11" rx="2" fill="#FFD60A" stroke="${INK}" stroke-width="2.2"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`,
  unlock: `<rect x="5" y="10" width="14" height="11" rx="2" fill="#FFF8EC" stroke="${INK}" stroke-width="2.2"/><path d="M8 10V7a4 4 0 0 1 7.6-1.6" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`,
  crown: `<path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18Z" fill="#FFD60A" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`,
  play: `<polygon points="6,4 20,12 6,20" fill="${INK}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`,
  pause: `<rect x="6" y="4" width="4" height="16" fill="${INK}"/><rect x="14" y="4" width="4" height="16" fill="${INK}"/>`,
  soundOn: `<polygon points="4,9 9,9 14,4 14,20 9,15 4,15" fill="#00D4C8" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M17.5 8.5a5 5 0 0 1 0 7M20 6a8.5 8.5 0 0 1 0 12" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
  soundOff: `<polygon points="4,9 9,9 14,4 14,20 9,15 4,15" fill="#CBD5E1" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M17 9l5 6M22 9l-5 6" stroke="#FF3B6B" stroke-width="2.2" stroke-linecap="round"/>`,
  musicOn: `<path d="M9 18V6l10-2v12" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="18" r="2.5" fill="#FFD60A" stroke="${INK}" stroke-width="2"/><circle cx="17" cy="16" r="2.5" fill="#FFD60A" stroke="${INK}" stroke-width="2"/>`,
  musicOff: `<path d="M9 18V6l10-2v7M4 4l16 16" stroke="#FF3B6B" stroke-width="2.2" stroke-linecap="round"/><circle cx="7" cy="18" r="2.5" fill="#CBD5E1" stroke="${INK}" stroke-width="2"/>`,
  keyboard: `<rect x="2" y="6" width="20" height="12" rx="2" fill="#FFF8EC" stroke="${INK}" stroke-width="2.2"/><path d="M6 10h2M10 10h2M14 10h2M18 10h0M7 14h10" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
  mouse: `<rect x="6" y="3" width="12" height="18" rx="6" fill="#FFF8EC" stroke="${INK}" stroke-width="2.2"/><path d="M12 3v7M6 10h12" stroke="${INK}" stroke-width="2"/>`,
  bolt: `<polygon points="13,2 4,14 11,14 10,22 20,10 13,10" fill="#FFD60A" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
  heart: `<path d="M12 20.5s-7.5-4.8-9-9.2C1.7 7.6 4.5 4 8 4c2 0 3.4 1.1 4 2.4C12.6 5.1 14 4 16 4c3.5 0 6.3 3.6 5 7.3-1.5 4.4-9 9.2-9 9.2Z" fill="#FF3B6B" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
  arrowLeft: `<polygon points="16,4 6,12 16,20" fill="${INK}"/>`,
  arrowRight: `<polygon points="8,4 18,12 8,20" fill="${INK}"/>`,
  levelUp: `<polygon points="12,3 21,12 16,12 16,21 8,21 8,12 3,12" fill="#00D4C8" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`,
  skull: `<circle cx="12" cy="10" r="7" fill="#FFF8EC" stroke="${INK}" stroke-width="2.2"/><rect x="8" y="15" width="8" height="5" fill="#FFF8EC" stroke="${INK}" stroke-width="2"/><circle cx="9.5" cy="10" r="1.5" fill="${INK}"/><circle cx="14.5" cy="10" r="1.5" fill="${INK}"/>`,
  treasure: `<rect x="3" y="8" width="18" height="12" rx="2" fill="#FFD60A" stroke="${INK}" stroke-width="2.2"/><path d="M3 12h18M10 10h4v4h-4z" stroke="${INK}" stroke-width="2"/>`,
  home: `<polygon points="12,3 3,11 6,11 6,20 18,20 18,11 21,11" fill="#FFF8EC" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`,
  refresh: `<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  crossroads: `<path d="M12 21V9M12 9L5 4M12 9l7-5" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><polygon points="5,4 9,4 5,8" fill="#FF3B6B"/><polygon points="19,4 15,4 19,8" fill="#00D4C8"/>`,
  shield: `<path d="M12 3l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3Z" fill="#00D4C8" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`,
  sword: `<path d="M19 3l-8 8-3-3-2 2 3 3-4 4 2 2 4-4 3 3 2-2-3-3 8-8V3Z" fill="#FFF8EC" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
  camp: `<polygon points="12,3 3,20 21,20" fill="#FF3B6B" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><polygon points="12,11 8,20 16,20" fill="#141124"/>`,
  spark: `<polygon points="12,2 14.5,9.5 22,12 14.5,14.5 12,22 9.5,14.5 2,12 9.5,9.5" fill="#FFD60A" stroke="${INK}" stroke-width="1.8"/>`,
  book: `<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z" fill="#FFF8EC" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" stroke="${INK}" stroke-width="2"/><path d="M9 7h7M9 11h5" stroke="#FF3B6B" stroke-width="2" stroke-linecap="round"/>`,
  medal: `<circle cx="12" cy="14" r="6.5" fill="#FFD60A" stroke="${INK}" stroke-width="2.2"/><path d="M8.5 3h7l-1.5 5h-4L8.5 3Z" fill="#00D4C8" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="14" r="2.2" fill="#FF3B6B"/>`,
};

export function svgIcon(name: IconName, size = 16): string {
  return wrap(ICONS[name] ?? ICONS.star, size);
}

const TRAIT_SVGS: Record<TraitId, string> = {
  vanguard: ICONS.shield,
  ranger: `<path d="M5 19L19 5M19 5h-6M19 5v6" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 8a8 8 0 0 1 10 10" stroke="#00D4C8" stroke-width="2.4" stroke-linecap="round"/>`,
  arcane: ICONS.spark,
  blaze: ICONS.flame,
  frost: `<path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19" stroke="#00D4C8" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="12" r="3" fill="#FFF8EC" stroke="${INK}" stroke-width="1.8"/>`,
  gale: `<path d="M3 8h12a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 18h9" stroke="#00A89E" stroke-width="2.4" stroke-linecap="round"/>`,
  shadow: `<path d="M15.5 3.5A8.5 8.5 0 1 0 20.5 16 7 7 0 1 1 15.5 3.5Z" fill="#7C3AED" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><polygon points="17,6 19,9 16,10" fill="#FF3B6B"/>`,
  summoner: `<circle cx="12" cy="12" r="7.5" fill="#00D4C8" stroke="${INK}" stroke-width="2.2"/><circle cx="12" cy="12" r="3" fill="#FFD60A" stroke="${INK}" stroke-width="1.8"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`,
};

export function traitIcon(id: TraitId, size = 14): string {
  return wrap(TRAIT_SVGS[id], size);
}

const RELIC_SVGS: Record<string, string> = {
  magnet_bell: `
    <circle cx="16" cy="16" r="14" fill="#FFE4E6" stroke="${INK}" stroke-width="1.6"/>
    <path d="M9 9v9a7 7 0 0 0 14 0V9h-4v9a3 3 0 0 1-6 0V9H9Z" fill="#FF4D6D" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <rect x="8.5" y="7" width="5" height="4" rx="1" fill="#FFD166" stroke="${INK}" stroke-width="1.8"/>
    <rect x="18.5" y="7" width="5" height="4" rx="1" fill="#FFD166" stroke="${INK}" stroke-width="1.8"/>
    <path d="M14 5l2-2M18 5l-1-2.5" stroke="#0284C7" stroke-width="2" stroke-linecap="round"/>`,
  spiky_saddle: `
    <circle cx="16" cy="16" r="14" fill="#D1FAE5" stroke="${INK}" stroke-width="1.6"/>
    <path d="M6 19c2-7 6-10 10-10s8 3 10 10l-4 3H10l-4-3Z" fill="#10B981" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="10,10 12,5 14,10" fill="#FFD166" stroke="${INK}" stroke-width="1.5"/>
    <polygon points="15,9 17,4 19,9" fill="#FFD166" stroke="${INK}" stroke-width="1.5"/>
    <polygon points="20,11 23,7 23,13" fill="#FFD166" stroke="${INK}" stroke-width="1.5"/>
    <rect x="12" y="15" width="8" height="4" rx="1.5" fill="#FDE68A" stroke="${INK}" stroke-width="1.6"/>`,
  tail_whip: `
    <circle cx="16" cy="16" r="14" fill="#EDE9FE" stroke="${INK}" stroke-width="1.6"/>
    <path d="M8 23c0-5 6-5 6-10s-5-5-5-2c0 2 3 2 6 0 4-3 9-1 9 4 0 4-4 7-8 7" stroke="#7C3AED" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M21 5l-3 5h3l-2 5" stroke="#FFD166" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  headstrong_crown: `
    <circle cx="16" cy="16" r="14" fill="#FEF3C7" stroke="${INK}" stroke-width="1.6"/>
    <path d="M6 22h20l-2-11-4.5 4.5L16 8l-3.5 7.5L8 11 6 22Z" fill="#FFD166" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="16" cy="17" r="2.2" fill="#FF4D6D" stroke="${INK}" stroke-width="1.4"/>
    <circle cx="10.5" cy="18.5" r="1.6" fill="#38BDF8" stroke="${INK}" stroke-width="1.2"/>
    <circle cx="21.5" cy="18.5" r="1.6" fill="#34D399" stroke="${INK}" stroke-width="1.2"/>`,
  lucky_clover: `
    <circle cx="16" cy="16" r="14" fill="#DCFCE7" stroke="${INK}" stroke-width="1.6"/>
    <circle cx="12" cy="11.5" r="4.3" fill="#22C55E" stroke="${INK}" stroke-width="1.8"/>
    <circle cx="20" cy="11.5" r="4.3" fill="#22C55E" stroke="${INK}" stroke-width="1.8"/>
    <circle cx="12" cy="18.5" r="4.3" fill="#16A34A" stroke="${INK}" stroke-width="1.8"/>
    <circle cx="20" cy="18.5" r="4.3" fill="#16A34A" stroke="${INK}" stroke-width="1.8"/>
    <path d="M16 19v8" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="11" cy="10.5" r="1.3" fill="#BBF7D0"/>`,
  honey_pot: `
    <circle cx="16" cy="16" r="14" fill="#FEF9C3" stroke="${INK}" stroke-width="1.6"/>
    <rect x="8" y="10" width="16" height="15" rx="6" fill="#F59E0B" stroke="${INK}" stroke-width="2"/>
    <path d="M9 12c3 3 5 1 7 3s4-2 7-1v-3H9v1Z" fill="#FDE047"/>
    <rect x="10" y="7" width="12" height="3.5" rx="1.5" fill="#B45309" stroke="${INK}" stroke-width="1.8"/>
    <ellipse cx="13" cy="18" rx="1.6" ry="2.6" fill="#FEF08A"/>`,
  static_ribbon: `
    <circle cx="16" cy="16" r="14" fill="#CFFAFE" stroke="${INK}" stroke-width="1.6"/>
    <path d="M5 19c4-9 7 7 11-2s6 7 11-2" stroke="#0284C7" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M5 19c4-9 7 7 11-2s6 7 11-2" stroke="#7DD3FC" stroke-width="2" stroke-linecap="round"/>
    <polygon points="16,5 17.5,8.5 21,9 18,11.5 19,15 16,13 13,15 14,11.5 11,9 14.5,8.5" fill="#FFD166" stroke="${INK}" stroke-width="1.4"/>`,
  prism_lens: `
    <circle cx="16" cy="16" r="14" fill="#FCE7F3" stroke="${INK}" stroke-width="1.6"/>
    <path d="M4 17l7-2M21 13l7-3M21 16l7 1M21 19l6 4" stroke="#38BDF8" stroke-width="2" stroke-linecap="round"/>
    <polygon points="16,6 24,23 8,23" fill="#F472B6" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="16,11 20,21 12,21" fill="#BAE6FD" stroke="${INK}" stroke-width="1.4"/>`,
  frostbite_core: `
    <circle cx="16" cy="16" r="14" fill="#E0F2FE" stroke="${INK}" stroke-width="1.6"/>
    <polygon points="16,5 23,12 20,24 12,24 9,12" fill="#38BDF8" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="16,8 20,13 18,21 14,21 12,13" fill="#BAE6FD"/>
    <circle cx="14.5" cy="12" r="1.6" fill="#FFFFFF"/>`,
  wildfire_wick: `
    <circle cx="16" cy="16" r="14" fill="#FEE2E2" stroke="${INK}" stroke-width="1.6"/>
    <rect x="11" y="15" width="10" height="11" rx="2" fill="#FB7185" stroke="${INK}" stroke-width="2"/>
    <path d="M16 5c2.5 3.5 5 5.5 5 8.5a5 5 0 1 1-10 0c0-2.5 1.8-4.5 5-8.5Z" fill="#FF6B35" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M16 10c1.2 1.5 2.2 2.5 2.2 4a2.2 2.2 0 1 1-4.4 0c0-1.4 1-2.5 2.2-4Z" fill="#FDE047"/>`,
  turbo_boots: `
    <circle cx="16" cy="16" r="14" fill="#DBEAFE" stroke="${INK}" stroke-width="1.6"/>
    <path d="M9 22h14l2-4-6-1.5L17 9H10v9l-1 4Z" fill="#38BDF8" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M7 13l5-2-3 4 4 1-6 1" fill="#FFD166" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`,
  vampiric_fang: `
    <circle cx="16" cy="16" r="14" fill="#FFE4E6" stroke="${INK}" stroke-width="1.6"/>
    <path d="M8 9h16l-2 4-3 10-3-8-3 8-3-10-2-4Z" fill="#FFFDF7" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <rect x="8" y="7" width="16" height="4" rx="1.5" fill="#BE123C" stroke="${INK}" stroke-width="1.8"/>
    <circle cx="19" cy="23" r="1.8" fill="#FF4D6D"/>`,
  echo_drum: `
    <circle cx="16" cy="16" r="14" fill="#F3E8FF" stroke="${INK}" stroke-width="1.6"/>
    <path d="M7 12v9c0 2.5 4 4 9 4s9-1.5 9-4v-9" fill="#A855F7" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="16" cy="12" rx="9" ry="4" fill="#FFD166" stroke="${INK}" stroke-width="2"/>
    <path d="M9 17l7 3 7-3" stroke="#FEF08A" stroke-width="1.8" stroke-linecap="round"/>`,
  twin_banner: `
    <circle cx="16" cy="16" r="14" fill="#FCE7F3" stroke="${INK}" stroke-width="1.6"/>
    <path d="M9 7v19M9 8h12l-2.5 4 2.5 4H9" fill="#FF4D6D" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M14 11v15M14 12h11l-2 3.5 2 3.5H14" fill="#FFD166" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`,
  giants_biscuit: `
    <circle cx="16" cy="16" r="14" fill="#FFEDD5" stroke="${INK}" stroke-width="1.6"/>
    <circle cx="16" cy="16" r="10" fill="#F59E0B" stroke="${INK}" stroke-width="2"/>
    <circle cx="13" cy="13" r="1.8" fill="#78350F"/>
    <circle cx="19.5" cy="12.5" r="1.5" fill="#78350F"/>
    <circle cx="14.5" cy="19.5" r="1.9" fill="#78350F"/>
    <circle cx="19.5" cy="18.5" r="1.4" fill="#78350F"/>`,
  golden_piggy: `
    <circle cx="16" cy="16" r="14" fill="#FEF3C7" stroke="${INK}" stroke-width="1.6"/>
    <ellipse cx="16" cy="17.5" rx="9.5" ry="7.5" fill="#FFD166" stroke="${INK}" stroke-width="2"/>
    <circle cx="24" cy="17.5" r="2.6" fill="#FBBF24" stroke="${INK}" stroke-width="1.8"/>
    <rect x="13" y="9" width="6" height="2.4" rx="1" fill="${INK}"/>
    <circle cx="20" cy="15.5" r="1.4" fill="${INK}"/>
    <ellipse cx="18.5" cy="18.5" rx="1.8" ry="1.1" fill="#FF8FAB"/>`,
};

export function relicIcon(id: string, size = 28): string {
  return wrapItem(RELIC_SVGS[id] ?? RELIC_SVGS.golden_piggy, size);
}
