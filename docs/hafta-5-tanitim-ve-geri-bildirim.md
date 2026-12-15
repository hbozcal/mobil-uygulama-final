# Hafta 5 — Tanıtım planı ve testçi geri bildirimi (T5)

## Tanıtım planı (2 hafta)

| Gün | Kanal | Mesaj özü | CTA |
| --- | --- | --- | --- |
| 1 | WhatsApp mahalle / sınıf grubu | “Numarasız mahalle ilanı — test sürümü” | Play kapalı test katılım linki |
| 2 | Okul Discord / sınıf | Kısa demo GIF veya 3 SS (`docs/kanit/`) | Link + geri bildirim formu |
| 4 | Birebir 3 komşu | 5 dk yüz yüze kurulum | Gelen kutusu + ilan ver dene |
| 7 | Hatırlatma | “Yanıt rozeti / gelen kutusu güncellendi” | 1 dakikalık anket |
| 14 | Kapanış | Teşekkür + üretim yolu bilgisi | Son geri bildirim |

**Vurgu:** Telefon yok; ihtiyaç turuncu / teklif yeşil; yanıtlar uygulama içi.

## Kapalı test katılım

- Play Console → Test et ve yayınla → Kapalı test → Alpha → **tester e-posta listesi**
- Opt-in sayısı ≥12 (kişisel hesap kuralı)
- Takip: `docs/kanit/kapali-test-14gun-takip.md`

## Geri bildirim şablonu (testçiye kopyala)

```
KomşuKapısı kapalı test — kısa geri bildirim

1. Kurulum (1–5): 
2. Mahalle seçimi anlaşılır mı? (E/H)
3. İlan vermek kolay mı? (E/H)
4. Gelen kutusu / yanıtları buldun mu? (E/H)
5. Takıldığın yer (serbest metin):
6. Telefon numarası aradın mı? (olumlu/olumsuz)
```

Yanıtları `docs/hafta-5-hata-listesi.md` alt tabloya veya ayrı not dosyasına işle.

## Ölçüm

- Play: opt-in sayısı, çökme (varsa Play Console)
- Manuel: `docs/hafta-5-test-plan.md` PASS oranı
- İsteğe bağlı: PostHog / Sentry (DSN env) — üretim öncesi