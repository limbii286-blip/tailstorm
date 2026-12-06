# Duckstorm — Tema, Sanat & Ses Dönüşüm Rehberi

Bu doküman, mevcut **Tailstorm (Ruhlar Geçidi)** kod tabanını oynanış ve kayıt uyumluluğunu bozmadan **Duckstorm (Ördek Annesi ve Yavruları)** temasına dönüştürmek için eksiksiz tasarım ve uygulama planını sunar.

---

## 1. Sanat Yönü: Kawaii Düz Vektör

- **Görsel İlham:** *Untitled Goose Game* ve *Pikuniku* havasında temiz, sıcak, okunaklı ve sevimli çizimler.
- **Kontürler:** Eski sert `#141124` risograph baskı kaymaları yerine **kalın ve yumuşak koyu lacivert/kahve kontürler** (`#2B2440`, `lineWidth: 2.8–3.2`, `lineJoin = 'round'`, `lineCap = 'round'`).
- **Formlar:** Tombul, yuvarlak yavru gövdeleri, iki yanında küçük kanatçıklar, turuncu/sarı yuvarlak gagalar (`#FF9F1C` / `#FFB703`) ve büyük parlak gözler.
- **Lider (Baş) Göstergesi:** En öndeki hayatta olan yavru (`isHead === true`) mekanik olarak ayrı bir "Anne Ördek" birimi değildir; liderlik koltuğundaki yavrunun başına **altın anne tüyü / küçük taç** çizilir ve etrafında sıcak altın halka parlar.

---

## 2. Altın Kural: Dahili ID'leri Koru!

> [!IMPORTANT]
> `bramble`, `pip`, `meadow`, `slime_hopper`, `tailstorm_save_v1` gibi dahili ID'leri **değiştirmeyin**.
> Yalnızca ekranda görünen `name`, `title`, `abilitySummary`, renk paletleri, Canvas çizim fonksiyonları (`drawHero`, `drawEnemy`, `drawArena`) ve HUD metinlerini güncelleyin.
> Böylece mevcut `localStorage` kayıtları, başarımlar, dalga tabloları (`waves.ts`) ve `vitest` testleri sıfır kırılmayla çalışmaya devam eder.

---

## 3. 4 Biyom Dönüşüm Tablosu (`src/game/constants.ts` & `arena.ts`)

| Biyom ID | Dalgalar | Yeni Ad (Duckstorm) | Zemin Paleti (`floorA` / `floorB`) | Dış Çerçeve (`outerBg` / `fenceInner`) | Ortam Detayı & `ArenaSpot` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `meadow` | 1–5 | **Güneşli Gölet** | `#D8F3DC` / `#B7E4C7` | `#52B788` / `#FFD166` | Nilüfer yaprakları, su halkaları; `wind_gust` → **Rüzgarlı Sazlık** |
| `cove` | 6–10 | **Nilüfer Bahçesi** | `#E0F2FE` / `#BAE6FD` | `#0284C7` / `#F472B6` | Çiçek açan nilüferler, yüzen ördek oyuncakları; `tide_spring` → **Şifa Çeşmesi** |
| `canyon` | 11–15 | **Piknik Parkı** | `#FEF3C7` / `#FDE68A` | `#D97706` / `#EF4444` | Kırmızı-beyaz piknik örtüsü karoları; `lava_vent` → **Sıcak Izgara / Mangal** |
| `citadel` | 16–20 | **Kraliyet Mutfağı** | `#F3E8FF` / `#E9D5FF` | `#6D28D9` / `#FBBF24` | Mermer mutfak karoları, altın tencereler; `astral_amp` → **Altın Ekmek Kırıntısı** |

---

## 4. 18 Kostümlü Ördek Yavrusu Tablosu (`src/game/data/heroes.ts` & `characters.ts`)

| ID | Maliyet | Sinerjiler | Yeni Ad (Duckstorm) | Kostüm & Görsel Detay |
| :--- | :---: | :--- | :--- | :--- |
| `bramble` | 3 | `vanguard`, `gale` | **Şövalye Yavru** | Teneke tencere miğferi, kırmızı tüy, tahta kılıç |
| `pip` | 3 | `ranger`, `gale` | **Okçu Yavru** | Yeşil Robin Hood şapkası ve küçük yay |
| `ember` | 3 | `arcane`, `blaze` | **Büyücü Yavru** | Yıldızlı sivri büyücü şapkası, ateş asası |
| `pebble` | 3 | `vanguard`, `frost` | **Buzlu Yavru** | Kışlık atkı, kulaklık ve buz küpü kalkanı |
| `clover` | 3 | `arcane`, `gale` | **Doktor Yavru** | Küçük hemşire/doktor başlığı, yeşil haç rozeti |
| `sizzle` | 4 | `ranger`, `blaze` | **Biberli Yavru** | Şef şapkası ve kırmızı biber fırlatıcı |
| `glint` | 4 | `ranger`, `frost` | **Korsan Yavru** | Göz bandı, dürbün ve buz mızrağı |
| `tumble` | 4 | `vanguard`, `blaze` | **Kestane Bombacı** | Madenci kaskı ve patlayan kestane/köz mayını |
| `nimbus` | 4 | `arcane`, `frost` | **Bulut Yavru** | Başında kabarık bulut şapkası, şimşek asası |
| `kestrel` | 5 | `ranger`, `vanguard` | **Frizbi Ustası** | Güneş gözlüğü, şapka ve altın frizbi/bumerang |
| `solara` | 5 | `arcane`, `blaze` | **Güneş Kralı Yavru** | Ayçiçeği yelesi ve parlak güneş tacı |
| `zephyra` | 5 | `vanguard`, `gale` | **Şimşek Kanat** | Pilot gözlüğü, rüzgar atkısı ve elektrik mızrağı |
| `phantom` | 3 | `shadow`, `gale` | **Ninja Yavru** | Siyah bandana ve gölge hançeri |
| `wraith` | 4 | `shadow`, `arcane` | **Çarşaflı Hayalet** | Üstünde sevimli göz delikli beyaz çarşaf ("Böö!") |
| `nightblade` | 5 | `shadow`, `ranger` | **Gece Baykuşu** | Baykuş kapüşonu ve mor gece yayı |
| `puppeteer` | 3 | `summoner`, `arcane` | **Oyuncakçı Yavru** | Kurmalı ördek/kuklalar salan neşeli atölye önlüğü |
| `beekeeper` | 4 | `summoner`, `gale` | **Arıcı Yavru** | Tül arıcı şapkası ve vızıldayan bal arıları |
| `engineer` | 5 | `summoner`, `vanguard` | **Mühendis Yavru** | Sarı işçi bareti ve kurmalı su fıskiyesi tareti |

