# KomşuKapısı

Mahalle sakinlerinin WhatsApp grupları yerine ihtiyaç ve teklif ilanlarını düzenli paylaştığı yardımlaşma uygulaması.

## Problem

Mahalle WhatsApp gruplarında “matkap lazım”, “benim var kullanabilirsiniz” gibi mesajlar akışta kayboluyor. Kim ne istedi, kim ne teklif etti, iş bitti mi belli olmuyor. KomşuKapısı ihtiyacı ve teklifi ayrı ilan türü olarak kaydeder; mahalle akışında aranır, yanıtlanır ve tamamlanınca kapanır.

Hedef kullanıcı: aynı mahalledeki komşular — özellikle eşya ödünç almak/vermek, küçük ihtiyaç duyurmak ve güvenli şekilde yanıt vermek isteyenler.

## Depo

https://github.com/hbozcal/mobil-uygulama-final

Öğrenci: Harun Bozçal · No: 231903017

## Hafta 1–2 teslim

| Dosya | İçerik |
| --- | --- |
| `docs/hafta-1-rapor.md` | Problem, persona, fikir tablosu, kısıt |
| `docs/hafta-2-rapor.md` | Wireframe, rakip, mimari, veri modeli |
| `docs/ai-gunlugu.md` | Büyüyen AI günlüğü |
| `docs/hci-shneiderman.md` | 12 ajan sentezi (8 altın kural) |
| `docs/kagit-cizim.md` | AI’siz kağıt şablonu |
| `docs/Hafta-1-Rapor.pdf` / `docs/Hafta-2-Rapor.pdf` | Teslim PDF’leri |
| `design/prototype.html` | Figma benzeri etkileşimli arayüz |
| `design/ekran-akisi.png` | 6 ekran + akış |
| `app/` | Açılış ekranı çalışan Expo iskeleti |

## Seçilen mimari (Hafta 2)

UI → ViewModel → Repository → Firebase (Auth + Firestore + Storage) + Room (çevrimdışı önbellek)

## Kişisel kısıt

Eğitmen ataması bekleniyor. Prototip varsayımı: ilan fotoğrafı için kamera + çevrimdışı taslak kaydı.
