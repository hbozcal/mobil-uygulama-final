# KomşuKapısı

Mahalle WhatsApp gruplarında kaybolan ihtiyaç ve teklifleri, durumlu ilanlara çeviren mobil uygulama.

> **Problem:** “Matkap lazım” mesajı sohbet akışında kaybolur, numara herkese görünür.  
> **Çözüm:** Seçili mahallede ihtiyaç / teklif ilanları · telefon yok · tamamlanınca kapanır.

| | |
| --- | --- |
| **Öğrenci** | Harun Bozçal · 231903017 |
| **Stack** | Expo SDK 58 · Expo Router · TypeScript · expo-sqlite |
| **Paket** | `com.hbozcal.komsukapisi` |
| **Depo** | https://github.com/hbozcal/mobil-uygulama-final |

---

## Özellikler

- **Mahalle akışı** — yalnız seçili mahallenin açık ilanları
- **İlan ver** — ihtiyaç / teklif, opsiyonel fotoğraf
- **İlanlarım** — kendi ilanların + tamamlandı işareti
- **Arama & filtre** — tümü / ihtiyaç / teklif + metin arama
- **İlan detayı** — telefon alanı yok (HCI)
- **Kişisel kısıt** — kamera/galeri + çevrimdışı taslak (`pendingPublish` → otomatik flush)
- **Demo oturum** — Firebase yapılandırması yoksa tamamen lokal sqlite

---

## Hızlı başlangıç

```bash
git clone https://github.com/hbozcal/mobil-uygulama-final.git
cd mobil-uygulama-final/app
npm install
npm start
```

| Komut | Açıklama |
| --- | --- |
| `npm start` | Expo geliştirme sunucusu |
| `npm run android` | Android’e aç |
| `npm run typecheck` | TypeScript kontrolü |

**Gereksinimler:** Node 20+, Expo Go (cihaz) veya emülatör.

---

## Proje yapısı

```
mobil-uygulama-final/
├── app/                 # Expo uygulaması
│   ├── app/             # Expo Router ekranları
│   │   ├── (tabs)/      # Mahalle · İlan ver · İlanlarım
│   │   ├── ilan/[id]    # İlan detayı
│   │   └── mahalle-sec  # Mahalle seçimi
│   ├── src/             # theme, db, session, repository, UI
│   ├── eas.json         # AAB / iç test profili
│   └── package.json
├── design/              # HCI prototip + Figma notları
├── docs/                # Haftalık raporlar, AI günlüğü, Play notları, kanıt
└── secrets/             # Keystore (Git dışı)
```

---

## Mimari

```
UI (Expo Router)
  → hooks (bootstrap / session)
    → Repository (listingsRepo)
      → expo-sqlite   (listings · drafts · meta)
      → Firebase      (opsiyonel stub — config null iken kapalı)
```

Offline taslaklar `drafts.pendingPublish = 1` ile tutulur; ağ gelince Mahalle / İlanlarım / açılışta `flushPendingDrafts` yayınlar.

---

## Ekran akışı

```
Açılış → Mahalle seç → [Mahalle | İlan ver | İlanlarım]
                              ↓
                         İlan detayı
```

Figma prototip: https://www.figma.com/design/5S1tVJ48VMAsR8FPHgC5ZG/Untitled  
*(Anyone with the link can view · Play = Prototype)*

---

## Play / imza

```bash
cd app
eas login
eas build -p android --profile preview
```

Ayrıntı ve keystore fingerprint: [`docs/play-eas-notlari.md`](docs/play-eas-notlari.md)

---

## Dokümantasyon

| Dosya | İçerik |
| --- | --- |
| [`docs/hafta-1-rapor.md`](docs/hafta-1-rapor.md) | Problem, persona, kısıt planı |
| [`docs/hafta-2-rapor.md`](docs/hafta-2-rapor.md) | HCI, mimari, wireframe |
| [`docs/hafta-3-rapor.md`](docs/hafta-3-rapor.md) | Çekirdek özellik + kısıt kanıtı |
| [`docs/ai-gunlugu.md`](docs/ai-gunlugu.md) | AI kullanım kaydı |
| [`docs/kanit/`](docs/kanit/) | Hafta 3 ekran kanıtları |
| [`docs/hci-shneiderman.md`](docs/hci-shneiderman.md) | Arayüz kuralları |

---

## Kişisel kısıt

**Kamera + offline taslak.** Fotoğraf opsiyonel; bağlantı yokken ilan sqlite’a yazılır ve sonra otomatik yayınlanır.

---

## Lisans / ders

Mobil Uygulama Geliştirme final projesi · 2026.  
Akademik kullanım; başkasının kodunu kaynaksız kopyalamayın.
