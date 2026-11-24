# Haftalık Rapor – Hafta 1

| | | | |
| --- | --- | --- | --- |
| Öğrenci | Harun Bozçal | Numara | 231903017 |
| Proje | KomşuKapısı | Tarih | 24.11.2026 |
| Depo | https://github.com/hbozcal/mobil-uygulama-final | | |

## 1. Bu hafta hedefim neydi?

WhatsApp mahalle gruplarındaki dağınık yardımlaşmayı gerçek bir problem olarak tanımlamak; fikri “sosyal ağ” değil “ihtiyaç–teklif köprüsü” olarak sabitlemek.

## 2. Ne tamamladım?

- Problem, 3 persona, AI varsayım düzeltmeleri
- 20 fikirden seçim + değişiklik tablosu
- README, AI günlüğü, kağıt şablonu
- HCI ajan sentezi başladı (`docs/hci-shneiderman.md`)

## 3. Zorunlu kanıtlar

- [ ] Kağıt tasarım fotoğrafı (`docs/kagit-tasarim.jpg`) — elle çizilmeli
- [x] Problem cümlesi ve hedef kullanıcı
- [x] 3 persona + AI gerçek dışı varsayımlar
- [x] AI önerisi / değişiklik / neden tablosu
- [ ] Kişisel kısıt (eğitmen ataması) — kamera+offline varsayım paragrafı aşağıda
- [x] Git deposu: https://github.com/hbozcal/mobil-uygulama-final
- [x] AI günlüğü ≥ 3 satır

## Problem cümlesi ve hedef kullanıcı

Mahalle WhatsApp gruplarında ihtiyaç ve teklif mesajları sohbet akışında kayboluyor. Kim ne istedi, kim ne verdi, iş bitti mi takip edilemiyor; aynı soru günlerce tekrar yazılıyor. KomşuKapısı ihtiyacı ve teklifi ayrı ilan olarak mahalle akışında tutar, yanıtı ve tamamlanmayı görünür kılar.

Hedef kullanıcı: aynı mahalle / site / sokaktaki komşular (eşya ödünç, küçük ihtiyaç, yardım duyurusu).

## 3 persona

### 1. Ayşe — 34, iki çocuklu, site sakini
Vidalı matkap gibi araçlara ara sıra ihtiyaç duyar. WhatsApp’ta mesajı gece atılır, sabah kaybolur. Uygulamayı “İhtiyaç” ilanı açıp yanıt gelince görmek için kullanır.

### 2. Mehmet — 58, emekli, aletleri olan komşu
Garajında kullanılmayan aletler var; paylaşmaya açık ama telefonunu herkese yazdırmak istemiyor. Uygulamayı “Teklif” ilanı ve uygulama içi mesajla kullanır.

### 3. Elif — 29, site yönetim asistanı
Duyuruları WhatsApp’ta yönetmek zor; spam ve konu dışı mesaj çoğalıyor. Uygulamayı mahalle akışını kategorili görmek ve uygunsuz ilanı bildirmek için kullanır.

### AI gerçek dışı varsayımlar

| AI varsayımı | Neden gerçek dışı | Düzeltme |
| --- | --- | --- |
| Herkes konumunu sürekli açık tutar. | Birçok kullanıcı mahalle adını seçer, GPS istemez. | Mahalle seçimi zorunlu; hassas konum isteğe bağlı ve kapalı varsayılan. |
| Telefon numarası ilanda görünmeli. | Güvenlik ve rahatsızlık riski. | Numara gizli; önce uygulama içi yanıt. Numara yalnızca kullanıcı açarsa. |
| Tüm mahalle tek büyük sohbet gibi akar. | Bu WhatsApp’ın kendisi; problem budur. | İlan kartı + durum (açık / yanıtlandı / tamamlandı). Serbest sohbet duvarı yok. |

## Fikir tablosu

| AI önerisi | Benim değişikliğim | Neden |
| --- | --- | --- |
| Mahalle sosyal ağı (gönderi, beğeni, hikâye) | Yalnızca İhtiyaç / Teklif ilanı | Beğeni problemi çözmez; kaybolan ihtiyaç çözer. |
| Herkese açık şehir haritası | Mahalle / site ile sınırlı akış | Şehir geneli güven ve spam riski. |
| Anında sesli arama zorunlu | Uygulama içi kısa mesaj; arama yok (MVP) | Yaşlı kullanıcı ve gürültü; kontrol kullanıcıda. |
| Puan / liderlik tablosu | İsteğe bağlı “yardımlaştık” işareti, skor yok | Yardımı oyuna çevirmek güveni zedeler. |
| İlanlar süresiz açık kalsın | 14 günde otomatik arşiv + tamamla | Eski “matkap lazım” kirliliği önlenir. |

## Kişisel kısıt

Eğitmen henüz atamadı. Plan: kısıt kamera veya offline gelirse — ilana fotoğraf ekleme (kamera) ve ağ yokken taslağı Room’da tutma. Atanınca bu paragraf güncellenir.

## 4–9. Rapor maddeleri

AI günlüğü satırları: `docs/ai-gunlugu.md` (Hafta 1).  
Engel: kağıt fotoğrafı ve eğitmen kısıtı sizin kanıtınız.  
Gelecek hafta: 6+ ekran, rakip, mimari, açılış ekranı (Hafta 2’de tamamlandı).
