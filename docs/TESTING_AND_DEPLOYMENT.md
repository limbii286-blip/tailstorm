# Test, Doğrulama & Yayınlama Rehberi

Bu doküman, **Duckstorm** projesindeki otomatik test yapısını, manuel tarayıcı doğrulama adımlarını ve GitHub Pages yayınlama sürecini açıklar.

---

## 1. Birim Testleri (`vitest`)

Tüm testler `src/__tests__/` klasöründe bulunur ve `npm test` (`vitest run`) ile çalıştırılır:

| Test Dosyası | Kapsam |
| :--- | :--- |
| `src/__tests__/snake.test.ts` | Yavru/yılan kinematiği: `SEGMENT_SPACING` (`40px`) tutarlılığı, arena duvarından sekme, ortadaki yavru düştüğünde sıranın kapanması, `60Hz` ve `120Hz` kare hızlarında 180° dönüşte iz doğruluğu, baştaki lider düştüğünde sorunsuz devir |
| `src/__tests__/shop.test.ts` | Dükkan seviye olasılıkları, `1★ → 2★ → 3★` otomatik 3'lü birleşme, sinerji sayımı (`computeSynergies` aynı kahramanın kopyalarını tek sayar) ve kadro limiti |
| `src/__tests__/combat.test.ts` | Dalga doğurma, kahraman saldırıları, düşman/boss davranışları (`boss_slimeshroom`, `boss_pyroclast`, vb.) ve biyom arena noktaları |

### Yeni Test Yazarken Dikkat Edilecekler
- Testler Node ortamında çalıştığından `localStorage` veya `document` olmayabilir; `engine.ts` içindeki `loadPersistentData` / `savePersistentData` bu durumu `try/catch` ile güvenle yönetir.
- Yeni bir kahraman saldırısı veya yadigar eklediğinizde `combat.test.ts` veya `shop.test.ts` dosyasına en az 1 regresyon testi ekleyin.

---

## 2. Üretim Derlemesi & GitHub Pages Yapısı

`vite.config.ts` üretimde tek parça IIFE paketi üretir:

- **Giriş:** `src/main.ts`
- **Çıktı Klasörü:** `assets/` (`assets/tailstorm.js` ve `assets/tailstorm.css`)
- **Kök HTML (`index.html`):** Doğrudan `./assets/tailstorm.css` ve `./assets/tailstorm.js` dosyalarını yükler.
- **Geliştirme HTML (`dev.html`):** `npm run dev` sırasında `src/main.ts` dosyasını ES modülü olarak yükler.
- **`.nojekyll`:** GitHub Pages'in dosyaları Jekyll ile işlemesini engeller.

### Yayınlama (Deploy) Akışı

```bash
# 1. Testleri ve tip kontrolünü çalıştır + assets/ klasörünü güncelle
npm test && npm run build

# 2. Değişiklikleri (güncel assets/ dahil) commit edip main dalına gönder
git status
git add -A
git commit -m "feat: ..."
git push
```

> [!WARNING]
> Kaynak kodda (`src/`) veya `src/style.css` içinde değişiklik yapıp `npm run build` çalıştırmadan pushlarsanız, GitHub Pages üzerindeki canlı oyun eski `assets/tailstorm.js` / `assets/tailstorm.css` dosyalarını sunmaya devam eder.

---

## 3. Tarayıcı Doğrulama Kontrol Listesi

Büyük görsel veya oynanış değişikliklerinden sonra `npm run dev` başlatıp şu kontrolleri yapın:

1. **Konsol & Sayfa Hataları:** `0` konsol hatası ve `0` yakalanmamış istisna.
2. **Masaüstü (`1280×800`) & Mobil (`390×844`):**
   - Başlık ekranında kartlar ve başlatma butonu taşma yapmadan sığıyor mu?
   - Dalga ekranında üst HUD, ulti barı, alt yavru çubuğu ve mobilde sol/sağ/atılma dokunmatik butonları çakışmıyor mu?
3. **Dönüş ve Çarpışma Testi:**
   - Dalga 1'de `A/D` veya ok tuşlarıyla sürekli tam daire çizerek takipçi yavruların kavisli izi düzgün takip ettiğini doğrulayın.
   - `Boşluk` (Atılma) ve `Q` (Sinerji Ultisi) tuşlarının sorunsuz çalıştığını kontrol edin.
4. **Dükkan (3 Bölgeli Düzen):**
   - Kart satın alma, `Yenile`, `Sv. Atlat`, kahraman sırasını değiştirme (sürükle/tıkla) ve sağdaki yadigar/sinerji ipucu çubuğunu (`hover`) doğrulayın.

### Hata Ayıklama Hook'u (`window.__tailstorm`)
Geliştirme ve test sırasında tarayıcı konsolundan `window.__tailstorm` üzerinden `engine` durumuna erişilebilir. Test bitiminde açık kalan geçici dev sunucularını kapatmayı unutmayın.
