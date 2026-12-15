# Haftalık Rapor – Hafta 5 (test, mağaza, tanıtım)

| | | | |
| --- | --- | --- | --- |
| Öğrenci | Harun Bozçal | Numara | 231903017 |
| Proje | KomşuKapısı | Tarih | 15.12.2026 |
| Depo | https://github.com/hbozcal/mobil-uygulama-final | Dal | `faz/teknik-denetim-0-9` |

**Not:** ISO 9241 / H5 sunum sınıfı konusudur; bu depo teslim kapsamına **dahil değildir**.

## Puan tablosu (öğretmen WhatsApp — Hafta 5)

| Kod | Teslim | Puan | Durum | Kanıt |
| --- | --- | ---: | --- | --- |
| **R5** | Haftalık rapor | 5 | **Tamam** | Bu dosya |
| **T1** | Test planı (≥8 senaryo) | 3 | **Tamam** | `docs/hafta-5-test-plan.md` |
| **T2** | Hata listesi + 3 kod düzeltmesi | 2 | **Tamam** | `docs/hafta-5-hata-listesi.md` + `app/` commit |
| **T3** | Mağaza sayfası (Play metin / ekran) | 2 | **Tamam** | `docs/play-magaza-varliklari.md` · `docs/kanit/` SS |
| **T4** | Gizlilik politikası + ASO | 2 | **Tamam** | `docs/gizlilik-politikasi.md` · `docs/hafta-5-aso.md` |
| **T5** | Tanıtım planı + testçi geri bildirimi | 1 | **Tamam** | `docs/hafta-5-tanitim-ve-geri-bildirim.md` |

**Toplam hedef:** 15 puan (Hafta 5 teslim seti).

## 1. Bu haftanın hedefi

Kapalı test **Alpha 1.0.1** sürerken: manuel test planı, bulunan hataların listesi ve **üç gerçek kod düzeltmesi**; Play mağaza metinleri güncel özelliklerle uyumlu; gizlilik URL’si ve ASO anahtar kelimeleri; mahalle/testçi tanıtım planı ve geri bildirim şablonu.

## 2. Durum özeti

| Alan | Durum |
| --- | --- |
| Otomatik testler | **25** vitest (`cd app && npm test`) |
| Gelen kutusu sekmesi + thread | **Tamam** (Hafta 4–5 teknik iş) |
| KVKK / gizlilik ekranları | **Tamam** — `/kvkk`, `/gizlilik` |
| Afet modu banner | **Tamam** |
| Kapalı test Alpha | **Etkin** · 1.0.1 · başlangıç ~10.12.2026 |
| ≥12 tester opt-in | **Tamam** (Play gösterge) |
| 14 gün bekleme | **Devam** — `docs/kanit/kapali-test-14gun-takip.md` |
| Üretim yayını | **Kilitli** (14 gün + inceleme) |

## 3. Hafta içi teknik öne çıkanlar

- **T2 düzeltmeleri:** Gelen kutusu sekme rozeti (toplam okunmamış); görünen ad yer tutucusu i18n (`Komşu` / EN / AR); sekme yüklenirken erişilebilirlik etiketi ve hata `alert` rolü.
- **Belgeler:** Test planı 10 senaryo; ASO; tanıtım + testçi formu; 14 gün takip çizelgesi.

## 4. Play Console (özet)

| Madde | Kanıt |
| --- | --- |
| Kapalı test Alpha Etkin | `docs/kanit/closed-testing-active-opera.png` |
| Gizlilik URL kaydı | `docs/kanit/f10-privacy-policy-opera.png` |
| Satıcı: tüccar değil | `docs/kanit/f10-trader-status-opera.png` |
| Mağaza metinleri | `docs/play-magaza-varliklari.md` |

## 5. Sonraki adım (Hafta 6)

14 gün dolunca üretim başvurusu; kod donması; final PDF + savunma demoları (mahalle akışı, yanıt, gelen kutusu, KVKK, afet banner).

## 6. Referanslar

- Hafta 4: `docs/hafta-4-rapor.md`
- AI günlüğü Hafta 5 satırları: `docs/ai-gunlugu.md`
- Yol haritası: `README.md` § Haftalık yol haritası