---

## 5. 12 Düşman & Boss Dönüşüm Tablosu (`src/game/data/enemies.ts` & `enemies.ts`)

| EnemyKind | Boss? | Yeni Ad (Duckstorm) | Görsel Tasarım |
| :--- | :---: | :--- | :--- |
| `slime_hopper` | Hayır | **Yaramaz Tekir Yavru** | Zıplayan tombul turuncu/yeşil yaramaz kedi |
| `spore_puffer` | Hayır | **Sinirli Eşek Arısı** | Çizgili şişkin arı, etrafına polen/iğne saçar |
| `bramble_charger` | Hayır | **Hızlı Tosbağa / Kirpi** | Öne doğru yuvarlanıp saldıran dikenli kirpi |
| `splitter_slime` | Hayır | **Büyük Sabun Köpüğü** | Vurulunca iki küçük köpüğe ayrılan dev balon |
| `hex_turret` | Hayır | **Bahçe Fıskiyesi** | Dönerek su/tohum fırlatan huysuz bahçe cücesi totemi |
| `shield_crab` | Hayır | **Kovadaki Yengeç** | Önünde plastik plaj kovası/kalkanı tutan kıskaçlı yengeç |
| `boomling` | Hayır | **Kızgın Kestane / Fişek** | Hızla koşup patlayan kıvılcımlı parti fişeği |
| `void_weaver` | Hayır | **Kurnaz Tilki Büyücü** | Lazer/mor halka atan kurnaz park tilkisi |
| `boss_slimeshroom` | **Evet (D5)** | **Kral Kurbağa** | Altın taçlı dev gölet kurbağası, zıplama şok dalgası |
| `boss_snapclaw` | **Evet (D10)** | **Korsan Yengeç Paşa** | Korsan şapkalı dev yengeç, kıskaç hücumu |
| `boss_pyroclast` | **Evet (D15)** | **Dev Bahçe Solucanı / Tırtıl** | 10 halkalı dev piknik tırtılı, arkasında sıcak iz bırakır |
| `boss_nyxara` | **Evet (D20)** | **Kraliçe Pisi Miyav** | Asil kedi kraliçesi, lazer ve mermi halkaları |

---

## 6. UI, Başlık & Ses Uyarlamaları

### HTML & CSS (`index.html`, `dev.html`, `src/style.css`)
- `<title>` etiketini `Duckstorm — Ördek Kafilesi Arcade Roguelike` olarak güncelleyin.
- `src/style.css` `:root` değişkenlerini karanlık tapınak tonlarından sıcak gölet/pastel tonlara geçirin (ör. `--bg-deep: #183a37` veya sıcak krem yüzeyler `--surface: rgba(255, 250, 240, 0.96)` ve koyu mürekkep metin `#2B2440` + yüksek kontrastlı buton gölgeleri).

### HUD Metinleri (`src/game/ui/hud.ts`)
- Başlık rozeti: `ÖRD-EK KERVANI • KAWAIİ ROGUELIKE` → **`ÖRDEK KERVANI • SEVGİ DOLU ROGUELIKE`**
- Ana logo: **`DUCKSTORM`**
- Alt başlık: *"Ördek yavrularını sıraya diz, kostümleri birleştir ve göleti yaramazlardan koru."*
- Öğretici adımları, Dükkan ("+ Boş Yavru Yuvası"), Kavşak ("Gölet Kavşağı"), Yadigar ("Gölet Hazinesi") ve Zafer ("ZAFER! Gölet Kurtarıldı!") metinlerini ördek evrenine uyarlayın.

### Canvas Çizim Yardımcıları (`src/game/render/palette.ts`)
- Mevcut `drawRisoCircle` / `drawRisoPoly` fonksiyonlarının yanına veya içine **kawaii düz vektör** stili (`drawKawaiiCircle`: temiz yumuşak gölge, yanak allığı desteği, parlak beyaz göz yansıması ve `#2B2440` kalın yuvarlatılmış kontür) ekleyin.

### Ses Tasarımı (`src/game/audio/sound.ts`)
- `SoundManager` içindeki karanlık *In-Sen / Hirajoshi* tapınak gamlarını daha neşeli majör pentatonik / marimba ve tahta blok melodilerine dönüştürün; kahraman seçme veya atılma seslerine hafif, tatlı bir sentetik **"vak!" (quack)** formant filtresi ekleyin.
