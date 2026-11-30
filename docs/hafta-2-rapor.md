# Haftalık Rapor – Hafta 2

| | | | |
| --- | --- | --- | --- |
| Öğrenci | Harun Bozçal | Numara | 231903017 |
| Proje | KomşuKapısı | Tarih | 25.11.2026 |
| Depo | https://github.com/hbozcal/mobil-uygulama-final | | |

PDF: `docs/Hafta-2-Rapor.pdf`

## 1. Hedef

Kodlamaya geçmeden önce ekran akışını, rakip farkını, mimari seçimini ve veri modelini sabitlemek; çalışan açılış ekranı ve Figma prototipi ile Hafta 2 kanıtlarını göstermek.

## 2. Ekran akışı (≥5) — Figma kanıtı

Altı ekran: Açılış → Mahalle akışı → İlan yaz → İlan detay → Mesaj → İlanlarım.  
Alt gezinme: Mahalle · İlan ver · İlanlarım.

**Ana kanıt:** https://www.figma.com/design/5S1tVJ48VMAsR8FPHgC5ZG/Untitled  
Sayfa: `KomsuKapisi — HCI Premium` · Share → Anyone with the link can view.

Yedek: `design/ekran-akisi.png` · `design/figma-screens/` · `design/prototype.html`

## 3. Rakipler ve fark

| Uygulama | Ne yapıyor | Zayıf yön |
| --- | --- | --- |
| Nextdoor | Mahalle sosyal ağı, duyuru | İhtiyaç/teklif birincil değil |
| Naberise | TR komşuluk / etkinlik | Acil “kimde var?” ritmi zayıf |
| Letgo / Sahibinden | İkinci el satış | Ödünç / yardım modeli yok |

**Fark:** KomşuKapısı satış veya sosyal duvar değil; mahalle WhatsApp’ındaki ihtiyaç–teklifi durumlu ilan olarak tutar, telefonu gizler, tamamlanınca kapatır.

## 4. Mimari seçimi

UI → ViewModel → Repository → Firebase (Auth, Firestore, Storage) + Room (çevrimdışı taslak/önbellek).

| Seçenek | Artı | Eksi |
| --- | --- | --- |
| Firebase | Hızlı auth, gerçek zamanlı | Kurallar / maliyet |
| REST (kendi API) | Tam kontrol | Backend süresi |
| Yalnız Room | Offline güçlü | Paylaşım yok |

**Seçim:** Firebase + Room.

## 5. Veri modeli

| Koleksiyon | Alanlar (özet) | Erişim |
| --- | --- | --- |
| users | id, displayName, mahalleId, phonePrivate | sahip |
| neighborhoods | id, name, city | herkes oku |
| listings | type need/offer, title, status, authorId, mahalleId | mahalle |
| responses | listingId, fromUserId, message | taraflar |
| reports | listingId, reason, byUserId | moderasyon |
| drafts (Room) | localId, payloadJson, updatedAt | yalnız cihaz |

Telefon `users.phonePrivate`; ilan/yanıtta görünmez. Tamamlanan: `status=closed`.

## 6. HCI (Shneiderman)

İhtiyaç=turuncu / Teklif=yeşil; 3 sekme; formda telefon yok; “İlanın mahallene düştü” + 10 sn geri al; Bildir ikincil; konum varsayılan kapalı. Ayrıntı: `docs/hci-shneiderman.md`

## 7–8. Prototip, açılış, kanıtlar

Expo splash: `app/` · Kanıt: `docs/acilis-ekrani.png` · AI günlüğü: `docs/ai-gunlugu.md` · Git deposu açık (≥3 commit).

## 9. Gelecek hafta

Çekirdek özellik 1: mahalle akışı + ilan oluşturma; kişisel kısıt prototipi; Play iç test.
