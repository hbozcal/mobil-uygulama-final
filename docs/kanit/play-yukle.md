# Play Console — AAB yükleme

## Güncel sürüm (master / Faz 0–12 + Hafta 5) — yükle bunu

- Hedef kanal: **Kapalı test (Alpha)** — üretim ~24.12.2026 (14 gün) sonrası
- Sürüm: **1.0.2** / `versionCode` **3**
- Kaynak CI (başarılı): https://github.com/hbozcal/mobil-uygulama-final/actions/runs/49580502161  
- İndir: `gh run download 49580502161 -n komsukapisi-aab -D %TEMP%\aab` → `app-release.aab`  
- Yerel kopya: `docs/kanit/releases/komsukapisi-1.0.2.aab` veya kök `komsukapisi-1.0.2.aab` (~48.3 MB)

Önceki **1.0.1** (versionCode 2) Alpha’da yayında; yeni özellikler (KVKK, gelen kutusu rozeti, afet, H3 yarıçap, i18n tr/en/ar) için **1.0.2** yüklenmeli.

## Önemli

1. Play’e **yalnızca `.aab`** yükle — proje klasörü / zip / kaynak kod kabul edilmez.
2. Paket adı: **`com.hbozcal.komsukapisi`**
3. **Test et ve yayınla → Kapalı test (Alpha) → Yeni sürüm oluştur** → AAB yükle.
4. Sürüm notu örneği: `1.0.2 — gelen kutusu, KVKK, afet banner, dil seçimi, mahalle yarıçap`
5. Otomasyon (giriş yapılmış Opera):  
   `"C:\Users\bozca\AppData\Local\Programs\Opera GX\opera.exe" --remote-debugging-port=9222`  
   sonra `node scripts/play-upload-alpha-aab.cjs`

## Not

Yerel Windows derlemesi MAX_PATH yüzünden kırılıyor; AAB Linux CI’da imzalı üretilir.
