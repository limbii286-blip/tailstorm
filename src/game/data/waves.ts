import type { BiomeId, EnemyKind, WaveDef } from '../types';

export function getBiomeForWave(wave: number): BiomeId {
  const cycle = ((wave - 1) % 20) + 1;
  if (cycle <= 5) return 'meadow';
  if (cycle <= 10) return 'cove';
  if (cycle <= 15) return 'canyon';
  return 'citadel';
}

const HANDCRAFTED_WAVES: WaveDef[] = [
  {
    wave: 1,
    biome: 'meadow',
    isBossWave: false,
    previewTitle: 'Gölet Isınması',
    previewHint: 'Sinsi Kurbağalar zıplayarak yaklaşır — çember içine alıp Girdap patlat!',
    hpScale: 0.95,
    speedScale: 1.04,
    eliteChance: 0,
    groups: [
      { delay: 0.3, kind: 'slime_hopper', count: 7, formation: 'ring' },
      { delay: 2.8, kind: 'slime_hopper', count: 7, formation: 'edges' },
    ],
  },
  {
    wave: 2,
    biome: 'meadow',
    isBossWave: false,
    previewTitle: 'Yusufçuk Vızıltısı',
    previewHint: 'Kızgın Yusufçuklar döner mermi saçar, sinsi kurbağalar sıçrar!',
    hpScale: 1.08,
    speedScale: 1.08,
    eliteChance: 0.08,
    groups: [
      { delay: 0.3, kind: 'slime_hopper', count: 8, formation: 'ring' },
      { delay: 2.3, kind: 'spore_puffer', count: 5, formation: 'edges' },
      { delay: 4.8, kind: 'slime_hopper', count: 7, formation: 'cluster' },
    ],
  },
  {
    wave: 3,
    biome: 'meadow',
    isBossWave: false,
    previewTitle: 'Taçlı Elitler & Sürü',
    previewHint: 'Taçlı Elit düşmanlar geliyor — kuşatmaya dikkat!',
    hpScale: 1.18,
    speedScale: 1.12,
    eliteChance: 0.18,
    groups: [
      { delay: 0.3, kind: 'slime_hopper', count: 9, formation: 'edges' },
      { delay: 1.9, kind: 'spore_puffer', count: 6, formation: 'ring' },
      { delay: 4.4, kind: 'slime_hopper', count: 8, formation: 'cluster' },
    ],
  },
  {
    wave: 4,
    biome: 'meadow',
    isBossWave: false,
    previewTitle: 'Kaplumbağa Hücumu',
    previewHint: 'Hırçın Kaplumbağalar önünü kesmeye nişan alır — atılarak sıyrıl!',
    hpScale: 1.28,
    speedScale: 1.14,
    eliteChance: 0.18,
    groups: [
      { delay: 0.3, kind: 'slime_hopper', count: 8, formation: 'ring' },
      { delay: 1.8, kind: 'bramble_charger', count: 5, formation: 'edges' },
      { delay: 4.2, kind: 'spore_puffer', count: 6, formation: 'edges' },
      { delay: 6.4, kind: 'bramble_charger', count: 4, formation: 'edges' },
    ],
  },
  {
    wave: 5,
    biome: 'meadow',
    isBossWave: true,
    bossKind: 'boss_slimeshroom',
    previewTitle: 'BOSS: Kral Boğa Kurbağa',
    previewHint: 'Dev sıçrama darbelerinden ve spor halkalarından kaç!',
    hpScale: 1.0,
    speedScale: 1.0,
    eliteChance: 0.14,
    groups: [
      { delay: 0.4, kind: 'boss_slimeshroom', count: 1, formation: 'ring' },
      { delay: 2.0, kind: 'slime_hopper', count: 4, formation: 'edges' },
      { delay: 9.0, kind: 'spore_puffer', count: 3, formation: 'edges' },
    ],
  },
  {
    wave: 6,
    biome: 'cove',
    isBossWave: false,
    previewTitle: 'Nilüfer Bahçesine Varış',
    previewHint: 'Köpük Jöleler yenilince küçük balçıklara bölünür!',
    hpScale: 1.25,
    speedScale: 1.05,
    groups: [
      { delay: 0.3, kind: 'splitter_slime', count: 4, formation: 'ring' },
      { delay: 3.0, kind: 'slime_hopper', count: 7, formation: 'edges' },
      { delay: 6.5, kind: 'splitter_slime', count: 3, formation: 'cluster' },
    ],
  },
  {
    wave: 7,
    biome: 'cove',
    isBossWave: false,
    previewTitle: 'Gelgit Çapraz Ateşi',
    previewHint: 'Hücumcular ve Spor Balonları koyda güç birliği yapıyor.',
    hpScale: 1.38,
    speedScale: 1.06,
    groups: [
      { delay: 0.3, kind: 'splitter_slime', count: 4, formation: 'edges' },
      { delay: 2.5, kind: 'bramble_charger', count: 4, formation: 'ring' },
      { delay: 6.0, kind: 'spore_puffer', count: 5, formation: 'edges' },
    ],
  },
  {
    wave: 8,
    biome: 'cove',
    isBossWave: false,
    previewTitle: 'Sazlık Salyangozları',
    previewHint: 'Sabit Tılsım Totemleri yelpaze şeklinde mermiler atar.',
    hpScale: 1.5,
    speedScale: 1.08,
    groups: [
      { delay: 0.3, kind: 'hex_turret', count: 4, formation: 'ring' },
      { delay: 2.0, kind: 'slime_hopper', count: 8, formation: 'edges' },
      { delay: 6.0, kind: 'splitter_slime', count: 4, formation: 'cluster' },
      { delay: 8.5, kind: 'hex_turret', count: 2, formation: 'edges' },
    ],
  },
  {
    wave: 9,
    biome: 'cove',
    isBossWave: false,
    previewTitle: 'Akıntı Baskını',
    previewHint: 'Koy Bossundan önceki hızlı dalga — hareket halinde kal!',
    hpScale: 1.62,
    speedScale: 1.1,
    groups: [
      { delay: 0.3, kind: 'bramble_charger', count: 5, formation: 'ring' },
      { delay: 2.5, kind: 'hex_turret', count: 4, formation: 'edges' },
      { delay: 5.5, kind: 'splitter_slime', count: 5, formation: 'cluster' },
      { delay: 8.5, kind: 'spore_puffer', count: 4, formation: 'edges' },
    ],
  },
  {
    wave: 10,
    biome: 'cove',
    isBossWave: true,
    bossKind: 'boss_snapclaw',
    previewTitle: 'BOSS: Dev Kerevit Paşa',
    previewHint: 'Kıskaç atılmalarına ve dönen baloncuk girdabına dikkat!',
    hpScale: 1.0,
    speedScale: 1.0,
    groups: [
      { delay: 0.4, kind: 'boss_snapclaw', count: 1, formation: 'ring' },
      { delay: 3.0, kind: 'splitter_slime', count: 3, formation: 'edges' },
      { delay: 10.0, kind: 'hex_turret', count: 2, formation: 'edges' },
    ],
  },
  {
    wave: 11,
    biome: 'canyon',
    isBossWave: false,
    previewTitle: 'Piknik Parkı',
    previewHint: 'Dayanıklı Mercan Yengeçleri ağır zırhlarıyla ilerliyor.',
    hpScale: 1.78,
    speedScale: 1.1,
    groups: [
      { delay: 0.3, kind: 'shield_crab', count: 4, formation: 'ring' },
      { delay: 2.5, kind: 'hex_turret', count: 4, formation: 'edges' },
      { delay: 6.0, kind: 'bramble_charger', count: 4, formation: 'edges' },
    ],
  },
  {
    wave: 12,
    biome: 'canyon',
    isBossWave: false,
    previewTitle: 'Kızgın Su Böcekleri!',
    previewHint: 'Hızlı Kıvılcım Cinleri patlamadan önce kırmızı halka çizer.',
    hpScale: 1.9,
    speedScale: 1.12,
    groups: [
      { delay: 0.3, kind: 'boomling', count: 6, formation: 'ring' },
      { delay: 2.8, kind: 'shield_crab', count: 4, formation: 'edges' },
      { delay: 6.0, kind: 'boomling', count: 6, formation: 'cluster' },
      { delay: 8.5, kind: 'spore_puffer', count: 4, formation: 'edges' },
    ],
  },
  {
    wave: 13,
    biome: 'canyon',
    isBossWave: false,
    previewTitle: 'Piknik Sınavı',
    previewHint: 'Sıkı dalgalar halinde yengeçler, totemler ve böcekler.',
    hpScale: 2.05,
    speedScale: 1.14,
    groups: [
      { delay: 0.3, kind: 'shield_crab', count: 5, formation: 'edges' },
      { delay: 2.5, kind: 'bramble_charger', count: 5, formation: 'ring' },
      { delay: 5.5, kind: 'hex_turret', count: 5, formation: 'edges' },
      { delay: 8.5, kind: 'boomling', count: 5, formation: 'cluster' },
    ],
  },
  {
    wave: 14,
    biome: 'canyon',
    isBossWave: false,
    previewTitle: 'Magma Dalgası',
    previewHint: 'Lav Solucanı ile yüzleşmek için kanyon sürüsünü atlat!',
    hpScale: 2.2,
    speedScale: 1.15,
    groups: [
      { delay: 0.3, kind: 'boomling', count: 7, formation: 'ring' },
      { delay: 2.5, kind: 'splitter_slime', count: 5, formation: 'edges' },
      { delay: 5.5, kind: 'shield_crab', count: 5, formation: 'cluster' },
      { delay: 8.5, kind: 'bramble_charger', count: 5, formation: 'edges' },
    ],
  },
  {
    wave: 15,
    biome: 'canyon',
    isBossWave: true,
    bossKind: 'boss_pyroclast',
    previewTitle: 'BOSS: Dev Yılanbalığı',
    previewHint: 'Rakip ateş yılanı! Lav izinden ve ateş yelpazelerinden kaç.',
    hpScale: 1.0,
    speedScale: 1.0,
    groups: [
      { delay: 0.4, kind: 'boss_pyroclast', count: 1, formation: 'ring' },
      { delay: 4.0, kind: 'boomling', count: 4, formation: 'edges' },
      { delay: 11.0, kind: 'shield_crab', count: 2, formation: 'edges' },
    ],
  },
  {
    wave: 16,
    biome: 'citadel',
    isBossWave: false,
    previewTitle: 'Kraliyet Mutfağı',
    previewHint: 'Yıldız Dokuyucular süzülerek yıldız ışığı salvosu atar.',
    hpScale: 2.4,
    speedScale: 1.16,
    groups: [
      { delay: 0.3, kind: 'void_weaver', count: 4, formation: 'ring' },
      { delay: 2.5, kind: 'shield_crab', count: 5, formation: 'edges' },
      { delay: 6.0, kind: 'hex_turret', count: 5, formation: 'edges' },
    ],
  },
  {
    wave: 17,
    biome: 'citadel',
    isBossWave: false,
    previewTitle: 'Yıldız Baskını',
    previewHint: 'Kıvılcım Cinleri ve Yıldız Dokuyucular çevikliğini sınar.',
    hpScale: 2.6,
    speedScale: 1.18,
    groups: [
      { delay: 0.3, kind: 'boomling', count: 7, formation: 'edges' },
      { delay: 2.5, kind: 'void_weaver', count: 5, formation: 'ring' },
      { delay: 6.0, kind: 'bramble_charger', count: 6, formation: 'edges' },
      { delay: 9.0, kind: 'splitter_slime', count: 5, formation: 'cluster' },
    ],
  },
  {
    wave: 18,
    biome: 'citadel',
    isBossWave: false,
    previewTitle: 'Kozmik Kuşatma',
    previewHint: 'Yoğun hisar dizilimleri — Buz ve Alev sinerjilerini kullan!',
    hpScale: 2.85,
    speedScale: 1.2,
    groups: [
      { delay: 0.3, kind: 'shield_crab', count: 6, formation: 'ring' },
      { delay: 2.5, kind: 'void_weaver', count: 5, formation: 'edges' },
      { delay: 5.5, kind: 'hex_turret', count: 6, formation: 'ring' },
      { delay: 8.5, kind: 'boomling', count: 7, formation: 'cluster' },
    ],
  },
  {
    wave: 19,
    biome: 'citadel',
    isBossWave: false,
    previewTitle: 'Kraliyet Muhafızları',
    previewHint: 'İmparatoriçe Nyxara öncesi son büyük öncü birlik!',
    hpScale: 3.1,
    speedScale: 1.22,
    groups: [
      { delay: 0.3, kind: 'void_weaver', count: 6, formation: 'ring' },
      { delay: 2.2, kind: 'shield_crab', count: 6, formation: 'edges' },
      { delay: 5.0, kind: 'bramble_charger', count: 6, formation: 'edges' },
      { delay: 8.0, kind: 'boomling', count: 8, formation: 'cluster' },
    ],
  },
  {
    wave: 20,
    biome: 'citadel',
    isBossWave: true,
    bossKind: 'boss_nyxara',
    previewTitle: 'FİNAL BOSS: Büyük Balıkçıl Kraliçe',
    previewHint: 'İki aşamalı kozmik hesaplaşma — lazer ışınlarına dikkat!',
    hpScale: 1.0,
    speedScale: 1.0,
    groups: [
      { delay: 0.4, kind: 'boss_nyxara', count: 1, formation: 'ring' },
      { delay: 5.0, kind: 'void_weaver', count: 3, formation: 'edges' },
    ],
  },
];

