# KomşuKapısı

**Mahalle yardımlaşmasını sohbet kaosundan çıkarıp durumlu, numarası gizli ilanlara taşıyan Android mobil uygulama.**

WhatsApp / Telegram mahalle gruplarında “matkap lazım”, “merdiven var” mesajları kaybolur; kim yanıt verdi, iş bitti mi belli olmaz; telefon numaraları açık yazılır. KomşuKapısı ihtiyacı ve teklifi **ayrı ilan** olarak mahalle akışında tutar, **telefon numarasını formda göstermez**, tamamlanınca ilanı kapatır ve çevrimdışında taslak saklar.

| Alan | Değer |
| --- | --- |
| Öğrenci | Harun Bozçal · **231903017** |
| Ders | Mobil Uygulama Geliştirme — Final (6 hafta) |
| Uygulama adı | KomşuKapısı |
| Paket | `com.hbozcal.komsukapisi` |
| Platform | Android (öncelik) · Expo SDK 58 · Expo Go / emülatör |
| Dil | TypeScript · React Native 0.88 · React 19 |
| Navigasyon | Expo Router (Stack + Tabs) |
| Yerel veri | `expo-sqlite` (Room karşılığı) |
| Depo | [github.com/hbozcal/mobil-uygulama-final](https://github.com/hbozcal/mobil-uygulama-final) |
| Figma | [HCI Premium — 6 ekran + prototip](https://www.figma.com/design/5S1tVJ48VMAsR8FPHgC5ZG/Untitled) |
| Sürüm | `1.0.0` (ders prototipi) |
| Durum | Hafta 5 teslim seti · **Kapalı test Alpha Etkin (1.0.1)** · ≥12 opt-in · 14 gün takip |

---

## İçindekiler

1. [Özet](#özet)
2. [Problem ve değer önerisi](#problem-ve-değer-önerisi)
3. [Özellikler](#özellikler)
4. [Ekranlar ve kullanıcı akışı](#ekranlar-ve-kullanıcı-akışı)
5. [Teknoloji yığını](#teknoloji-yığını)
6. [Tasarım sistemi](#tasarım-sistemi)
7. [Hızlı başlangıç](#hızlı-başlangıç)
8. [Komutlar](#komutlar)
9. [Proje yapısı](#proje-yapısı)
10. [Mimari](#mimari)
11. [Veri modeli](#veri-modeli)
12. [Oturum ve mahalle](#oturum-ve-mahalle)
13. [Kişisel kısıt (kamera + offline)](#kişisel-kısıt-kamera--offline)
14. [Play Console / EAS](#play-console--eas)
15. [Test ve kalite](#test-ve-kalite)
16. [Dokümantasyon haritası](#dokümantasyon-haritası)
17. [Haftalık yol haritası](#haftalık-yol-haritası)
18. [Bilinen sınırlar](#bilinen-sınırlar)
19. [Gizlilik ve güvenlik](#gizlilik-ve-güvenlik)
20. [Akademik not / katkı](#akademik-not--katkı)
21. [Lisans](#lisans)

---

## Özet

KomşuKapısı, **mahalle ölçeğinde ihtiyaç–teklif köprüsü**dür. İkinci el pazarı veya genel “sosyal ağ” değildir; odak:

- İhtiyacı ve teklifi **kart + durum** ile görünür kılmak  
- Telefon numarasını **UI’dan çıkarmak** (HCI / gizlilik)  
- Seçili mahalleye göre ilanları **filtrelemek**  
- Kamera ile fotoğraf + **çevrimdışı taslak** (kişisel kısıt prototipi)  

Uygulama Expo ile yazılmıştır; yerel kalıcılık `expo-sqlite`, navigasyon Expo Router, tipografi Inter, renkler Figma HCI Premium + WCAG AA hedeflidir.

---

## Problem ve değer önerisi

### Bugün ne oluyor?

| | WhatsApp mahalle grubu | KomşuKapısı |
| --- | --- | --- |
| İhtiyaç görünürlüğü | Sohbet içinde kaybolur | Mahalle listesinde kart |
| Durum | Yok | Açık / tamamlandı |
| Telefon | Genelde açık yazılır | Formda ve detayda yok |
| Filtre / arama | Yok | Tür filtresi + metin arama |
| Offline | Mesaj gitmez / kuyruk belirsiz | Taslak sqlite’a yazılır, sonra flush |
| Tamamlama | “Alındı” mesajı kaybolur | İlan kapatılır |

### Tek cümlelik fark

Nextdoor / Sahibinden klonu değil; **yakın mahallede durumlu yardımlaşma ilanı**, numarası gizli, WhatsApp’ta kaybolmayan.

### Persona (özet)

Mahallede yaşayan, gruba yazmaktan çekinen veya mesajın kaybolmasından bıkan komşu: “Bugün matkap lazım” → mahallede kart → yanıt yüz yüze / kapı notu; telefon uygulama içinde zorunlu değil.

Ayrıntı: [docs/hafta-1-rapor.md](docs/hafta-1-rapor.md).

---

## Özellikler

### Çekirdek (Hafta 3)

| Özellik | Açıklama |
| --- | --- |
| Mahalle seçimi | Konum kapalı varsayılan; listeden bağlanır |
| Mahalle akışı | Yalnız seçili mahallenin açık ilanları |
| İlan oluşturma | **İhtiyaç** (turuncu) / **Teklif** (yeşil) |
| İlanlarım | Kendi ilanlar + “Tamamlandı olarak işaretle” |
| İlan detayı | Tam metin, foto, güven ipucu; numara yok |
| Arama | Başlık / açıklama / yazar adına göre |
| Tür filtresi | Tümü · İhtiyaç · Teklif (+ sayaç) |
| Seed | İlk açılışta örnek ilanlar (demo) |

### Güven ve HCI

- Telefon alanı **yok** (form + detay notu)  
- Tür renkleri **sabit** (ihtiyaç ↔ teklif yer değiştirmez)  
- Mikro metinler Türkçe, suçlamayan  
- Shneiderman / ISO 9241-110 eşlemesi: tutarlılık, hata toleransı, kullanıcı kontrolü  

Belgeler: [docs/hci-shneiderman.md](docs/hci-shneiderman.md) · [design/DESIGN-SYSTEM.md](design/DESIGN-SYSTEM.md)

### Kişisel kısıt (prototip)

- Kamera / galeri ile opsiyonel ilan fotoğrafı (`expo-image-picker` + kalıcı kopya)  
- Çevrimdışında `pendingPublish = 1` taslak  
- Ağ gelince `flushPendingDrafts` (Mahalle / İlanlarım / bootstrap)

### Altyapı

- Expo Router sekmeleri (Mahalle · İlan ver · İlanlarım)  
- `expo-sqlite` tabloları: `listings`, `drafts`, `responses`, `outbox`, `meta`  
- İlan durumu Açık → Yanıtlandı → Tamamlandı; outbox + merge senkron (cihazlar arası)  
- Firebase stub (config yoksa AsyncStorage mahalle snapshot demosu)  
- EAS `preview` profili → Android App Bundle (AAB)  
- Inter font + token tabanlı UI bileşenleri (`ui.tsx`)

---

## Ekranlar ve kullanıcı akışı

| # | Ekran | Rota | Ne işe yarar |
| --- | --- | --- | --- |
| 1 | Açılış | `app/index.tsx` | Marka, özellik özeti, demo oturum, CTA |
| 2 | Mahalle seç | `mahalle-sec` | Mahalle bağlama |
| 3 | Mahalle | `(tabs)/index` | Liste, arama, filtre, senkron notu |
| 4 | İlan ver | `(tabs)/ilan-ver` | Form, tür, foto, offline banner |
| 5 | İlanlarım | `(tabs)/ilanlarim` | Kendi ilanlar, bekleyen taslak, gizlilik notu |
| 6 | İlan detayı | `ilan/[id]` | Yanıtla / kabul, durum, yanıt listesi, canlı sync |

<p align="center">
  <img src="docs/kanit/hafta3-01-acilis.png" width="150" alt="Açılış" />
  <img src="docs/kanit/hafta3-02-mahalle.png" width="150" alt="Mahalle" />
  <img src="docs/kanit/hafta3-03-ilan-foto.png" width="150" alt="İlan ver" />
  <img src="docs/kanit/hafta3-04-offline.png" width="150" alt="Offline" />
  <img src="docs/kanit/hafta3-05-ilanlarim.png" width="150" alt="İlanlarım" />
</p>

### Akış diyagramı

```
Açılış (bootstrap + session)
    │
    ├─ mahalleId yok ──► Mahalle seç ──┐
    │                                   │
    └─ mahalleId var ───────────────────┤
                                        ▼
                    ┌──────── Tabs (fade) ────────┐
                    │  Mahalle ⇄ İlan ver ⇄ İlanlarım │
                    └────────────┬────────────────┘
                                 │ kart dokunuşu
                                 ▼
                           İlan detayı
                     (slide_from_right)
```

### Demo mahalleler

| id | Ad | Şehir |
| --- | --- | --- |
| `yesiltepe` | Yeşiltepe | İstanbul |
| `cicek` | Çiçek Mahallesi | Ankara |
| `sahil` | Sahil Sitesi | İzmir |

### Figma

- Dosya: [KomsuKapisi — HCI Premium](https://www.figma.com/design/5S1tVJ48VMAsR8FPHgC5ZG/Untitled)  
- Frame’ler: 01 Açılış · 02 Mahalle · 03 İlan yaz · 04 Detay · 05 Mesaj · 06 İlanlarım  
- Share → *Anyone with the link can view* · **Play** = Prototype  
- Notlar: [design/FIGMA.md](design/FIGMA.md)

> Not: Figma’daki “Mesaj” ekranı HCI prototipidir; uygulama kodunda mesajlaşma henüz çekirdek özellik 2 kapsamında değildir.

---

## Teknoloji yığını

### Dil tercihi (neden TypeScript + Expo?)

**TypeScript + Expo (React Native)** seçildi; saf Kotlin/Compose veya Flutter tercih edilmedi.

| Gerekçe | Açıklama |
| --- | --- |
| Tip güvenliği | `Listing` / `Draft` / `Session` derleme anında kontrol |
| Expo SDK 58 | Kamera, ağ, sqlite, Router tek dilde |
| 6 haftalık MVP | Native Kotlin’e göre ekran + Play yolu daha hızlı |
| Room karşılığı | `expo-sqlite` drafts + yerel cache |
| UI dili | Türkçe — mahalle kullanıcısı / HCI mikro metin |

Ayrıntılı gerekçe: [docs/hafta-3-rapor.md](docs/hafta-3-rapor.md) §2 · PDF: [docs/Hafta-3-Rapor.pdf](docs/Hafta-3-Rapor.pdf)

| Katman | Seçim | Gerekçe |
| --- | --- | --- |
| Runtime | Expo SDK **58** | Ders Android odaklı; hızlı iterasyon |
| Dil | **TypeScript** | Tip güvenliği, Expo uyumu |
| UI | React Native | Tek kod tabanı, hızlı prototip |
| Routing | `expo-router` | Dosya tabanlı Stack/Tabs |
| Yerel DB | `expo-sqlite` | Room benzeri yerel kalıcılık |
| Ağ | `expo-network` | Online/offline karar |
| Medya | `expo-image-picker` + `expo-file-system` | Kamera/galeri + kalıcı foto |
| Font | `@expo-google-fonts/inter` + `expo-font` | Figma ile uyum |
| Oturum meta | AsyncStorage / sqlite `meta` | Demo session |
| Build | EAS Build (`preview` → AAB) | Play iç test yolu |
| Uzak (opsiyonel) | Firebase stub | Config yoksa kapalı; lokal demo |

Bağımlılık listesi: [`app/package.json`](app/package.json).

---

## Tasarım sistemi

Kaynaklar: Figma HCI Premium · 21st.dev (tab / chip desenleri) · **WCAG 2.2 AA** · **Material 3** (48dp) · **ISO 9241-110**.

### Renk teorisi

Analog yeşil zemin (mahalle / güven) + tamamlayıcı toprak turuncusu (ihtiyaç / aksiyon).

| Rol | Token | Hex |
| --- | --- | --- |
| Canvas | `canvas` | `#E8EEE6` |
| Soft | `soft` | `#F3F6F2` |
| Ink / CTA | `ink` | `#1C2B24` |
| Gövde metin (AA) | `muted` | `#3F5249` |
| Caption | `mutedSoft` | `#5C6D64` |
| İhtiyaç | `need` | `#C45C26` |
| Teklif | `offer` | `#2F6F5E` |
| Çizgi | `line` | `#C9D4CC` |

Kod: [`app/src/theme.ts`](app/src/theme.ts) · Belge: [`design/DESIGN-SYSTEM.md`](design/DESIGN-SYSTEM.md)

### Tipografi ve hareket

- **Inter** 400 / 600 / 700  
- Ölçek: display 28 · title 22 · headline 17 · body 15 · label 12 · caption 13  
- Dokunma hedefi ≥ **48dp**  
- Geçişler: fade (splash/tabs) · `slide_from_right` (detay) · `slide_from_bottom` (mahalle seç)  
- Tab aktif göstergesi: üst çizgi (Figma + 21st)

### Bileşenler

`app/src/components/ui.tsx`: `AppText`, `PrimaryButton`, `SecondaryButton`, `FilterChip`, `Field`, `Surface`  
`ListingCard`: tür şeridi + rozet + erişilebilir etiket

---

## Hızlı başlangıç

### Gereksinimler

- **Node.js 20+** (önerilen LTS)  
- npm 10+  
- Git  
- **Expo Go** (fiziksel cihaz) **veya** Android Studio emülatör  
- (Play AAB için) Expo hesabı + `eas-cli`

### Kurulum

```bash
git clone https://github.com/hbozcal/mobil-uygulama-final.git
cd mobil-uygulama-final/app
npm install
npm start
```

1. QR kodu Expo Go ile okutun **veya** terminalde `a` ile Android’e bağlayın.  
2. İlk açılışta mahalle seçin (ör. Yeşiltepe).  
3. Örnek ilanlar sqlite’a seed edilir; Mahalle sekmesinde görünür.

### Monorepo notu

Çalıştırılacak kök **`app/`** dizinidir. Depo kökünde yalnızca belgeler, `design/` ve `docs/` vardır.

---

## Komutlar

`app/` içinde:

| Komut | Açıklama |
| --- | --- |
| `npm start` | Expo geliştirme sunucusu (Metro) |
| `npm run android` | Native Android (`expo run:android`, prebuild sonrası) |
| `npm run ios` | iOS (macOS + Xcode gerekir) |
| `npm run web` | Web önizleme |
| `npm run typecheck` | `tsc --noEmit` |

### Play AAB (önerilen)

```bash
npm i -g eas-cli
eas login
cd app
eas build -p android --profile preview
```

Profil: [`app/eas.json`](app/eas.json) → `preview.android.buildType = app-bundle`.

---

## Proje yapısı

```
mobil-uygulama-final/
├── README.md                      ← bu dosya
├── app/                           ← Expo uygulaması (çalıştırılacak kök)
│   ├── app/                       ← Expo Router (dosya = rota)
│   │   ├── _layout.tsx            ← font yükleme + Stack geçişleri
│   │   ├── index.tsx              ← açılış / bootstrap kapısı
│   │   ├── mahalle-sec.tsx
│   │   ├── ilan/[id].tsx          ← detay
│   │   └── (tabs)/
│   │       ├── _layout.tsx        ← tab bar + aktif çizgi
│   │       ├── index.tsx          ← Mahalle (liste + arama + filtre)
│   │       ├── ilan-ver.tsx
│   │       └── ilanlarim.tsx
│   ├── src/
│   │   ├── components/
│   │   │   ├── ListingCard.tsx
│   │   │   └── ui.tsx             ← tasarım sistemi primitives
│   │   ├── data/neighborhoods.ts
│   │   ├── hooks/useAppBootstrap.ts
│   │   ├── lib/                   ← db, session, photos, firebase stub
│   │   ├── repository/listingsRepo.ts
│   │   ├── theme.ts
│   │   └── types.ts
│   ├── assets/
│   ├── eas.json
│   ├── app.json
│   └── package.json
├── design/
│   ├── DESIGN-SYSTEM.md
│   ├── FIGMA.md
│   ├── prototype.html / figma-screens/
│   └── README.md
├── docs/
│   ├── hafta-1|2|3-rapor.md (+ PDF’ler)
│   ├── ai-gunlugu.md
│   ├── play-eas-notlari.md
│   ├── hci-shneiderman.md
│   ├── ajan-tartisma*.md
│   ├── kanit/                     ← Hafta 3 PNG / board
│   └── Final_Projesi_Ogrenci_Kilavuzu.pdf
└── secrets/                       ← keystore (Git’e girmez)
```

---

## Mimari

```
┌──────────────────────────────────────────────┐
│  UI — Expo Router (Stack + Tabs)             │
│  theme.ts · ui.tsx · ListingCard             │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│  Hooks — useAppBootstrap · getSession        │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│  Repository — listingsRepo                   │
│  publish · list · filter · draft · flush     │
│  closeListing · seedIfEmpty · getById        │
└────────────┬───────────────────┬─────────────┘
             │                   │
     ┌───────▼────────┐   ┌──────▼───────────────┐
     │  expo-sqlite   │   │ Firebase stub        │
     │  listings      │   │ (config = null → kapalı)
     │  drafts        │   └──────────────────────┘
     │  meta/session  │
     └────────────────┘
```

**Neden sqlite?** Öğrenci kılavuzunda “Room” geçse de Expo ekosisteminde Room yoktur; `expo-sqlite` drafts + yerel cache için aynı rolü görür. Firebase bağlanınca repository remote yazımı açılabilir; yapılandırma yokken uygulama **tamamen lokal demoda** çalışır.

Ayrıntı: [docs/mimari-diyagram.md](docs/mimari-diyagram.md) · [docs/ajan-tartisma-hafta3.md](docs/ajan-tartisma-hafta3.md).

---

## Veri modeli

Tipler: [`app/src/types.ts`](app/src/types.ts).

### `listings`

| Alan | Tip | Not |
| --- | --- | --- |
| `id` | TEXT PK | |
| `type` | TEXT | `need` \| `offer` |
| `title` / `description` | TEXT | Başlık zorunlu |
| `status` | TEXT | `open` \| `responded` \| `completed` (monoton) |
| `authorId` / `authorName` | TEXT | Demo oturum |
| `mahalleId` | TEXT | Filtre anahtarı |
| `imageUri` | TEXT? | Kalıcı yerel dosya URI |
| `createdAt` / `updatedAt` | INTEGER | Epoch ms; çakışmada `updatedAt` |

### `responses` / `outbox`

Yanıtlar (`reply` \| `accept` \| `complete`) ve çevrimdışı işlem kuyruğu. Birleştirme: durum max rank, yanıtlar id birleşimi — ayrıntı [docs/kisit-realtime-sync.md](docs/kisit-realtime-sync.md).

### `drafts` (offline)

| Alan | Tip | Not |
| --- | --- | --- |
| `localId` | TEXT PK | |
| `type`, `title`, `description` | TEXT | |
| `photoLocalUri` | TEXT? | |
| `pendingPublish` | INTEGER | `1` = yayın kuyruğu |
| `updatedAt` | INTEGER | |

### `meta`

Oturum JSON anahtarı `session_v1`: `uid`, `displayName`, `mahalleId`.

### Repository API (özet)

`listOpenByMahalle` · `listByAuthor` · `getListingById` · `filterListings` · `publishListing` · `respondToListing` · `completeListing` / `closeListing` · `saveDraft` / `flushPendingDrafts` · `syncMahalle` / `startMahalleRealtime` · `seedIfEmpty`

---

## Oturum ve mahalle

1. `useAppBootstrap` sqlite’ı açar, demo session üretir / okur.  
2. `mahalleId` yoksa → `/mahalle-sec`.  
3. Mahalle seçilince session güncellenir, seed çalışır, tabs’a geçilir.  
4. “Değiştir” ile mahalle yeniden seçilebilir; liste yeniden seed/filtre edilir.

Demo kimlik Firebase Auth değildir; ders prototipi için yerel `uid` / `displayName` yeterlidir.

---

## Kişisel kısıt (kamera + offline)

Atanan kişisel kısıt: **kamera + offline taslak**.

### Kamera / galeri

1. İlan ver → **Kamera** veya **Galeri**  
2. İzin metinleri `app.json` + `expo-image-picker` plugin  
3. Seçilen görüntü `persistPhoto` ile uygulama dizinine kopyalanır  

Kanıt: `docs/kanit/hafta3-03-ilan-foto.png`

### Offline yayın

1. `expo-network` ile bağlantı kontrolü  
2. Offline ise `saveDraft({ pendingPublish: 1 })` + kullanıcıya banner/toast  
3. Online olunca Mahalle / İlanlarım / bootstrap → `flushPendingDrafts`  

Kanıt: `docs/kanit/hafta3-04-offline.png`, `hafta3-05-ilanlarim.png`

---

## Play Console / EAS

| Adım | Durum |
| --- | --- |
| `android.package` = `com.hbozcal.komsukapisi` | Hazır |
| `eas.json` preview → AAB | Hazır |
| Upload keystore + SHA1/SHA256 | [docs/play-eas-notlari.md](docs/play-eas-notlari.md) · dosya `secrets/` |
| EAS cloud AAB | `eas login` gerekir |
| Play iç test ekran görüntüsü | AAB sonrası |

```bash
cd app
eas build -p android --profile preview
# Play Console → Testing → Internal testing → AAB yükle
```

**Keystore (özet):** alias `komsukapisi` · PKCS12 · fingerprint’ler `docs/play-eas-notlari.md` içinde. Dosya **Git’e girmez**.

Yerel `gradlew bundleRelease` bu Windows ortamında uzun yol / NDK / CMake hatalarına takıldı; önerilen yol **EAS cloud**.

---

## Test ve kalite

| Kontrol | Nasıl |
| --- | --- |
| Tip güvenliği | `cd app && npm run typecheck` |
| Manuel smoke | Açılış → mahalle → ilan ver → liste → detay → tamamla |
| Offline | Uçak modu → yayınla → taslak → online → Mahalle yenile |
| Kamera | İzin ver → foto ekle → yayınla |
| Erişilebilirlik | 48dp hedefler, label/role, tür kontrastı |

Vitest birim paketi: `cd app && npm test` (**25** test). Manuel senaryolar: `docs/hafta-5-test-plan.md`.

---

## Dokümantasyon haritası

| Belge | İçerik |
| --- | --- |
| [docs/Hafta-1-2-3-4-Birlesik-Rapor.pdf](docs/Hafta-1-2-3-4-Birlesik-Rapor.pdf) | **Hocaya tek dosya:** Hafta 1–4 birleşik PDF (kapak + 4 rapor) |
| [docs/hafta-1-2-3-4-birlesik-rapor.md](docs/hafta-1-2-3-4-birlesik-rapor.md) | Hafta 1–4 birleşik rapor özeti (markdown) |
| [docs/Hafta-1-2-3-Birlesik-Rapor.pdf](docs/Hafta-1-2-3-Birlesik-Rapor.pdf) | Hafta 1–3 birleşik PDF (eski paket) |
| [docs/hafta-1-2-3-birlesik-rapor.md](docs/hafta-1-2-3-birlesik-rapor.md) | Hafta 1–3 birleşik özet |
| [docs/hafta-1-rapor.md](docs/hafta-1-rapor.md) · [PDF](docs/Hafta-1-Rapor.pdf) | Problem, persona, fikir tablosu, kısıt planı |
| [docs/hafta-2-rapor.md](docs/hafta-2-rapor.md) · [PDF](docs/Hafta-2-Rapor.pdf) | Wireframe, mimari, rakip, açılış |
| [docs/hafta-3-rapor.md](docs/hafta-3-rapor.md) · [PDF](docs/Hafta-3-Rapor.pdf) | Çekirdek + kısıt + dil tercihi + Play/imza |
| [docs/hafta-4-rapor.md](docs/hafta-4-rapor.md) · [PDF](docs/Hafta-4-Rapor.pdf) | Çekirdek 2 + AI sorgulama + kapalı test Alpha |
| [docs/hafta-5-rapor.md](docs/hafta-5-rapor.md) | Test planı, hata listesi, mağaza, ASO, tanıtım (T1–T5) |
| [docs/ai-gunlugu.md](docs/ai-gunlugu.md) | AI günlük tablosu (eski satırlar silinmez) |
| [docs/hci-shneiderman.md](docs/hci-shneiderman.md) | Shneiderman 8 kural eşlemesi |
| [docs/ajan-tartisma.md](docs/ajan-tartisma.md) · [hafta3](docs/ajan-tartisma-hafta3.md) | Ajan uzlaşı notları |
| [docs/play-eas-notlari.md](docs/play-eas-notlari.md) | İmza, fingerprint, Play adımları |
| [docs/mimari-diyagram.md](docs/mimari-diyagram.md) | Mimari çizim |
| [docs/kagit-cizim.md](docs/kagit-cizim.md) | Kağıt prototip notu |
| [docs/kanit/](docs/kanit/) | Hafta 3 ekran / board PNG |
| [design/DESIGN-SYSTEM.md](design/DESIGN-SYSTEM.md) | Renk, tipografi, a11y, ISO |
| [design/FIGMA.md](design/FIGMA.md) | Hocaya Figma linki |
| [docs/Final_Projesi_Ogrenci_Kilavuzu.pdf](docs/Final_Projesi_Ogrenci_Kilavuzu.pdf) | Ders kılavuzu |

---

## Haftalık yol haritası

| Hafta | Hedef | Durum |
| --- | --- | --- |
| 1 | Problem, persona, kağıt, Git | Tamam |
| 2 | HCI, mimari, Figma, açılış | Tamam |
| 3 | Çekirdek özellik 1 + kısıt + Play yolu + UI DS | Tamam |
| 4 | Çekirdek özellik 2 + AI kod sorgulama + kapalı test | Tamam · **Alpha 1.0.1 Etkin** · opt-in/14g açık |
| 5 | Test planı, hata listesi, mağaza, ASO, tanıtım | **Tamam** · `docs/hafta-5-rapor.md` |
| 6 | Kod donması, final paket, savunma | Planlı |

---

## Bilinen sınırlar

- Ayrı sohbet odası yok; yanıt ilan detayında (çekirdek 2 ürün kararı).  
- Cihazlar arası sync: `backend/` HTTP hub (`docs/backend-sync.md`).  
- Konum servisi kapalı varsayılan; mahalle manuel seçilir.  
- Play kapalı test Alpha **Etkin (1.0.1)**; üretim için ≥12 opt-in × 14 gün.  
- Windows’ta yerel release bundle kırılgan; AAB CI / EAS tercih edilir.  
- iOS hedefi yapılandırılmış (`bundleIdentifier`) ama ders odağı Android.

---

## Gizlilik ve güvenlik

- İlan formunda **telefon alanı yok**; detayda da gösterilmez.  
- Hassas konum varsayılan kapalı (İlanlarım gizlilik notu).  
- Keystore / şifreler yalnızca `secrets/` — `.gitignore` ile dışarıda.  
- Kamera ve galeri izinleri yalnızca ilan fotoğrafı için istenir.  
- Commit’e `.env`, keystore, API anahtarı **konmaz**.

---

## Akademik not / katkı

Bu depo **Mobil Uygulama Geliştirme final projesi**dir.

- AI kullanımı serbesttir; her kullanım [AI günlüğüne](docs/ai-gunlugu.md) yazılır (≥6 satır / hafta kuralı).  
- Anlamadığınız kod teslim edilmez.  
- Haftalık ≥3 anlamlı commit beklenir.  
- Başkasının APK veya kaynak kodunu kaynaksız kullanmak akademik dürüstlük ihlalidir.  
- Hook’ların eklediği `Co-authored-by: Cursor` trailer’ları proje kuralına göre temizlenir.

Öğrenci kılavuzu: [docs/Final_Projesi_Ogrenci_Kilavuzu.pdf](docs/Final_Projesi_Ogrenci_Kilavuzu.pdf).

---

## Lisans

Ders projesi — eğitim amaçlı. Ticari lisans tanımlanmamıştır. Kaynak göstererek alıntı / inceleme serbesttir; keystore ve gizli dosyalar paylaşılmaz.

---

**KomşuKapısı** · Mahallede ihtiyaç ve teklif, WhatsApp’ta kaybolmadan.  
Harun Bozçal · 231903017 · 2026
