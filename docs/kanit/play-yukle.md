# Play Console — AAB yükleme

## Güncel durum (15.12.2026)

- Hedef: **Kapalı test (Alpha)** — üretim ~**24.12.2026** kilitli
- Sürüm adı: **1.0.2** / Play artifact **versionCode 4** (kod 3 ve 4 kitaplıkta)
- CI (kod 4): https://github.com/hbozcal/mobil-uygulama-final/actions/runs/49592790164 ✓  
- Yerel AAB: `docs/kanit/releases/komsukapisi-1.0.2.aab` (SHA256 `2E211D03…55BF31`)
- Taslak: [releases/3/prepare](https://play.google.com/console/u/8/developers/5744858189080993440/app/4974650314963862908/tracks/4700629398196686445/releases/3/prepare)  
  Sürüm notları dolduruldu; **paket satırı eksik** → kitaplıktan **4 / 1.0.2** eklenmeli

## Senin tek tık / 1 dk (zorunlu)

1. Aç: [Alpha prepare #3](https://play.google.com/console/u/8/developers/5744858189080993440/app/4974650314963862908/tracks/4700629398196686445/releases/3/prepare) (`u/8`)
2. Hata satırı varsa **clear** ile sil; **Kitaplıktan ekle** → satır **4 · 1.0.2** → **Sürüme ekle**
3. **İleri** → uyarıyı (cihaz kataloğu) oku → **Kaydet** (Yayınlama özetine) → Alpha’da kullanıma sun  
   (Üretim değil.)

Alternatif dosya yolu (gerekirse):  
`C:\Users\bozca\Desktop\mobil-uygulama-final\docs\kanit\releases\komsukapisi-1.0.2.aab`  
Not: kod 4 zaten kitaplıkta; yeniden yüklemek “sürüm kodu kullanıldı” verir → kitaplık kullan.

## Önemli

1. Yalnızca `.aab` · paket `com.hbozcal.komsukapisi`
2. Üretim ~24.12.2026; yalnız Kapalı test (Alpha)
3. EAS CLI yerel kırık — GitHub Actions `Android AAB`
4. CDP: `npm run opera:cdp` sonra `node scripts/play-upload-alpha-cdp.cjs` (kırılgan)
