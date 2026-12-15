# Play Console — mağaza varlıkları (Faz 5)

Paket: `com.hbozcal.komsukapisi`

## Metinler (kopyala-yapıştır)

**Uygulama adı:** KomşuKapısı

**Kısa açıklama (80 karakter):**
Mahallende ihtiyaç ve teklif — numarasız, komşuna yakın.

**Uzun açıklama:**
KomşuKapısı, mahalle içi ihtiyaç ve teklif ilanlarını WhatsApp kaosundan çıkarır.
İhtiyaç turuncu, teklif yeşil. Telefon numarası ilan formunda yoktur; yanıtlar uygulama içinde kalır.
**Gelen kutusu** sekmesinde kabul edilen yardımlaşmaları ve okunmamış yanıtları takip edebilirsin.
Çevrimdışı taslaklar bağlantı gelince yayınlanır. İlk açılışta **KVKK / gizlilik** onayı; şikâyet ve engelleme ile topluluk güveni.
Afet durumunda mahalle için bilgi banner’ı (isteğe bağlı mod).

**Kategori:** Seyahat ve Yerel (Play Console — CSAE uyumu)

**ASO:** `docs/hafta-5-aso.md`

## Görseller

Mevcut ikonlar: `app/assets/icon.png`, adaptive icon set.
Play için ayrıca hazırlanmalı:
- Özellik grafiği 1024×500
- Telefon ekran görüntüleri (en az 2): Mahalle akışı, İlan ver, **Gelen kutusu** veya İlan detay + yanıt

## Gizlilik

- Konum varsayılan kapalı; mahalle seçimi kullanıcıya ait
- Telefon numarası toplanmaz
- Push token isteğe bağlı (İlanlarım → Bildirimler)

## Deep link

- `komsukapisi://ilan/{id}`
- Paylaşım metninde yedek: `https://komsukapisi.app/ilan/{id}` (web henüz zorunlu değil)
