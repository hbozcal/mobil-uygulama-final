# Kapalı test — 14 gün takip (kişisel Play hesabı)

**Kanal:** Kapalı test · **Alpha** · sürüm **1.0.2** (versionCode **4**; 3/4 Play kitaplığında)  
**Kullanıma sunulma (referans):** 10.12.2026 ~10:26 (TR) — 1.0.1  
**Opt-in hedefi:** ≥12 tester

| Kilometre taşı | Takvim (yaklaşık) | Kontrol | Durum |
| --- | --- | --- | --- |
| Alpha yayın | 10.12.2026 | `docs/kanit/closed-testing-active-opera.png` | Etkin (1.0.1) |
| ≥12 opt-in | 15.12.2026 civarı | Play Console tester sayısı | **12+** |
| **1.0.2 AAB (kod 3)** | 15.12.2026 | CI [49580502161](https://github.com/hbozcal/mobil-uygulama-final/actions/runs/49580502161) | Kitaplıkta (kod tüketildi) |
| **1.0.2 AAB (kod 4)** | 15.12.2026 | CI [49592790164](https://github.com/hbozcal/mobil-uygulama-final/actions/runs/49592790164) | Alpha 1.0.2 — **incelemede** (Yayın özeti) |
| D+7 hatırlatma | 17.12.2026 | Testçilere geri bildirim iste | Planlı |
| D+14 | **24.12.2026** | 14 gün doldu mu (Play gösterge) | Bekleniyor |
| Üretim başvurusu | D+14 sonrası | Yayınlama özeti → incelemeye gönder | Kilitli |

## Üretim öncesi kontrol listesi

- [ ] 14 gün süresi Play’de yeşil
- [ ] Gizlilik URL erişilebilir (`gizlilik.html`)
- [ ] Data safety ve hedef kitle güncel
- [ ] Mağaza metinleri gelen kutusu + KVKK ile uyumlu (`docs/play-magaza-varliklari.md`)
- [ ] Son AAB **1.0.2** / versionCode **4** Alpha kanalında yayında (şu an: incelemede)

## Not

Takvim Play Console’un resmi sayacına bağlıdır; bu dosya proje içi hatırlatıcıdır.

**2026-12-15:** Yayın özeti → “İncelenmekte olan değişiklikler” / “Değişiklikleriniz şu anda inceleniyor” — Alpha **1.0.2** + gizlilik URL + tüccar durumu paketi incelemeye alındı. Onay sonrası gerekirse “Tam kullanıma sunma işlemini başlat”.
