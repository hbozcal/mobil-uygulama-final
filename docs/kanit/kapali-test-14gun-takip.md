# Kapalı test — 14 gün takip (kişisel Play hesabı)

**Kanal:** Kapalı test · **Alpha** · sürüm **1.0.1 → 1.0.2 (hedef)**  
**Kullanıma sunulma (referans):** 10.12.2026 ~10:26 (TR)  
**Opt-in hedefi:** ≥12 tester

| Kilometre taşı | Takvim (yaklaşık) | Kontrol | Durum |
| --- | --- | --- | --- |
| Alpha yayın | 10.12.2026 | `docs/kanit/closed-testing-active-opera.png` | Etkin (1.0.1) |
| ≥12 opt-in | 15.12.2026 civarı | Play Console tester sayısı · `scripts/opera-tester-count.mjs` (Opera CDP) | **12+** |
| **1.0.2 AAB derlendi** | 15.12.2026 19:05 TR | CI run `49580502161` · ~50.6 MB | **Tamam** |
| **1.0.2 Play Alpha yükleme** | 15.12.2026 | Manuel veya `node scripts/play-upload-alpha-aab.cjs` (Opera CDP 9222) | **Bekliyor** (oturum gerekli) |
| D+7 hatırlatma | 17.12.2026 | Testçilere geri bildirim iste | Planlı |
| D+14 | **24.12.2026** | 14 gün doldu mu (Play gösterge) | Bekleniyor |
| Üretim başvurusu | D+14 sonrası | Yayınlama özeti → incelemeye gönder | Kilitli |

## Üretim öncesi kontrol listesi

- [ ] 14 gün süresi Play’de yeşil
- [ ] Gizlilik URL erişilebilir (`gizlilik.html`)
- [ ] Data safety ve hedef kitle güncel
- [ ] Mağaza metinleri gelen kutusu + KVKK ile uyumlu (`docs/play-magaza-varliklari.md`)
- [ ] Son AAB **1.0.2** / versionCode **3** kanala yüklü

## Not

Takvim Play Console’un resmi sayacına bağlıdır; bu dosya proje içi hatırlatıcıdır.