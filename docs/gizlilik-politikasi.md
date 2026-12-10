# KomşuKapısı — Gizlilik Politikası / KVKK Aydınlatma

**Son güncelleme:** 10 Aralık 2026  
**Uygulama:** KomşuKapısı (`com.hbozcal.komsukapisi`)  
**Veri sorumlusu (ders/prototip):** Harun Bozçal · 231903017  
**İletişim:** [mobil-uygulama-final](https://github.com/hbozcal/mobil-uygulama-final)  
**Hukuki dayanak:** 6698 sayılı KVKK md. 10 aydınlatma; işlemler açık rıza ve/veya sözleşmenin ifası (mahalle yardımlaşması) kapsamında yürütülür.

Bu metin Play Console gizlilik URL’si ve uygulama içi KVKK onayı için kanonik kaynaktır.

## 1. Özet

KomşuKapısı, mahalle ölçeğinde ihtiyaç ve teklif ilanlarını gösteren bir ders / prototip uygulamasıdır. Telefon numarası **ilan ve mesajlarda yayınlanmaz**; yalnızca hesap doğrulaması için kullanılır ve kalıcı olarak düz metin saklanmaz.

## 2. Toplanan veriler

| Veri | Amaç | Hukuki sebep | Nerede |
| --- | --- | --- | --- |
| Demo oturum kimliği / görünen ad | İlan yazarını etiketlemek | Sözleşmenin ifası | Cihaz (sqlite) + isteğe bağlı API |
| E-posta (doğrulama) | Hesabı güvene almak; spam azaltmak | Açık rıza + meşru menfaat | Oturum; ilan/yanıtta gösterilmez |
| Telefon doğrulama bayrağı | Hesap doğruluğu | Açık rıza | Yalnızca `phoneVerified`; numara kalıcı saklanmaz |
| Seçilen mahalle / il / ilçe | İlanları filtrelemek | Sözleşmenin ifası | Cihaz + oturum |
| İlan başlığı, açıklama, tür, durum, yanıtlar | Yardımlaşma akışı | Sözleşmenin ifası | Cihaz; isteğe bağlı sync |
| İlan fotoğrafı (opsiyonel) | İlanı görselleştirmek | Açık rıza (izin) | Cihaz / medya API |
| Push token (opsiyonel) | Kendi ilanına yanıt bildirimi | Açık rıza | Cihaz + API |
| Ağ durumu / outbox | Çevrimdışı taslak | Meşru menfaat | Cihaz |

Hassas GPS varsayılan olarak **kapalıdır**. Konum izni verilirse yalnız mahalle eşlemesi için ~100 m yuvarlanır; tam adres saklanmaz.

## 3. Paylaşım

- Veriler üçüncü taraflara **satılmaz**.
- Reklam SDK’sı yok.
- Uzak sync URL / Firebase yapılandırılmamışsa uygulama cihazda çalışır.
- Şikâyet / engelle kayıtları moderasyon için işlenir; kamu profili yoktur.

## 4. İzinler

- **Kamera / galeri:** İsteğe bağlı ilan fotoğrafı.
- **Konum:** İsteğe bağlı mahalle önerisi; zorunlu değil.
- **Bildirim:** İsteğe bağlı; yalnız kendi ilanına yanıt.

## 5. Maskeleme ve güvenlik

Yanıt ve ilan metinlerinde telefon, IBAN ve e-posta otomatik maskelenir. Bearer token SecureStore’dadır.

## 6. Saklama, silme ve haklar (KVKK md. 11)

- İlanlar “Tamamlandı” / geri çek ile kapatılabilir.
- Uygulama silinince yerel sqlite verisi gider.
- Talep üzerine (GitHub issue / e-posta): erişim, düzeltme, silme, işlemeyi kısıtlama bilgisi.
- Uygulama içi **Verilerimi sil** (İlanlarım → Gizlilik): bu cihazdaki oturum, SecureStore token, kullanıcının yerel ilan/taslak/outbox kayıtları ve favori/engel listesi silinir; yeni boş oturum başlar. Sunucuda kalan kopyalar için e-posta / GitHub talebi gerekebilir (sunucu kalıcı silme API’si henüz yok).

## 7. Çocuklar

Uygulama genel / yetişkin kitleye yöneliktir; 13 yaş altı için tasarlanmamıştır. Play hedef kitle: çocuklara yönelik değil.

## 8. Afet / acil durum

Afet modu (İlanlarım’dan açılır; bayrak oturum + AsyncStorage) mahalle ana sayfasında acil ihtiyaç bandı ve hazır ihtiyaç şablonları gösterir. Şablonlar yalnızca başlık/açıklama ön doldurur; ek konum, kimlik belgesi veya özel kategori verisi toplanmaz. Afet ilanları da normal ilanlarla aynı gizlilik kurallarına (telefon gizleme, yuvarlanmış konum) tabidir.

## 9. Değişiklikler

Önemli değişiklikler depoda, uygulama sürüm notlarında ve (varsa) uygulama içi bildirimde duyurulur. Onay sürümü `kvkkAcceptedAt` ile oturumda tutulur.
