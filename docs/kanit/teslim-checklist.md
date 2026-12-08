# Teslim kontrol listesi — KomşuKapısı (mobil + sync hub)

Öğretmen kısıtları ve kanıt paketi için bu liste Aşama 9 tesliminde kullanılır.

## Kısıtlar (otomatik kanıt)

| Kısıt | Açıklama | Kanıt |
|-------|----------|--------|
| Monoton durum | `open → responded → completed`; geri dönüş yok | `backend/tests/api.v1.test.mjs`, `sync.two-client.test.mjs`, `npm run smoke:two-client` |
| Çok cihaz | İki oturum aynı mahallede ilan/yanıt görür | `sync.two-client.test.mjs`, `smoke-two-client.mjs` |
| Çevrimdışı birleştirme | PUT snapshot merge; yanıtlar birleşir, yüksek durum kazanır | API testleri, iki istemci smoke |

## Backend + mobil çalıştırma

```bash
# Hub (varsayılan 8787)
cd backend && npm install && npm start

# Mobil istemci (mobile/ — sıfırdan Expo)
cd mobile && npm install && npm start
```

Ortam:

- Emülatör: `EXPO_PUBLIC_API_URL=http://10.0.2.2:8787`
- Yerel: `EXPO_PUBLIC_API_URL=http://127.0.0.1:8787`
- Gerçek cihaz: PC LAN IP (`http://192.168.x.x:8787`)

## Testler ve duman (smoke) komutları

```bash
cd backend && npm test
cd backend && npm run smoke:two-client
cd backend && npm run smoke:mobile-contract
cd backend && npm run smoke:all

cd mobile && npm run typecheck && npm test
```

Çıktılar:

- İki istemci sync: konsol PASS/FAIL (Türkçe), hata → çıkış 1
- Mobil sözleşme: `docs/kanit/asama-9-mobile-contract.json`

## Play AAB yolu (EAS / CI)

| Yol | Ne zaman |
|-----|----------|
| **GitHub Actions** | `.github/workflows/android-aab-mobile.yml` — `workflow_dispatch`, artifact `komsukapisi-mobile-aab` |
| **EAS yerel** | `cd mobile && npm run build:android:preview` (Expo hesabı + imza gerekir) |
| **Gradle yerel** | `mobile/scripts/build-aab-local.ps1` (JDK, Android SDK, keystore) |

Detay: `mobile/docs/play-aab.md`

### CI secrets (`android-aab-mobile.yml`)

- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_STORE_PASSWORD`
- `ANDROID_KEY_PASSWORD`
- `ANDROID_KEY_ALIAS`

EAS bulutu kullanılıyorsa ayrıca Expo token / credentials (projede `credentialsSource: local` — keystore repoda değil, CI secret veya yerel dosya).

### Bilinen engeller

- EAS CLI kurulu değil veya `eas login` yok → bulut build bu makinede çalıştırılamaz; CI veya yerel Gradle yolu kullanılır
- Keystore secret’ları repoda yok (bilinçli)

Durum dosyası: `docs/kanit/asama-9-aab-status.md`

## Kapsam dışı (bilinçli)

- **Firebase** mobil `mobile/` içinde yok; sync yalnızca HTTP hub (`EXPO_PUBLIC_API_URL`) + sqlite outbox
- Push bildirimleri, OAuth, üretim TLS sertifikası bu teslimde zorunlu değil
- Eski `app/` istemcisi ayrı paket; teslim odağı `mobile/` + `backend/`

## Kanıt dosyaları (Aşama 9)

| Dosya | İçerik |
|-------|--------|
| `docs/kanit/asama-9-mobile-contract.json` | Mobil `/v1` sözleşme smoke özeti |
| `docs/kanit/asama-9-aab-status.md` | EAS/CI AAB dry-run durumu |
| `docs/kanit/teslim-checklist.md` | Bu liste |
| `docs/mobil-servis-asamalar.md` | Aşama 1–9 işaretleme |