const BOSS_ROTATION: EnemyKind[] = [
  'boss_slimeshroom',
  'boss_snapclaw',
  'boss_pyroclast',
  'boss_nyxara',
];

export function getWaveDef(wave: number): WaveDef {
  if (wave <= HANDCRAFTED_WAVES.length) {
    const def = HANDCRAFTED_WAVES[wave - 1];
    if (def.eliteChance !== undefined) return def;
    const autoElite = wave <= 5 ? 0.14 : wave <= 10 ? 0.22 : wave <= 15 ? 0.28 : 0.34;
    return { ...def, eliteChance: autoElite };
  }

  const extra = wave - 20;
  const biome = getBiomeForWave(wave);
  const isBossWave = wave % 5 === 0;
  const bossIdx = Math.floor((wave / 5 - 1) % BOSS_ROTATION.length);
  const bossKind = isBossWave ? BOSS_ROTATION[bossIdx] : undefined;
  const hpScale = 3.2 + extra * 0.42;
  const speedScale = Math.min(1.45, 1.2 + extra * 0.015);

  if (isBossWave && bossKind) {
    return {
      wave,
      biome,
      isBossWave: true,
      bossKind,
      previewTitle: `SONSUZ BOSS (Dalga ${wave})`,
      previewHint: 'Güçlendirilmiş boss + amansız elit muhafızlar!',
      hpScale: 1 + extra * 0.18,
      speedScale: Math.min(1.35, 1.05 + extra * 0.012),
      eliteChance: 0.36,
      groups: [
        { delay: 0.4, kind: bossKind, count: 1, formation: 'ring' },
        { delay: 3.0, kind: 'void_weaver', count: 3 + Math.floor(extra / 5), formation: 'edges' },
        { delay: 8.0, kind: 'boomling', count: 5 + Math.floor(extra / 4), formation: 'edges' },
      ],
    };
  }

  return {
    wave,
    biome,
    isBossWave: false,
    previewTitle: `Sonsuz Fırtına (Dalga ${wave})`,
    previewHint: 'Giderek büyüyen kozmik sürüler — takımını sınırına kadar zorla!',
    hpScale,
    speedScale,
    eliteChance: Math.min(0.45, 0.34 + extra * 0.01),
    groups: [
      { delay: 0.3, kind: 'void_weaver', count: 4 + Math.floor(extra / 3), formation: 'ring' },
      { delay: 2.4, kind: 'shield_crab', count: 4 + Math.floor(extra / 3), formation: 'edges' },
      { delay: 5.2, kind: 'boomling', count: 6 + Math.floor(extra / 2), formation: 'cluster' },
      { delay: 8.0, kind: 'bramble_charger', count: 5 + Math.floor(extra / 3), formation: 'edges' },
    ],
  };
}
