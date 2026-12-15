# Play Console — AAB yükleme

## Güncel sürüm (master) — yükle bunu

- Hedef kanal: **Kapalı test (Alpha)** — üretim ~**24.12.2026** (14 gün) sonrası
- Sürüm adı: **1.0.2** / `versionCode` **4** (Play: kod **3** daha önce kullanıldı → 4’e yükseltildi)
- CI (kod 3 AAB, referans): https://github.com/hbozcal/mobil-uygulama-final/actions/runs/49580502161  
- Yerel (kod 3, Play reddetti): `docs/kanit/releases/komsukapisi-1.0.2.aab`
- Hedef: yeni CI AAB (kod **4**) → aynı yola kaydet / Alpha taslağa yükle

Önceki **1.0.1** (versionCode 2) Alpha’da yayında.

## Manuel yükleme

1. Taslak: [releases/2/prepare](https://play.google.com/console/u/8/developers/5744858189080993440/app/4974650314963862908/tracks/4700629398196686445/releases/2/prepare) — hatalı `komsukapisi-1.0.2.aab` (kod 3) satırını **sil**
2. Yeni AAB (kod 4) yükle → not: `1.0.2 — gelen kutusu rozeti, KVKK, afet banner, tr/en/ar, mahalle yarıçap`
3. **Taslak olarak kaydet** → **İleri** → incelemeye gönder / kanalda yayınla (**üretim değil**)

Otomasyon: Opera `--remote-debugging-port=9222` + `node scripts/play-upload-alpha-cdp.cjs`

## Önemli

1. Yalnızca `.aab` · paket `com.hbozcal.komsukapisi`
2. Üretim ~24.12.2026 kilitli; yalnız Kapalı test (Alpha)
3. EAS CLI yerel kırık — GitHub Actions `Android AAB`
