# KomşuKapısı

**Mahalle yardımlaşmasını sohbet kaosundan çıkarıp durumlu ilanlara taşıyan mobil uygulama.**

WhatsApp gruplarında “matkap lazım”, “merdiven var” mesajları kaybolur; kim yanıt verdi, iş bitti mi belli olmaz. KomşuKapısı ihtiyacı ve teklifi **ayrı ilan** olarak mahalle akışında tutar, **telefon numarasını gizler**, tamamlanınca ilanı kapatır.

| Alan | Değer |
| --- | --- |
| Öğrenci | Harun Bozçal · **231903017** |
| Ders | Mobil Uygulama Geliştirme — Final (6 hafta) |
| Platform | Android (Expo) · paket `com.hbozcal.komsukapisi` |
| Dil | TypeScript |
| Depo | [github.com/hbozcal/mobil-uygulama-final](https://github.com/hbozcal/mobil-uygulama-final) |
| Durum | Hafta 3 çekirdek + kısıt entegre · Play AAB yüklemesi bekliyor |

---

## İçindekiler

1. [Neden](#neden)
2. [Özellikler](#özellikler)
3. [Ekranlar](#ekranlar)
4. [Hızlı başlangıç](#hızlı-başlangıç)
5. [Komutlar](#komutlar)
6. [Proje yapısı](#proje-yapısı)
7. [Mimari](#mimari)
8. [Veri modeli](#veri-modeli)
9. [Kişisel kısıt](#kişisel-kısıt)
10. [Play Console / EAS](#play-console--eas)
11. [Dokümantasyon](#dokümantasyon)
12. [Yol haritası](#yol-haritası)
13. [Katkı / akademik not](#katkı--akademik-not)

---

## Neden

| | WhatsApp mahalle grubu | KomşuKapısı |
| --- | --- | --- |
| İhtiyaç görünürlüğü | Sohbet içinde kaybolur | Mahalle listesinde kart |
| Durum | Yok | Açık / tamamlandı |
| Telefon | Genelde açık yazılır | Formda yok (HCI) |
| Filtre | Yok | İhtiyaç / teklif / arama |
| Offline | Mesaj gitmez | Taslak sqlite’a yazılır |

**Tek cümlelik fark:** İkinci el pazarı veya Nextdoor klonu değil; **mahalle ölçeğinde ihtiyaç–teklif köprüsü**, durumlu ve numarası gizlenmiş.

---

## Özellikler

### Çekirdek

- Mahalle seçimi (konum kapalı varsayılan)
- Açık ilan listesi (yalnız seçili mahalle)
- İlan oluşturma: **İhtiyaç** / **Teklif**
- İlanlarım: kendi ilanlar + “Tamamlandı”
- İlan detayı
- Arama ve tür filtresi (Tümü / İhtiyaç / Teklif)

### Güven & HCI

- Telefon alanı yok
- Mahalle filtresi zorunlu
- Mikro metinler Türkçe, suçlamayan

### Kişisel kısıt (prototip)

- Kamera / galeri ile opsiyonel fotoğraf
- Çevrimdışında taslak (`pendingPublish`)
- Ağ gelince otomatik flush (açılış / Mahalle / İlanlarım)

### Altyapı

- Expo Router sekmeleri
- `expo-sqlite` (Room karşılığı)
- Firebase stub (config yoksa demo lokal)
- EAS `preview` profili (AAB)

---

## Ekranlar

| # | Ekran | Ne işe yarar |
| --- | --- | --- |
| 1 | Açılış | Marka + demo oturum |
| 2 | Mahalle seç | Mahalle bağlama |
| 3 | Mahalle | Akış, arama, filtre |
| 4 | İlan ver | Form + foto + offline taslak |
| 5 | İlanlarım | Kendi ilanlar + bekleyen taslak |
| 6 | İlan detayı | Tam metin / foto (numara yok) |

<p align="center">
  <img src="docs/kanit/hafta3-01-acilis.png" width="160" alt="Açılış" />
  <img src="docs/kanit/hafta3-02-mahalle.png" width="160" alt="Mahalle" />
  <img src="docs/kanit/hafta3-03-ilan-foto.png" width="160" alt="İlan ver" />
  <img src="docs/kanit/hafta3-04-offline.png" width="160" alt="Offline" />
  <img src="docs/kanit/hafta3-05-ilanlarim.png" width="160" alt="İlanlarım" />
</p>

**Akış**

```
Açılış → Mahalle seç → Mahalle ⇄ İlan ver ⇄ İlanlarım
                            ↓
                       İlan detayı
```

**Figma (HCI prototip):**  
https://www.figma.com/design/5S1tVJ48VMAsR8FPHgC5ZG/Untitled  
Share → *Anyone with the link can view* · **Play** = Prototype

---

## Hızlı başlangıç

### Gereksinimler

- Node.js **20+**
- npm 10+
- Expo Go (fiziksel cihaz) **veya** Android emülatör / Android Studio

### Kurulum

```bash
git clone https://github.com/hbozcal/mobil-uygulama-final.git
cd mobil-uygulama-final/app
npm install
npm start
```

QR kodu Expo Go ile okutun veya `a` ile Android’e bağlayın.

İlk açılışta mahalle seçilir; örnek ilanlar sqlite’a seed edilir.

---

## Komutlar

`app/` dizininde:

| Komut | Açıklama |
| --- | --- |
| `npm start` | Expo geliştirme sunucusu |
| `npm run android` | Native Android (prebuild sonrası) |
| `npm run web` | Web önizleme |
| `npm run typecheck` | `tsc --noEmit` |

Play AAB:

```bash
npm i -g eas-cli
eas login
cd app
eas build -p android --profile preview
```

---

## Proje yapısı

```
mobil-uygulama-final/
├── README.md                 ← bu dosya
├── app/                      ← Expo uygulaması (çalıştırılacak kök)
│   ├── app/                  ← Expo Router
│   │   ├── index.tsx         ← açılış / bootstrap
│   │   ├── mahalle-sec.tsx
│   │   ├── ilan/[id].tsx     ← detay
│   │   └── (tabs)/
│   │       ├── index.tsx     ← Mahalle (liste + arama + filtre)
│   │       ├── ilan-ver.tsx
│   │       └── ilanlarim.tsx
│   ├── src/
│   │   ├── components/       ← ListingCard …
│   │   ├── data/             ← mahalle listesi
│   │   ├── hooks/            ← bootstrap
│   │   ├── lib/              ← db, session, photos, firebase stub
│   │   ├── repository/       ← listingsRepo
│   │   ├── theme.ts
│   │   └── types.ts
│   ├── eas.json
│   ├── app.json
│   └── package.json
├── design/                   ← HTML prototip, Figma notları, PNG
├── docs/                     ← raporlar, AI günlüğü, Play notları, kanıt
│   ├── kanit/                ← Hafta 3 ekran görüntüleri
│   ├── play-eas-notlari.md
│   └── ai-gunlugu.md
└── secrets/                  ← keystore (Git’e girmez)
```

---

## Mimari

```
┌─────────────────────────────────────────────┐
│  UI — Expo Router (Stack + Tabs)            │
└─────────────────────┬───────────────────────┘
                      │
┌─────────────────────▼───────────────────────┐
│  Hooks — useAppBootstrap, session           │
└─────────────────────┬───────────────────────┘
                      │
┌─────────────────────▼───────────────────────┐
│  Repository — listingsRepo                  │
│    publish · list · draft · flush           │
└───────────────┬───────────────┬─────────────┘
                │               │
        ┌───────▼──────┐ ┌──────▼──────────────┐
        │ expo-sqlite  │ │ Firebase (opsiyonel)│
        │ listings     │ │ config = null → kapalı
        │ drafts       │ └─────────────────────┘
        │ meta/session │
        └──────────────┘
```

**Neden sqlite?** Raporda “Room” geçse de Expo’da Room yok; `expo-sqlite` drafts + yerel cache için aynı rolü görür. Firebase bağlanınca repository remote yazımı açılır; yapılandırma yokken uygulama demo lokalde çalışır.

---

## Veri modeli

### `listings`

| Alan | Tip | Not |
| --- | --- | --- |
| id | TEXT PK | |
| type | TEXT | `need` \| `offer` |
| title / description | TEXT | |
| status | TEXT | `open` \| `closed` |
| authorId / authorName | TEXT | demo uid |
| mahalleId | TEXT | filtre anahtarı |
| imageUri | TEXT? | kalıcı yerel kopya |
| createdAt | INTEGER | epoch ms |

### `drafts` (offline)

| Alan | Tip | Not |
| --- | --- | --- |
| localId | TEXT PK | |
| type, title, description | TEXT | |
| photoLocalUri | TEXT? | |
| pendingPublish | INTEGER | `1` = yayın bekliyor |
| updatedAt | INTEGER | |

### `meta`

Oturum JSON (`session_v1`): `uid`, `displayName`, `mahalleId`.

---

## Kişisel kısıt

Atanan kısıt: **kamera + offline taslak**.

1. İlan formunda Kamera / Galeri  
2. Ağ yoksa `pendingPublish = 1` ile sqlite’a yaz  
3. Bağlantı gelince `flushPendingDrafts` ile yayınla  

Kanıt görselleri: `docs/kanit/hafta3-03-ilan-foto.png`, `hafta3-04-offline.png`.

---

## Play Console / EAS

| Adım | Durum |
| --- | --- |
| `android.package` = `com.hbozcal.komsukapisi` | Hazır |
| `eas.json` preview → AAB | Hazır |
| Upload keystore + SHA1/SHA256 | `docs/play-eas-notlari.md` · dosya `secrets/` (Git dışı) |
| EAS cloud AAB | `eas login` gerekir |
| Play iç test SS | AAB sonrası |

```bash
cd app
eas build -p android --profile preview
# Play Console → Testing → Internal testing → AAB yükle
```

Yerel `gradlew bundleRelease` bu Windows ortamında uzun yol / CMake hatalarına takıldı; önerilen yol **EAS cloud**.

---

## Dokümantasyon

| Belge | İçerik |
| --- | --- |
| [docs/hafta-1-rapor.md](docs/hafta-1-rapor.md) · [PDF](docs/Hafta-1-Rapor.pdf) | Problem, persona, fikir tablosu, kısıt planı |
| [docs/hafta-2-rapor.md](docs/hafta-2-rapor.md) · [PDF](docs/Hafta-2-Rapor.pdf) | Wireframe, mimari, rakip, açılış |
| [docs/hafta-3-rapor.md](docs/hafta-3-rapor.md) | Çekirdek özellik + kısıt kanıt checklist |
| [docs/ai-gunlugu.md](docs/ai-gunlugu.md) | AI günlük tablosu (eski satırlar silinmez) |
| [docs/hci-shneiderman.md](docs/hci-shneiderman.md) | Shneiderman kuralları |
| [docs/ajan-tartisma-hafta3.md](docs/ajan-tartisma-hafta3.md) | Hafta 3 ajan uzlaşısı |
| [docs/play-eas-notlari.md](docs/play-eas-notlari.md) | İmza + Play adımları |
| [docs/kanit/](docs/kanit/) | Ekran kanıt PNG / demo HTML |
| [design/](design/) | HTML prototip + Figma |

Kılavuz: [docs/Final_Projesi_Ogrenci_Kilavuzu.pdf](docs/Final_Projesi_Ogrenci_Kilavuzu.pdf)

---

## Yol haritası

| Hafta | Hedef | Durum |
| --- | --- | --- |
| 1 | Problem, persona, kağıt, Git | Tamam |
| 2 | HCI, mimari, Figma, açılış | Tamam |
| 3 | Çekirdek özellik 1 + kısıt + Play yolu | Kod/kanıt tamam · **AAB/Play SS açık** |
| 4 | Çekirdek özellik 2 + AI kod sorgulama | Planlı |
| 5 | Test planı, mağaza sayfası, ASO | Planlı |
| 6 | Kod donması, final paket, savunma | Planlı |

---

## Katkı / akademik not

Bu depo **ders final projesi**dir.

- AI kullanımı serbesttir; her kullanım [AI günlüğüne](docs/ai-gunlugu.md) yazılır.
- Anlamadığınız kod teslim edilmez.
- Keystore / şifre **asla** commit edilmez (`secrets/`, `*.keystore`).
- Başkasının APK veya kaynak kodunu kaynaksız kullanmak akademik dürüstlük ihlalidir.

---

**KomşuKapısı** · Mahallede ihtiyaç ve teklif, WhatsApp’ta kaybolmadan.
