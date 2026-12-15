# Play Console — AAB yükleme

## Güncel sürüm (Faz 1–5) — yükle bunu

- Masaüstü: `komsukapisi-1.0.1.aab`
- Kanıt: `docs/kanit/releases/komsukapisi-1.0.1.aab`
- `version` **1.0.1** / `versionCode` **2**
- CI: https://github.com/hbozcal/mobil-uygulama-final/actions/runs/48147176505

Eski `1.0.0` AAB’yi kullanma.

## Önemli

1. Play’e **yalnızca `.aab`** yükle — proje klasörü / zip / kaynak kod kabul edilmez.
2. Paket adı: **`com.hbozcal.komsukapisi`**
3. Dahili test → Uygulama paketleri → **Yükle** → yeni AAB’yi seç.
4. Sürüm adı örneği: `1.0.1-internal`

## Not

Yerel Windows derlemesi MAX_PATH yüzünden kırılıyor; AAB Linux CI’da imzalı üretilir.
