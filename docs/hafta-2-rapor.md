# Haftalık Rapor – Hafta 2

| | | | |
| --- | --- | --- | --- |
| Öğrenci | Harun Bozçal | Numara | 231903017 |
| Proje | KomşuKapısı | Tarih | 24.11.2026 |
| Depo | https://github.com/hbozcal/mobil-uygulama-final | | |

## 1. Hedef

Kodlamadan önce ekran akışı, rakip farkı, mimari seçimi ve veri modelini sabitlemek; açılış ekranını çalışır göstermek.

## 2. Tamamlananlar

- 6 ekran HCI tasarımı + akış (Figma editable frame’ler + Prototype)
- 2+ rakip incelemesi ve fark cümlesi
- Mimari diyagram + 3 seçenek karşılaştırması
- Veri modeli
- Expo açılış ekranı (`app/`)
- HCI / Shneiderman sentezi (`docs/hci-shneiderman.md`)

## Zorunlu kanıtlar

- [x] Ekran akışı / wireframe (≥5) — Figma linki aşağıda
- [x] 2 rakip + fark cümlesi
- [x] Mimari diyagram
- [x] 3 mimari karşılaştırma + gerekçe
- [x] Veri modeli
- [x] Açılış ekranı + commit’ler
- [x] AI günlüğü ≥ 3 yeni satır (Hafta 2)

## Ekran akışı (6 ekran)

**Ana kanıt (hocaya verilecek Figma linki):**  
https://www.figma.com/design/5S1tVJ48VMAsR8FPHgC5ZG/Untitled

- Dosya sayfası: `KomsuKapisi — HCI Premium`
- Frame’ler: `01 Acilis` · `02 Mahalle` · `03 Ilan yaz` · `04 Detay` · `05 Mesaj` · `06 Ilanlarim`
- Prototype: Figma → **Play** (Açılış → Mahalle → Detay / İlan yaz → Mesaj → İlanlarım)
- Paylaşım: Figma **Share** → “Anyone with the link can view” (eğitmen görsün)

```
Açılış → Mahalle akışı ⇄ İlan yaz
              ↓
         İlan detay → Mesaj → İlanlarım
```

| Ekran | Tek iş |
| --- | --- |
| Açılış | Marka + güven sinyali |
| Mahalle akışı | İhtiyaç/teklif kartlarını tara |
| İlan yaz | Tür seç → başlık → kategori → yayın |
| İlan detay | Durum + yanıtla (numara gizli) |
| Mesaj | Kısa düzenleme; spam yok |
| İlanlarım | Tamamla, düzenle, gizlilik |

**Yedek kanıtlar (depo içi)**

- Akış özeti PNG: `design/ekran-akisi.png`
- Tek ekran PNG: `design/figma-screens/`
- HTML prototip: `design/prototype.html`
- HCI kurallar: `docs/hci-shneiderman.md`
- Figma notları: `design/FIGMA.md`

## Rakip incelemesi

| Uygulama | Ne yapıyor | Zayıf yön (mahalle WhatsApp yerine) |
| --- | --- | --- |
| Nextdoor | Mahalle sosyal ağı, duyuru, öneri | Sosyal duvar ağır; ihtiyaç/teklif birincil değil; TR’de zayıf |
| Naberise | TR komşuluk / yardım / etkinlik | Etkinlik ve keşif ağır; acil “kimde var?” ritmini sade karşılamıyor |
| Letgo / Sahibinden | İkinci el satış | Satış odaklı; ödünç / “benim var kullanın” modeli yok |

**Fark cümlesi:** KomşuKapısı satış veya sosyal duvar değil; mahalle WhatsApp grubundaki ihtiyaç–teklifi durumlu ilan olarak tutar, telefonu gizler, tamamlanınca kapatır.

## Mimari diyagram

```
UI (React Native / Expo)
  → ViewModel (ekran durumu)
    → Repository
      → Firebase Auth + Firestore + Storage
      → Room (çevrimdışı taslak ve son akış önbelleği)
```

Ayrıntı: `docs/mimari-diyagram.md`

## Üç mimari karşılaştırma

| | Firebase | REST API (kendi sunucu) | Yalnızca Room / SQLite |
| --- | --- | --- | --- |
| Artı | Hızlı auth, gerçek zamanlı ilan, Storage | Tam kontrol, özel iş kuralları | Offline güçlü, basit |
| Eksi | Maliyet/kurallar dikkat ister | Backend + barındırma zamanı | Komşular arası paylaşım yok |
| Kısıt etkisi | Kamera fotoğrafı Storage’a; offline taslak Room | Offline için yine yerel cache gerekir | Tek başına mahalle ağı olmaz |

**Seçim:** Firebase + Room. Gerekçe: MVP’de mahalle ilanı gerçek zamanlı olmalı; kendi REST’i yazmak 6 haftayı yer. Room, eğitmen offline/kamera kısıtı verirse taslak ve son bakılan akışı tutar.

## Veri modeli

| Koleksiyon / tablo | Alanlar | Kim erişir |
| --- | --- | --- |
| users | id, displayName, mahalleId, phonePrivate, createdAt | sahip + kurallar |
| neighborhoods | id, name, city, approxBounds | herkes oku |
| listings | id, type(need/offer), title, category, status, authorId, mahalleId, photoUrl?, expiresAt | mahalle üyeleri |
| responses | id, listingId, fromUserId, message, createdAt | ilan sahibi + yanıtlayan |
| reports | id, listingId, reason, byUserId | sistem / moderasyon |
| drafts (Room) | localId, payloadJson, updatedAt | yalnızca cihaz |

Telefon numarası `users.phonePrivate`; ilan ve yanıtta görünmez. Tamamlanan ilan `status=closed`.

## Açılış ekranı

`app/` altında Expo; splash’ta KomşuKapısı. Kanıt: `docs/acilis-ekrani.png`.

## AI günlüğü

Hafta 2 satırları `docs/ai-gunlugu.md` içinde.

## Gelecek hafta

Çekirdek özellik 1: mahalle akışı + ilan oluşturma; kişisel kısıt prototipi; Play iç test hazırlığı.
