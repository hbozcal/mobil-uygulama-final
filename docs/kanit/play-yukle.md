# Play Console — AAB yükleme

## Güncel sürüm (Faz 1–5 sonrası)

Play’e **eski** `komsukapisi-1.0.0.aab` (versionCode **1**) yüklenmişse güncel UI için **yeni AAB** gerekir:

- `version`: **1.0.1**
- `versionCode`: **2** (Play her yüklemede artmalı)
- Kod GitHub’a push + Actions **Android AAB** workflow

Eski masaüstü dosyası yalnızca 1.0.0’dır; Faz değişikliklerini içermez.

## Önemli

1. Play’e **yalnızca `.aab`** yükle — proje klasörü / zip / kaynak kod kabul edilmez.
2. Paket adı: **`com.hbozcal.komsukapisi`**
3. Dahili test → Uygulama paketleri → **Yükle** → yeni AAB’yi seç.
4. Sürüm adı örneği: `1.0.1-internal`

## Not

Yerel Windows derlemesi MAX_PATH yüzünden kırılıyor; AAB Linux CI’da imzalı üretilir.
