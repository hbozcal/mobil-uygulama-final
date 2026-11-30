# Haftalık Rapor – Hafta 1

| | | | |
| --- | --- | --- | --- |
| Öğrenci | Harun Bozçal | Numara | 231903017 |
| Proje | KomşuKapısı | Tarih | 24.11.2026 |
| Depo | https://github.com/hbozcal/mobil-uygulama-final | | |

PDF: `docs/Hafta-1-Rapor.pdf`

## 1. Hedef

“Hangi uygulamayı yapayım?” değil, “hangi gerçek problemi çözüyorum?” — WhatsApp mahalle gruplarındaki dağınık yardımlaşmayı ihtiyaç–teklif köprüsüne çevirmek.

## 2. Problem ve hedef kullanıcı

Mahalle WhatsApp gruplarında ihtiyaç ve teklif mesajları sohbet akışında kayboluyor. Kim ne istedi, kim ne verdi, iş bitti mi takip edilemiyor; aynı soru günlerce tekrar yazılıyor. KomşuKapısı ihtiyacı ve teklifi ayrı ilan olarak mahalle akışında tutar, yanıtı ve tamamlanmayı görünür kılar.

**Hedef kullanıcı:** aynı mahalle / site / sokaktaki komşular (eşya ödünç, küçük ihtiyaç, yardım duyurusu).

## 3. Üç persona

| Persona | Rol | Uygulamayı nasıl kullanır |
| --- | --- | --- |
| Ayşe, 34 | İhtiyaç sahibi | İhtiyaç ilanı açar; yanıtı akışta görür |
| Mehmet, 58 | Teklif eden | Teklif ilanı + uygulama içi mesaj; numara gizli |
| Elif, 29 | Site asistanı | Kategorili akış; uygunsuz ilanı Bildir |

## 4. AI gerçek dışı varsayımlar

| AI varsayımı | Neden gerçek dışı | Düzeltme |
| --- | --- | --- |
| Herkes GPS’i sürekli açık tutar | Çoğu kullanıcı mahalle adını seçer | Mahalle seçimi zorunlu; hassas konum kapalı varsayılan |
| Telefon numarası ilanda görünmeli | Güvenlik ve rahatsızlık riski | Numara gizli; önce uygulama içi yanıt |
| Mahalle tek büyük sohbet gibi akar | Bu WhatsApp’ın kendisi | İlan kartı + durum (Açık / Yanıtlandı / Tamamlandı) |

## 5. Fikir tablosu

| AI önerisi | Benim değişikliğim | Neden |
| --- | --- | --- |
| Sosyal ağ + beğeni + hikâye | Yalnız İhtiyaç / Teklif ilanı | Beğeni kaybolan ihtiyacı çözmez |
| Herkese açık şehir haritası | Mahalle / site sınırlı akış | Spam ve güven riski |
| Zorunlu sesli arama | Kısa uygulama içi mesaj | Kontrol kullanıcıda kalsın |
| Puan / liderlik tablosu | Skor yok | Yardımı oyuna çevirmemek |
| Süresiz açık ilanlar | 14 günde arşiv + tamamla | Eski ilan kirliliğini önlemek |

## 6. Kişisel kısıt

Eğitmen henüz atamadı. Plan: kamera veya offline gelirse — ilan fotoğrafı + Room taslak. Hafta 2 mimarisi (Firebase + Room) hazır.

## 7. Kağıt tasarım

`docs/kagit-tasarim.jpg` — problem, kullanıcı, çözüm, 3 ana ekran, temel akış.

## 8. Kanıtlar

- [x] Kağıt tasarım görseli
- [x] Problem cümlesi + hedef kullanıcı
- [x] 3 persona + AI varsayım düzeltmeleri
- [x] Fikir tablosu
- [x] Kişisel kısıt planı (atama bekleniyor)
- [x] Git deposu + README
- [x] AI günlüğü ≥ 3 satır (`docs/ai-gunlugu.md`)

## 9. Gelecek hafta

6+ ekran, rakip, mimari, açılış ekranı — Hafta 2’de tamamlandı.
