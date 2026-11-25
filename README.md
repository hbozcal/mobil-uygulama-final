# KomşuKapısı

Mahalle sakinlerinin WhatsApp grupları yerine ihtiyaç ve teklif ilanlarını düzenli paylaştığı yardımlaşma uygulaması.

## Problem

Mahalle WhatsApp gruplarında “matkap lazım”, “benim var kullanabilirsiniz” gibi mesajlar akışta kayboluyor. Kim ne istedi, kim ne teklif etti, iş bitti mi belli olmuyor. KomşuKapısı ihtiyacı ve teklifi ayrı ilan türü olarak kaydeder; mahalle akışında aranır, yanıtlanır ve tamamlanınca kapanır.

Hedef kullanıcı: aynı mahalledeki komşular — eşya ödünç almak/vermek, küçük ihtiyaç duyurmak ve güvenli şekilde yanıt vermek isteyenler.

## Depo

https://github.com/hbozcal/mobil-uygulama-final

Öğrenci: Harun Bozçal · No: 231903017

## Hafta 1–2 teslim

| Dosya | İçerik |
| --- | --- |
| `docs/hafta-1-rapor.md` / `Hafta-1-Rapor.pdf` | Problem, persona, fikir tablosu |
| `docs/hafta-2-rapor.md` / `Hafta-2-Rapor.pdf` | Wireframe, rakip, mimari, veri modeli |
| `docs/ai-gunlugu.md` | AI günlüğü |
| `docs/hci-shneiderman.md` | Shneiderman 8 kural sentezi |
| `docs/mimari-diyagram.md` | Mimari notları |
| `design/prototype.html` | Etkileşimli 6 ekran |
| `design/figma-screens/` | HCI ekran PNG yedekleri |
| `design/FIGMA.md` | Figma link + paylaşım |
| `app/` | Expo açılış ekranı |

**Figma (Hafta 2 wireframe kanıtı):** https://www.figma.com/design/5S1tVJ48VMAsR8FPHgC5ZG/Untitled  
Share → Anyone with the link can view · Sayfa: `KomsuKapisi — HCI Premium` · Play ile Prototype

## Mimari (Hafta 2)

UI → ViewModel → Repository → Firebase (Auth + Firestore + Storage) + Room (çevrimdışı önbellek)

## Kişisel kısıt

Eğitmen ataması bekleniyor. Prototip varsayımı: ilan fotoğrafı için kamera + çevrimdışı taslak kaydı.
