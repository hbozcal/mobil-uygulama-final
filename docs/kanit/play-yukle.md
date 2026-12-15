# Play Console — AAB yükleme

## Güncel sürüm (master / Faz 0–12 + Hafta 5) — yükle bunu

- Hedef kanal: **Kapalı test (Alpha)** — üretim ~24.12.2026 (14 gün) sonrası
- Sürüm: **1.0.2** / `versionCode` **3**
- Kaynak: GitHub Actions `Android AAB` (workflow_dispatch) artifact `komsukapisi-aab`
- Yerel kopya (build sonrası): `docs/kanit/releases/komsukapisi-1.0.2.aab`

Önceki **1.0.1** (versionCode 2) Alpha’da yayında; yeni özellikler (KVKK, gelen kutusu rozeti, afet, H3 yarıçap, i18n tr/en/ar) için **1.0.2** yüklenmeli.

## Önemli

1. Play’e **yalnızca `.aab`** yükle — proje klasörü / zip / kaynak kod kabul edilmez.
2. Paket adı: **`com.hbozcal.komsukapisi`**
3. **Test et ve yayınla → Kapalı test (Alpha) → Yeni sürüm oluştur** → AAB yükle.
4. Sürüm notu örneği: `1.0.2 — gelen kutusu, KVKK, afet banner, dil seçimi, mahalle yarıçap`

## Not

Yerel Windows derlemesi MAX_PATH yüzünden kırılıyor; AAB Linux CI’da imzalı üretilir.
