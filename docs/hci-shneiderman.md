# KomşuKapısı — HCI sentezi (Shneiderman 8 altın kural)

12 ajan tartıştı: tutarlılık, kısayol, geri bildirim, kapanış, hata önleme, geri alma, kontrol, bellek yükü, görsel sistem, rakip, persona, güvenlik. Ortak kararlar aşağıda. Amaç: WhatsApp kaosunu UI’ya taşırmamak.

## 1. Tutarlılık
- İhtiyaç = toprak turuncusu etiket; Teklif = deniz yeşili etiket. Renk hiç yer değiştirmez.
- Birincil CTA her zaman sağ alt / kart altı aynı yerde: **Yanıtla** veya **İlan ver**.
- Durum kelimeleri sabit: Açık · Yanıtlandı · Tamamlandı.
- Yasak: her ekranda farklı “gönder / paylaş / duyur” fiilleri.

## 2. Evrensel kullanım
- İlk sürümde kısayol az: arama + İhtiyaç/Teklif filtresi yeter.
- “Son ilanımı tekrarla” yok (yanlışlıkla spam).
- Favori mahalle: tek mahalle varsayılan; çoklu mahalle V2.

## 3. Bilgilendirici geri bildirim
([Ajan 3](eabb6b6e-8e4f-435d-8d2e-74dafd201f50) mikro metinleri)
- Yayın: “İlanın mahallene düştü.” · “Komşular yakında görebilir.”
- Yanıt: “[İsim] ilanına yanıt verdi.” · CTA: “Yanıtı aç”
- Ağ yok: “Bağlantı yok — değişiklikler kaydedilmedi.” · “Taslak olarak saklandı” · “Yeniden dene”
- Boş akış: “Mahallende henüz ilan yok.” · CTA: “İlan oluştur”

## 4. Diyalog kapanışı
- İlan ver → önizleme → yayın → durum Açık.
- Yanıt → mesaj kutusu → gönderildi.
- Tamamla → onay → Tamamlandı (artık yanıt yok).
- İptal → “İlan kaldırılacak” onay.

## 5. Hata önleme
- Tür seçmeden başlık yazılmaz.
- Telefon alanı ilan formunda yok.
- 14 gün sonra arşiv; mükerrer başlık uyarısı.
- Buluşma ipucu detayda sabit metin (birincil CTA’yı ezmez).
- Bildir butonu taşma menüsünde; yanlışlıkla ana aksiyon değil.

## 6. Geri alma
- İlan: 10 sn geri al + sonra Düzenle / Kaldır.
- Yanıt: gönderim sonrası sil (karşı tarafta “kaldırıldı”).
- Engelle: Ayarlar’dan kaldırılabilir.
- Mahalle sustur: tek düğme ile aç/kapa.

## 7. Kullanıcı kontrolü
- Varsayılan: hassas konum kapalı; mahalle adı yeterli.
- Kimler mesaj atabilir: yalnızca ilanına yanıt verenler.
- Profil görünür adı takma ad olabilir.
- Bildirim: yalnızca kendi ilanıma yanıt.
- Fotoğraf: isteğe bağlı; kamera izni ilan anında.

## 8. Bellek yükünü azalt
- Alt gezinme 3 sekme: **Mahalle · İlan ver · İlanlarım**.
- Kartta: tür, başlık, zaman, durum — başka meta yok.
- Ana sayfada yok: istatistik, liderlik, hikâye, reklam şeridi.

## Güven (ajan 12)
- Numara asla kartta yok.
- Detayda küçük satır: “Tanımadığın komşuyla kalabalık yerde buluş.”
- Engelle / Bildir taşma menüsünde; **Yanıtla** tek başına durur.

## Görsel yön
- Gündüz mahalle: kırık beyaz zemin (#F3F6F2), mürekkep (#1C2B24), ihtiyaç (#C45C26), teklif (#2F6F5E).
- Font: Fraunces (başlık) + Source Sans 3 (gövde) — Inter/Roboto yok.
- Kart gölgesi yok; 1px sınır. Yuvarlak hap rozet yok; köşeli etiket.
