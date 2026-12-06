# Mimari & Oyun Döngüsü Rehberi

Bu doküman, **Duckstorm** projesinin `src/` altındaki kod mimarisini, durum makinesini, kafile (yılan) kinematiğini ve çekirdek oyun sistemlerini açıklar.

---

## 1. Dizin ve Modül Haritası

```text
src/
├── main.ts                         # Giriş noktası: Canvas DPR kurulumu, input dinleyicileri, rAF döngüsü
├── style.css                       # Tema CSS değişkenleri, HUD, 3 bölgeli dükkan ve mobil kontrol stilleri
├── __tests__/
│   ├── snake.test.ts               # Kafile/yılan kinematiği, 60Hz/120Hz dönüş ve baş devri testleri
│   ├── shop.test.ts                # Dükkan olasılıkları, 3'lü birleşme ve sinerji hesaplama testleri
│   └── combat.test.ts              # Dalga akışı, saldırılar, arenadaki noktalar ve boss davranışları
└── game/
    ├── types.ts                    # Tüm TypeScript arayüzleri (RunState, HeroDef, EnemyDef, vb.)
    ├── constants.ts                # Arena boyutları (1120×700), hareket sabitleri ve BIOMES paletleri
    ├── rng.ts                      # Matematik yardımcıları (clamp, lerp, dist, angleDiff, shuffle, vb.)
    ├── data/
    │   ├── heroes.ts               # 18 birim tanımı (HEROES, HERO_MAP, getHeroTierMultipliers)
    │   ├── enemies.ts              # 8 normal düşman + 4 boss tanımı (ENEMIES)
    │   ├── synergies.ts            # 8 sinerji tanımı (SYNERGIES) & memoized computeSynergies()
    │   ├── relics.ts               # 16 yadigar (RELICS) & 5 başlangıç kadrosu (STARTER_SQUADS)
    │   ├── waves.ts                # 1–20 dalga & sonsuz mod tanımları (getWaveDef)
    │   └── achievements.ts         # 12 başarım tanımı & checkAndUnlockAchievements()
    ├── simulation/
    │   ├── engine.ts               # GameEngine sınıfı, faz geçişleri, localStorage kayıt/yükleme
    │   ├── snake.ts                # Kafilenin iz kaydı ve yay uzunluğu takibi (Duckling Caravan)
    │   ├── combat.ts               # Dalga doğurma, otomatik saldırılar, mermi/alan/minyon fiziği
    │   └── shop.ts                 # Kadro limiti, can hesaplama, dükkan zarı ve otomatik birleşme
    ├── render/
    │   ├── renderer.ts             # Ana Canvas çizim sırası (renderGame)
    │   ├── arena.ts                # Biyom zemini, çerçeve ve köşe dekorları (drawArena)
    │   ├── characters.ts           # 18 kahraman çizimi (drawHero)
    │   ├── enemies.ts              # 12 düşman & boss çizimi (drawEnemy)
    │   └── palette.ts              # Vektör çizim yardımcıları ve doku desenleri
    ├── audio/
    │   └── sound.ts                # Web Audio API tabanlı SoundManager (SFX + dinamik müzik)
    └── ui/
        ├── hud.ts                  # GameHud sınıfı (başlık, dalga HUD, 3 bölgeli dükkan, kodeks, modal)
        └── icons.ts                # Özel SVG ikon kütüphanesi (svgIcon, traitIcon, relicIcon)
```

---

## 2. Oyun Durum Makinesi (`GamePhase`)

`RunState.phase` alanı oyunun o anda hangi ekranda ve mantıkta olduğunu belirler (`src/game/types.ts` ve `src/game/simulation/engine.ts`):

```mermaid
stateDiagram-v2
    [*] --> title
    title --> wave : startRun() / startWave(1)
    wave --> wave_clear : Tüm düşmanlar temizlendi
    wave --> gameover : Tüm yavrular düştü
    wave_clear --> victory : Dalga 20 (sonsuz değilse)
    wave_clear --> relic_draft : Boss dalgası (5, 10, 15...)
    wave_clear --> crossroads : Kavşak dalgası (3, 7, 12, 17)
    wave_clear --> shop : Normal dalga sonu
    relic_draft --> shop : Yadigar seçildi
    crossroads --> shop : Kavşak seçildi
    shop --> wave : Sonraki dalga başlatıldı
    victory --> wave : Sonsuz Mod (endless = true)
    victory --> title : Ana Menü
    gameover --> title : Ana Menü / Tekrar Oyna
```

---

## 3. Kare Yaşam Döngüsü (Frame Lifecycle)

`src/main.ts` içindeki `requestAnimationFrame` döngüsü her karede şu sırayla çalışır:

1. **Girdi Toplama (`InputState`):** Klavye (`A/D`, `Sol/Sağ`, `Boşluk/W/Shift`), fare konumu veya mobil dokunmatik butonlar okunur.
2. **Simülasyon (`engine.update(dt, input)`):**
   - `dt` en fazla `0.05` saniyeye sabitlenir (`clamp(rawDt, 0, 0.05)`).
   - `phase === 'title'` iken arka planda canlı *attract-mode* savaşı çalıştırılır.
   - `phase === 'wave'` iken sırasıyla: `updateSnakeMovement` → `updateWaveSpawning` → `updateArenaSpots` → `updateHeroesCombat` → `updateSummons` → `updateEnemies` → `updateProjectiles` → `updateZones` → `updatePickups` → `updateVfx`.
