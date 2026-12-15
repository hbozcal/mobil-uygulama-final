# Hafta 5 — Test planı (T1)

**Uygulama:** KomşuKapısı · paket `com.hbozcal.komsukapisi`  
**Ortam:** Android emülatör veya fiziksel cihaz · Expo dev client veya kapalı test **1.0.1**  
**Otomatik:** `cd app && npm run typecheck && npm test` (vitest, 25 test)

## Ön koşullar

1. Temiz kurulum veya “veriyi sil” ile sıfır oturum.
2. Test mahallesi: listeden herhangi bir mahalle (ör. seed mahalle).
3. Ağ: Senaryo 7’de uçak modu; diğerlerinde Wi‑Fi açık (API yoksa yalnız yerel mod yeterli).

## Senaryolar (manuel)

| # | Senaryo | Adımlar | Beklenen | Öncelik |
| ---: | --- | --- | --- | --- |
| 1 | **İlk açılış + KVKK** | Uygulamayı aç → KVKK metnini kaydır → onayla | `/kvkk` tamamlanmadan sekmelere düşülmez | P0 |
| 2 | **Görünen ad** | KVKK sonrası ad ekranı → ≥2 karakter ad kaydet | Mahalle seçimine yönlendirilir; yer tutucu “Komşu” kabul edilmez | P0 |
| 3 | **Mahalle seçimi** | Mahalle listesinden birini seç | Mahalle akışı boş veya seed ilanları gösterir | P0 |
| 4 | **İlan ver (ihtiyaç)** | İlan ver → İhtiyaç → başlık/açıklama → yayınla | Turuncu kart akışta görünür; telefon alanı yok | P0 |
| 5 | **Yanıt ve kabul** | B kullanıcısı (veya aynı cihazda ikinci oturum) ilana yanıt / yardım → sahip kabul | Durum `Yanıtlandı`; ilan detayında yanıt listesi | P0 |
| 6 | **Gelen kutusu** | Gelen kutusu sekmesi | Kabul edilen / yanıtlı konuşma listede; okunmamış varsa **sekme rozeti** | P1 |
| 7 | **Çevrimdışı taslak** | Uçak modu → İlan ver doldur → kaydet → ağı aç → Mahalle’ye dön | Taslak yayınlanır veya outbox flush; çökme yok | P1 |
| 8 | **Dil değişimi** | Profil / ayarlardan TR → EN → AR | Sekme başlıkları ve KVKK metni seçilen dilde | P1 |
| 9 | **İlan tamamla** | İlanlarım → ilan → Tamamlandı | Kart akıştan düşer veya tamamlandı işaretli | P1 |
| 10 | **Afet banner** | Afet modu açıkken (veya demo bayrak) ana sekme | Banner görünür; dismiss veya şablon metni tutarlı | P2 |

## Kayıt tutma

Her senaryo için: **tarih**, **cihaz**, **build (1.0.1)**, **sonuç (PASS/FAIL)**, **not**. FAIL → `docs/hafta-5-hata-listesi.md` satırı aç.

## Regresyon (kısa)

- Deep link: `komsukapisi://ilan/{id}` ilgili detayı açar.
- Şikâyet / engelle: ilan detay menüsünden form açılır (Faz 3).
- Hesap veri silme: profil / ilerleme yolunda (Faz 10) — silince oturum sıfırlanır.