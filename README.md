# Gökova & Türkiye Uçuş Simülatörü

Tarayıcıda çalışan 3D uçuş simülatörü: 10 şehirli açık dünya, kariyer/kargo modu, 11 hava aracı, dinamik fırtına bölgeleri ve fırtınadan kaçınan A* rota planlayıcı.

**Teknolojiler:** JavaScript (ES modülleri), [Three.js](https://threejs.org/) r128, GLSL shader'ları (su, gökyüzü), Web Audio API (tüm sesler prosedürel), [Vite](https://vitejs.dev/).

## Çalıştırma

```bash
npm install
npm run dev      # geliştirme sunucusu: http://localhost:5173 (kaydedince sayfa kendini yeniler)
npm run build    # yayın sürümünü dist/ klasörüne derler
npm run preview  # derlenmiş sürümü yerelde test eder
```

`main` dalına yapılan her push, `.github/workflows/deploy.yml` ile otomatik olarak GitHub Pages'e yayınlanır (Settings → Pages → Source: **GitHub Actions**).

## Kontroller

| Tuş | İşlev | Tuş | İşlev |
|---|---|---|---|
| W / S | Gaz artır / azalt (yerde fren) | M | Büyük harita & rota |
| ↑ / ↓ | Burun aşağı / yukarı | P | Duraklat |
| ← / → | Yatış / dönüş | C / F | Kamera / FPS kokpit |
| Q / E | Dümen | G | Akrobasi dumanı |
| Space | Su bırak (deniz uçağı, kurtarma helikopteri) | H / V | Hava durumu / mevsim |
| R | Piste dön / görevi yeniden başlat | T / N | Zaman hızı / saat ileri |
| Esc | Menü | L | Uçak ışıkları |

## Proje yapısı

```
src/
├─ main.js            Oyun döngüsü (loop): her karede güncelleme + çizim
├─ style.css          Arayüz stilleri
├─ core/              Motor seviyesi, oyundan bağımsız parçalar
│  ├─ engine.js       Three.js renderer, sahne (S), kamera, rüzgar uniform'u
│  ├─ math.js         Gürültü (noise/fbm), tohumlu rastgele sayı (rnd), clamp
│  ├─ materials.js    Ortak malzemeler, box() ve inst() (instancing) yardımcıları
│  ├─ audio.js        Prosedürel ses motoru (motor, rüzgar, gök gürültüsü)
│  └─ state.js        Modüller arası paylaşılan, değişen oyun durumu
├─ world/             Dünyayı kuran modüller
│  ├─ data.js         Şehirler, göller, ormanlar, yollar (harita verisi)
│  ├─ terrain.js      Yükseklik fonksiyonu height(x,z), zemin, mevsim/hava tanımları
│  ├─ water.js        Su shader'ı ve göller
│  ├─ roads.js, airports.js, cities.js, farms.js, landmarks.js
│  ├─ vegetation.js   Ağaçlar, çalılar, çimen (instanced)
│  ├─ collision.js    Bina ve ağaç çarpışma verisi
│  ├─ weather.js      Fırtına/kasırga/kar bölgelerinin görselleri
│  ├─ precipitation.js, sky.js, fire.js
│  └─ atmosphere.js   Gün döngüsü, mevsim/hava uygulama
├─ aircraft/          Uçak geometri yardımcıları, 11 model, katalog, filo, kokpit
├─ fx/particles.js    Su sıçraması, iz/duman şeritleri, patlama
├─ game/              Oyun mantığı
│  ├─ flight.js       Uçuş fiziği (fly), reset
│  ├─ missions.js     Klasik görevler, halka/iniş kontrolü
│  ├─ career.js       Para, sahip olunan uçaklar, kayıt (localStorage)
│  ├─ contracts.js    Kargo/yolcu kontratları
│  ├─ navigation.js   Fırtınadan kaçınan A* rota
│  ├─ storms.js       Hava bölgelerinin hareketi, şimşek, türbülans
│  ├─ crash.js, session.js (oyun başlatma/menüye dönüş)
└─ ui/                Menü, butonlar, klavye/dokunmatik girdi, mini harita ve büyük harita
```

## Mimari kurallar (katkı yaparken önemli)

**1. Katman sırası: `core → world → aircraft → fx → game → ui → main`.**
`world/` ve `aircraft/` modülleri `game/` veya `ui/` modüllerinden import yapmaz. Sebep: ES modüllerinde bir dosya import ettiği dosyalardan *sonra* çalışır. Dünyayı kuran bir modül oyun mantığını import ederse, oyun mantığı dünya hazır olmadan çalışır ve `Cannot access 'X' before initialization` hatası alınır.

**2. Dünya tohumlu rastgele sayıyla (`rnd()`) üretilir; modül yüklenme sırası dünyayı belirler.**
`main.js`'teki import sırasını değiştirmek ağaçların, binaların ve bulutların yerini değiştirir. `rnd()` yerine `Math.random()` kullanılan yerler (ör. fırtına görselleri) her açılışta farklıdır.

**3. Paylaşılan ve değişen değişkenler `state` içindedir.**
Başka bir dosyadan import edilen değişkene atama yapılamaz (`import { x } ...; x = 5` hata verir). Bu yüzden birden fazla modülün değiştirdiği değerler (`state.animT`, `state.currentMission`, `state.selectedAircraft` …) tek bir nesnede tutulur. Sadece kendi modülünde değişip başka yerde *okunan* değişkenler (`pos`, `speed` gibi) normal export olarak kalır.

## Hata ayıklama

Tarayıcı konsolunda (F12) `__game.state` oyunun anlık durumunu gösterir. Örnek: `__game.state.selectedAircraft`, `__game.state.currentMission`.

## Bilinen sorunlar / yol haritası

- **Performans:** Bir karede ~6M üçgen çiziliyor. Bitki örtüsü tek parça instanced mesh olduğu için görüş dışındaki ağaçlar da çiziliyor. Plan: dünyayı karelere bölüp kare bazlı culling, havalimanı ışıklarını instancing'e toplamak.
- Three.js r128 kullanılıyor; güncel sürüme geçiş ayrıca planlanmalı (`Geometry` vb. API değişiklikleri).
- Kontratlarda zaman sınırı ve kaza cezası yok.
