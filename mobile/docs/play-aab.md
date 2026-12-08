# Play AAB / EAS — `mobile/` istemcisi

HTTP-only snapshot hub istemcisi. Paket adı: **`com.hbozcal.komsukapisi.mobile`** (`app.json` / Play Console ile aynı olmalı).

`app/` istemcisinden bağımsız EAS projesi ve workflow kullanır; keystore dosyası repoda paylaşımlı olabilir (`secrets/`, Git dışı) fakat **Play’de her paket ayrı uygulama kaydı**dır.

## EAS cloud build (önerilen)

Windows yerel `gradlew bundleRelease` sıklıkla **MAX_PATH** (~260 karakter) ve CMake/ninja yollarına takılır. Play için **EAS cloud** tercih edin.

```bash
npm i -g eas-cli
eas login
cd mobile
eas build -p android --profile preview
```

Üretim (versionCode `autoIncrement`):

```bash
cd mobile
eas build -p android --profile production
```

Çıktı AAB: expo.dev → **Internal testing** (Play Console). Keystore yedeği ve fingerprint: repo kökünde [`docs/play-eas-notlari.md`](../../docs/play-eas-notlari.md).

`eas.json` profilleri `credentialsSource: "local"` kullanır; yerel `credentials.json` ve şifreler Git’te olmamalı.

### EAS Secrets (Expo dashboard veya CLI)

| Secret | Zorunlu | Açıklama |
|--------|---------|----------|
| `EXPO_PUBLIC_API_URL` | **Evet** (preview/production) | **HTTPS** üretim API tabanı (sonunda `/` yok). Örn. `https://api.example.com` |
| `EAS_PROJECT_ID` | İlk kurulumda | `eas init` sonrası proje UUID |
| `ANDROID_KEYSTORE_BASE64` | GitHub Actions için | Upload keystore (`base64 -w0` / PowerShell encode) |
| `ANDROID_STORE_PASSWORD` | CI / yerel | Keystore şifresi |
| `ANDROID_KEY_PASSWORD` | CI / yerel | Key şifresi |
| `ANDROID_KEY_ALIAS` | CI / yerel | Genelde `komsukapisi` |

İsteğe bağlı: `ANDROID_VERSION_CODE` — `app.config.js` bunu okur; EAS `remote` sürüm kaynağı ile birlikte kullanılır.

## LAN vs HTTPS (HTTP-only bilinçli karar)

| Ortam | `EXPO_PUBLIC_API_URL` | Android cleartext |
|-------|------------------------|-------------------|
| Metro / geliştirme | `http://127.0.0.1:8787`, emülatör `http://10.0.2.2:8787`, gerçek cihaz LAN `http://192.168.x.x:8787` | `usesCleartextTraffic: true` (`app.config.js`) |
| EAS **preview** / **production** | **Yalnızca HTTPS** (veya TLS sonlandıran reverse proxy) | `usesCleartextTraffic: false` |

Firebase bu istemcide yok; cihazlar arası senkron yalnızca HTTP API + snapshot. Play’e giden build’lerde **LAN IP kabul edilmez** — backend’i internete HTTPS ile açın veya geçici olarak bilinen bir HTTPS staging URL kullanın.

## GitHub Actions

Workflow: [`.github/workflows/android-aab-mobile.yml`](../../.github/workflows/android-aab-mobile.yml)  
`workflow_dispatch` → artifact: `komsukapisi-mobile-aab`.

Gerekli repo **Secrets** (Settings → Secrets → Actions):

- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_STORE_PASSWORD`
- `ANDROID_KEY_PASSWORD`
- `ANDROID_KEY_ALIAS`

Keystore değerlerini uydurmayın; `secrets/komsukapisi-upload.keystore` ve `secrets/credentials.local.txt` ile aynı olmalıdır.

## Yerel AAB (gelişmiş)

Kısa disk yolu kullanın (ör. `C:\kk\mobil-uygulama-final`).

```powershell
cd mobile\scripts
.\build-aab-local.ps1
```

Adımlar: `expo prebuild` → `android/keystore.properties` → `scripts/apply-release-signing.mjs` → `bundleRelease`.

Sadece native proje üretmek:

```bash
cd mobile
npm run prebuild:android
# keystore.properties hazırsa:
npm run signing:android
```

## NPM scriptleri

| Script | Açıklama |
|--------|----------|
| `npm run build:android:preview` | EAS preview AAB |
| `npm run build:android` | EAS production AAB |
| `npm run prebuild:android` | `expo prebuild -p android --no-install` |
| `npm run signing:android` | Keystore sonrası Gradle release imzası |