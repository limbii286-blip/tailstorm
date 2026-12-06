# Yeni İçerik Ekleme Rehberi

Bu rehber, **Duckstorm** kod tabanına yeni kostümlü ördek yavruları, düşmanlar/boss'lar, sinerjiler, yadigarlar ve biyomlar eklemek için adım adım geliştirici tarifleri sunar.

---

## 1. Yeni Kostümlü Ördek Yavrusu (Kahraman) Ekleme

Yeni bir yavru eklemek için 4 dosyayı güncellemeniz gerekir:

### Adım 1: Saldırı Stilini Tanımla (`src/game/types.ts`)
Mevcut `HeroAttackStyle` birleşimine yeni stili ekleyin (mevcut bir stili yeniden kullanacaksanız bu adımı atlayın):

```ts
export type HeroAttackStyle =
  | 'spin_slash'
  // ...
  | 'soap_bubble_volley'; // Yeni yetenek stili
```

### Adım 2: Birim Verisini Ekle (`src/game/data/heroes.ts`)
`HEROES` dizisine yeni `HeroDef` nesnesini ekleyin. `cost` değeri mutlaka `3 | 4 | 5` olmalıdır (dükkan nadirlik tablosu bu üç maliyeti kullanır).

```ts
{
  id: 'bubbles',
  name: 'Köpükçü Yavru',
  title: 'Banyo Şampiyonu',
  traits: ['arcane', 'frost'],
  cost: 4,
  baseHp: 112,
  baseDamage: 18,
  attackInterval: 1.25,
  range: 310,
  attackStyle: 'soap_bubble_volley',
  primaryColor: '#BAE6FD',
  secondaryColor: '#38BDF8',
  accentColor: '#FDE047',
  abilitySummary: 'Düşmanları üşüten ve sekerek patlayan dev sabun köpükleri fırlatır.',
  t2Bonus: '3 köpük fırlatır & patlama çapı +%30 artar',
  t3Bonus: '5 dev köpük + ekstra buz halkası',
}
```

### Adım 3: Saldırı Mantığını Uygula (`src/game/simulation/combat.ts`)
`updateHeroesCombat` içindeki `switch (def.attackStyle)` bloğuna yeni `case` ekleyin:
- `hero.tier` (`1 | 2 | 3`) çarpanlarını ve `arcane` / `ranger` sinerji bonuslarını kullanın.
- Hasar vermede `damageEnemy` yardımcı fonksiyonunu kullanarak kritik, yakma, buz ve istatistik (`hero.totalDamage`) güncellemelerinin otomatik çalışmasını sağlayın.

### Adım 4: Kawaii Çizimi Ekle (`src/game/render/characters.ts`)
`drawHero` içindeki `switch (def.id)` bloğuna yavrunun kostümünü (örneğin banyo bonesi + köpük asası) ekleyin. `opts.isHead === true` durumunda lider tacı/anne tüyü ortak blokta otomatik çizilir.

### Adım 5: Test Ekle (`src/__tests__/combat.test.ts`)
Yeni kahramanın en az bir saldırı döngüsünde mermi/alan oluşturduğunu ve hasar verdiğini doğrulayan bir birim testi ekleyin.

---

## 2. Yeni Düşman veya Boss Ekleme

### Adım 1: Türü Tanımla (`src/game/types.ts`)
`EnemyKind` birleşimine yeni düşman kimliğini ekleyin (ör. `'garden_gnome'` veya `'boss_tabby_king'`).

### Adım 2: Düşman Verisini Ekle (`src/game/data/enemies.ts`)
`ENEMIES` kaydına `EnemyDef` tanımını ekleyin:

```ts
garden_gnome: {
  kind: 'garden_gnome',
  name: 'Huysuz Bahçe Cücesi',
  isBoss: false,
  radius: 18,
  baseHp: 95,
  speed: 82,
  contactDamage: 18,
  scoreValue: 35,
  goldChance: 0.5,
  primaryColor: '#F87171',
  secondaryColor: '#991B1B',
}
```

### Adım 3: Yapay Zeka & Çizim (`combat.ts` & `enemies.ts`)
- `src/game/simulation/combat.ts`: `updateEnemies` içinde yeni `EnemyKind` için hareket/saldırı davranışını (kovalama, atılma telgrafı, mermi atışı veya bölge oluşturma) yazın.
- `src/game/render/enemies.ts`: `drawEnemy` içindeki `switch (e.kind)` bloğuna karakterin silüetini ekleyin.
- `src/game/data/waves.ts`: `getWaveDef` içinde yeni düşmanı uygun dalgaların `groups` listesine yerleştirin. Boss ise `isBossWave: true` ve `bossKind` alanlarını ayarlayın.

---

## 3. Yeni Sinerji (`TraitId`) veya Yadigar (`RelicDef`) Ekleme

### Yeni Sinerji
1. `src/game/types.ts`: `TraitId` tipine ekleyin.
2. `src/game/data/synergies.ts`: `SYNERGIES` objesine, `TRAIT_ORDER` dizisine ve `computeSynergies` başlangıç `counts` objesine ekleyin.
3. `src/game/ui/icons.ts`: `traitIcon` fonksiyonuna özel SVG ikonu ekleyin.
4. `src/game/simulation/combat.ts` & `snake.ts`: `getSynergyTier(synergies, 'yeni_trait')` ile `2` ve `4` seviye etkilerini bağlayın; `triggerSynergyUlt` içine ulti efektini ekleyin.

### Yeni Yadigar
1. `src/game/data/relics.ts`: `RELICS` dizisine benzersiz `id`, `name`, `cost`, `color` ve `description` ile ekleyin.
2. `src/game/ui/icons.ts`: `relicIcon` fonksiyonuna SVG ikonunu tanımlayın.
3. İlgili simülasyon dosyasında (`combat.ts`, `shop.ts`, `snake.ts` veya `engine.ts`) `state.relics.includes('yeni_yadigar_id')` kontrolünü bağlayın.

---

## 4. Yeni Biyom & Arena Noktası (`ArenaSpot`) Ekleme

1. `src/game/types.ts`: `BiomeId` tipine yeni biyom ID'sini ekleyin.
2. `src/game/constants.ts`: `BIOMES` sözlüğüne `BiomePalette` girişini (dış arka plan, çit, zemin karoları, parıltı ve uçuşan partikül rengi) ekleyin.
3. `src/game/render/arena.ts`: `drawArena` içinde köşe dekorlarını ve orta zemin motifini biyoma göre özelleştirin.
4. `src/game/simulation/combat.ts`: `createBiomeArenaSpots` ve `updateArenaSpots` içinde biyoma özgü etkileşimli arena noktasını (ör. nilüfer trambolini veya sabun köpüğü pınarı) tanımlayın.
5. `src/game/audio/sound.ts`: `BIOME_SCALES` sözlüğüne biyomun müzik gamını ve temposunu (`bpmMs`) ekleyin.
6. `src/game/data/waves.ts`: İlgili dalgaların `biome` alanını yeni biyoma atayın.

---

## Değişiklik Öncesi Kontrol Listesi

- [ ] `src/game/types.ts` içindeki tüm union tipleri güncellendi mi?
- [ ] `HEROES` içindeki yeni kahramanların maliyeti `3 | 4 | 5` aralığında mı?
- [ ] Yeni ID'ler mevcut `localStorage` kayıtlarını (`tailstorm_save_v1`) bozmayacak şekilde geriye dönük uyumlu mu?
- [ ] `npm test` ve `npm run build` hatasız geçiyor mu?
