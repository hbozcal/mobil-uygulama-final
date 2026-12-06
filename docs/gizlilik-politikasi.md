# KomşuKapısı — Gizlilik Politikası

**Son güncelleme:** 2 Aralık 2026  
**Uygulama:** KomşuKapısı (`com.hbozcal.komsukapisi`)  
**Geliştirici:** Harun Bozçal · 231903017  
**İletişim:** GitHub üzerinden [mobil-uygulama-final](https://github.com/hbozcal/mobil-uygulama-final)

## 1. Özet

KomşuKapısı, mahalle ölçeğinde ihtiyaç ve teklif ilanlarını gösteren bir ders / prototip uygulamasıdır. Telefon numarası ilan formunda toplanmaz.

## 2. Toplanan veriler

| Veri | Amaç | Nerede |
| --- | --- | --- |
| Demo oturum kimliği / görünen ad | İlan yazarını etiketlemek | Cihazda (yerel sqlite) |
| Seçilen mahalle | İlanları filtrelemek | Cihazda |
| İlan başlığı, açıklama, tür, durum | Yardımlaşma akışı | Cihazda (isteğe bağlı bulut stub) |
| İlan fotoğrafı (opsiyonel) | İlanı görselleştirmek | Cihazda; kamera/galeri izni gerekir |
| Ağ durumu | Çevrimdışı taslağı yönetmek | Cihazda |
| İlan / yanıt senkronu (opsiyonel) | Cihazlar arası mahalle akışı | Yapılandırılmış sync hub veya Firestore |

Hassas konum varsayılan olarak **kapalıdır**; mahalle kullanıcı tarafından seçilir.

## 3. Paylaşım

Veriler üçüncü taraflara satılmaz. Reklam SDK’sı kullanılmaz. Uzak sync URL / Firebase yoksa uygulama tamamen cihazda (sqlite) çalışır; Play incelemesi için hesap gerekmez.

## 4. İzinler

- **Kamera / galeri:** Yalnızca isteğe bağlı ilan fotoğrafı için.
- Konum izni zorunlu değildir.

## 5. Saklama ve silme

İlanlar kullanıcı “Tamamlandı” ile kapatılabilir. Cihaz verileri uygulama silindiğinde temizlenir.

## 6. Çocuklar

Uygulama genel kitleye yöneliktir; 13 yaş altı için özel olarak tasarlanmamıştır.

## 7. Değişiklikler

Bu politika güncellenebilir; önemli değişiklikler depoda ve uygulama sürüm notlarında duyurulur.
