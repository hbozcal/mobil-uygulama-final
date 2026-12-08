# Play Console — mağaza varlıkları (Faz 5)

Paket: `com.hbozcal.komsukapisi`

## Metinler (kopyala-yapıştır)

**Uygulama adı:** KomşuKapısı

**Kısa açıklama (80 karakter):**
Mahallende ihtiyaç ve teklif — numarasız, komşuna yakın.

**Uzun açıklama:**
KomşuKapısı, mahalle içi ihtiyaç ve teklif ilanlarını WhatsApp kaosundan çıkarır.
İhtiyaç turuncu, teklif yeşil. Telefon numarası ilan formunda yoktur; yanıtlar uygulama içinde kalır.
Çevrimdışı taslaklar bağlantı gelince yayınlanır. Mahalle davet kodu ile doğrulama, şikâyet ve engelleme ile topluluk güveni desteklenir.

**Kategori:** Sosyal / Yerel

## Görseller

Mevcut ikonlar: `app/assets/icon.png`, adaptive icon set.
Play için ayrıca hazırlanmalı:
- Özellik grafiği 1024×500
- Telefon ekran görüntüleri (en az 2): Mahalle akışı, İlan ver, İlan detay

## Gizlilik

- Konum varsayılan kapalı; mahalle seçimi kullanıcıya ait
- Telefon numarası toplanmaz
- Push token isteğe bağlı (İlanlarım → Bildirimler)

## Deep link

- `komsukapisi://ilan/{id}`
- Paylaşım metninde yedek: `https://komsukapisi.app/ilan/{id}` (web henüz zorunlu değil)
