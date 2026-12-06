# Duckstorm — Geliştirici & Mimari Rehberi

> **Duckstorm (Ördek Annesi ve Yavruları)** teması için hazırlanmış geliştirici, mimari, içerik genişletme ve tema dönüşüm dokümantasyonu.

Bu rehber seti, mevcut **Tailstorm** kod tabanının gerçek modül yapısını, oyun döngüsünü ve veri akışını temel alır; aynı zamanda oyunun **Duckstorm** (kawaii düz vektör stilinde kostümlü ördek yavruları) temasına tam dönüşümü için gereken tüm tasarım ve teknik adımları içerir.

---

## Teknoloji Yığını

- **Dil:** TypeScript `^5.7.3` (strict tip denetimi)
- **Derleyici & Geliştirme Sunucusu:** Vite `^6.0.11` (sıfır çalışma zamanı bağımlılığı / zero runtime dependencies)
- **Test Çatısı:** Vitest `^3.0.4`
- **Grafik Motoru:** HTML5 Canvas 2D (`1120×700` mantıksal çözünürlük, 2× DPR desteği)
- **Ses Motoru:** Web Audio API (prosedürel sentezleyici, harici ses dosyası gerektirmez)
- **Arayüz:** Vanilla TypeScript + DOM HUD katmanı (`src/game/ui/hud.ts`) & CSS (`src/style.css`)

---

## Hızlı Başlangıç

```bash
# Bağımlılıkları yükle
npm install

# Geliştirme sunucusunu başlat (http://localhost:5173/ -> dev.html)
npm run dev

# Birim testlerini çalıştır (Vitest)
npm test

# Tip kontrolü + üretim derlemesi (assets/tailstorm.js & assets/tailstorm.css)
npm run build

# Üretim çıktısını önizle
npm run preview
```

> [!NOTE]
> `vite.config.ts` içindeki `devHtmlRewrite` eklentisi, `npm run dev` sırasında `/` ve `/index.html` isteklerini otomatik olarak `dev.html` dosyasına yönlendirir. Üretimde (`index.html`) ise Vite'ın IIFE formatında `assets/` klasörüne derlediği `tailstorm.js` ve `tailstorm.css` yüklenir.

---

## Rehber İndeksi

| Rehber | Kapsam | Hedef Kitle |
| :--- | :--- | :--- |
| **[1. Mimari & Oyun Döngüsü](./ARCHITECTURE.md)** | Klasör yapısı, `GamePhase` durum makinesi, kare yaşam döngüsü, yavru/yılan kinematiği, savaş, dükkan, sinerji ve kayıt sistemi | Projeyi tanımak veya çekirdek sistemlerde değişiklik yapmak isteyen geliştiriciler |
| **[2. Yeni İçerik Ekleme Rehberi](./CONTENT_EXTENSION_GUIDE.md)** | Yeni kostümlü ördek yavrusu, düşman/boss, sinerji, yadigar ve biyom ekleme tarifleri | Oyuna yeni oynanış içeriği ekleyen geliştiriciler |
| **[3. Duckstorm Tema & Sanat Rehberi](./DUCKSTORM_THEME_GUIDE.md)** | Kawaii düz vektör görsel dili, 4 biyom, 18 ördek yavrusu, 12 düşman/boss dönüşüm tabloları, ID koruma kuralı, UI & ses uyarlamaları | Mevcut temayı Duckstorm'a dönüştürecek geliştirici ve tasarımcılar |
| **[4. Test, Doğrulama & Yayınlama](./TESTING_AND_DEPLOYMENT.md)** | Vitest test paketleri, tarayıcı doğrulama listesi, `window.__tailstorm` hata ayıklama ve GitHub Pages yayınlama süreci | Değişiklikleri test edip canlıya alacak geliştiriciler |
