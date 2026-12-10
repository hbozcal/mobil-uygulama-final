# Play Console + EAS / yerel imza (güncel)

## Keystore

| Ayar | Değer |
| --- | --- |
| Dosya | `secrets/komsukapisi-upload.keystore` (**Git’e koyma**) |
| Alias | `komsukapisi` |
| Tip | PKCS12 |
| SHA1 | `15:63:DB:B3:A7:65:D4:89:2D:25:CA:5F:E3:1F:34:F0:54:20:EA:BA` |
| SHA256 | `50:F1:D5:0B:33:16:8E:22:6B:51:6E:55:22:11:78:F3:72:5E:EE:2F:C1:C4:D0:F6:9F:D8:A0:66:51:DF:4D:FA` |

## Neden EAS cloud?

Yerel `gradlew bundleRelease` Windows’ta CMake/ninja **260 karakter yol** limitine takılıyor (`cursor-sandbox-cache` + hermes prefab). Play AAB için **EAS cloud build** kullan.

## Senin yapman gereken (tek seferlik giriş)

1. Terminalde:

```bash
cd app
npx eas-cli login --device --non-interactive
```

2. Çıkan `https://expo.dev/oauth/device?user_code=...` linkini tarayıcıda aç → Expo / Google ile onayla.

3. Sonra:

```bash
cd app
npx eas-cli init
npm run build:android:preview
```

4. expo.dev’den `.aab` indir → Play Console → **Dahili test** → yükle.

Yerel imza: `app/credentials.json` + `eas.json` içinde `credentialsSource: local` (şifreler Git’te değil).

## Play hazırlık (kod tarafı — yapıldı)

- [x] Paket `com.hbozcal.komsukapisi`
- [x] `app.config.js` + versionCode
- [x] Geniş medya izinleri bloklandı (Photo Picker)
- [x] Splash / ikon
- [x] Gizlilik metni güncellendi
- [x] Sync hub + Firestore entegrasyonu (Play’de HTTPS URL veya Firebase gerekir; LAN IP olmaz)
- [ ] EAS login (hesap sahibi)
- [ ] Cloud AAB
- [ ] Dahili test SS

Adım adım: [play-yukleme-adim-adim.md](play-yukleme-adim-adim.md)

## OTA / kanallar (Faz 10 docs)

- Profiller: `preview` → kanal `preview`, `production` → kanal `production` (`app/eas.json`)
- OTA adımları, rollback, Sentry DSN: **[eas-ota.md](eas-ota.md)**
- Ücretli `eas build` / `eas update` bu ortamda otomatik çalıştırılmaz; hesap sahibi elle.