3. **Çizim (`renderGame(ctx, engine.state, time)`):**
   - Kamera sarsıntısı (`cameraShake`), biyom arenası (`drawArena`), zemin izleri (`decals`), biyom etkileşim noktaları (`arenaSpots`), dost alan efektleri, yavru bağlantı şeridi, toplanabilirler, düşmanlar (`drawEnemy`), minyonlar, atılma hayaletleri, kahramanlar (`drawHero` — kuyruktan başa doğru çizilir), mermiler, yıldırımlar, tehlike telgrafları ve dalga/kombo yazıları katmanlı olarak çizilir.
4. **Arayüz Güncellemesi (`hud.render()`):** DOM tabanlı HUD yalnızca faz veya önemli değerler değiştiğinde yeniden oluşturulur (gereksiz DOM reflow önlenir).

---

## 4. Ördek Kafilesi Kinematiği (`src/game/simulation/snake.ts`)

Duckstorm'da arka arkaya dizilen ördek yavruları, bir çubuğa bağlıymış gibi sertçe dönmek yerine **en öndeki lider yavrunun geçmişte izlediği yolu santim santim takip eder**.

### Temel Sabitler (`src/game/constants.ts`)
- `BASE_SPEED = 158` px/sn (`DASH_MULTIPLIER = 2.05`, `DASH_DURATION = 0.24` sn)
- `TURN_SPEED = 3.55` rad/sn
- `SEGMENT_SPACING = 40` px (yavrular arası sabit yay uzunluğu)
- `TRAIL_SAMPLE_STEP = 2` px (iz örnekleme çözünürlüğü)

### Nasıl Çalışır?
1. **Lider Belirleme:** `state.squad.filter((h) => h.alive)` dizisindeki **ilk hayatta olan yavru** (`aliveHeroes[0]`) otomatik olarak kafile lideri (baş) sayılır. Ayrı bir "sabit Anne Ördek" birimi yoktur; en öndeki yavru başa taç/anne tüyü takar ve hasarı göğüsler.
2. **Baş Devri (Head-Death Handoff):** En öndeki yavru düştüğünde `updateSnakeMovement`, bir sonraki canlı yavruya en yakın `state.trail` noktasını bulup izin önünü keser (`state.trail.slice(closestIdx)`). Böylece yeni lider mevcut konumundan pürüzsüzce devam eder ve iz geriye katlanmaz.
3. **İz Kaydı ve Örnekleme:** Baş her `TRAIL_SAMPLE_STEP` (`2px`) ilerlediğinde `state.trail` başına yeni koordinat eklenir (`unshift`). Ardından `positionSquadAlongTrail` her takipçi yavruyu `sampleTrailAtDistance(trail, hIdx * SEGMENT_SPACING)` ile tam yay uzunluğuna yerleştirir ve teğet açısını (`hero.angle`) atar.
4. **Kavisli Şerit Çizimi:** `renderer.ts`, `getTrailPointsUpTo(state.trail, (aliveHeroes.length - 1) * SEGMENT_SPACING)` kullanarak yavruları birbirine bağlayan şeridi düz çizgiler yerine gerçek dönüş kavisi boyunca çizer.

---

## 5. Savaş, Dükkan, Sinerji ve Kayıt Sistemleri

### Savaş (`src/game/simulation/combat.ts`)
- Tüm kahramanlar kendi `attackCooldown` sayaçlarına göre otomatik saldırır (`updateHeroesCombat`).
- Saldırı hızı; **Nişancı** sinerjisi, `echo_drum`, `tail_whip` (en sondaki yavru +%45 hız) ve kuyruk pozisyonu (+%20 hız) ile ölçeklenir.
- **Sinerji Ultisi:** Düşman hasarı ve alt etmeler ulti barını doldurur; `Q` veya sağ tıkla baskın sinerjiye (`getDominantSynergy`) göre alan etkili ulti tetiklenir.

### Dükkan ve Otomatik Birleşme (`src/game/simulation/shop.ts`)
- **Kadro Limiti (`getMaxSquadSize`):** Dalga sayısına göre `getBaseSquadCap(wave)` (4 → 8) + sahip olunan `twin_banner` yadigarı sayısı.
- **Dükkan Seviyesi (1–5):** `upgradeShopLevel` ile yükseltilir; `getRarityOddsForShopLevel` 3, 4 ve 5 altınlık nadirlik olasılıklarını belirler.
- **3'lü Birleşme:** Aynı `defId` ve aynı yıldız (`tier`) seviyesinden **3 kopya** toplandığında otomatik olarak birleşip `1★ → 2★` (`1.9× HP, 1.8× Hasar`) veya `2★ → 3★` (`3.4× HP, 3.1× Hasar`) olur.

### Sinerjiler (`src/game/data/synergies.ts`)
- `computeSynergies(squad)` aynı kahramanın birden fazla kopyasını **tek sayar** (`Set<defId>`) ve `squad` ID dizisine göre memoize edilir.
- 8 özellik (`vanguard`, `ranger`, `arcane`, `blaze`, `frost`, `gale`, `shadow`, `summoner`) **2** ve **4** eşiklerinde güçlenir.

### Kalıcı Kayıt (`src/game/simulation/engine.ts`)
- `STORAGE_KEY = 'tailstorm_save_v1'` anahtarıyla `localStorage` üzerinde en iyi dalga, skor, açılan başarımlar, keşfedilen kahramanlar/yadigarlar ve ses/kontrol tercihleri saklanır.
- Devam eden koşular ayrıca aktif run snapshot'ı olarak kaydedilip başlık ekranından sürdürülebilir.
