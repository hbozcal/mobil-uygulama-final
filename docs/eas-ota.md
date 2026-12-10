# EAS Build + OTA (Faz 10)

Kanonik uygulama: `app/`. Ücretli cloud build bu belgede **çalıştırılmaz**; adımlar hesap sahibi için.

## Profiller (`app/eas.json`)

| Profil | Kanal | Amaç |
| --- | --- | --- |
| `development` | `development` | Dev client |
| `preview` | `preview` | Dahili / kapalı test AAB |
| `production` | `production` | Mağaza AAB + OTA production |

`credentialsSource: local` → `app/credentials.json` + `secrets/` (Git dışı). Ayrıntı: [play-eas-notlari.md](play-eas-notlari.md).

`app.config.js`: `runtimeVersion.policy = appVersion` (aynı `version` üzerinde OTA; native değişince yeni binary).

## Tek seferlik kurulum

```bash
cd app
npx eas-cli login
npx eas-cli init          # EAS_PROJECT_ID / updates.url
```

EAS Secrets (isteğe bağlı):

- `EXPO_PUBLIC_SENTRY_DSN` veya `SENTRY_DSN` — gerçek DSN; yoksa Sentry init atlanır
- `EXPO_PUBLIC_API_URL` / Firebase `EXPO_PUBLIC_*` — üretim HTTPS

## Binary build (ücretli kota — elle)

```bash
cd app
npm run build:android:preview     # kanal: preview
# veya
npm run build:android             # kanal: production
```

Build bitince AAB’yi Play → test kanalına yükle. Bu repoda ajan **ücretli build başlatmaz**.

## OTA güncelleme

JS-only değişiklikler (native modül / izin / `runtimeVersion` kırılmazsa):

```bash
cd app
npx eas-cli update --channel preview --message "preview: kısa not"
npx eas-cli update --channel production --message "prod: kısa not"
```

Rollback: Expo dashboard → Updates → önceki yayın / veya yeni `eas update` ile önceki commit’e publish.

## Sentry (opsiyonel)

```bash
cd app
# zaten bağımlılık: @sentry/react-native
# .env veya EAS Secret:
# EXPO_PUBLIC_SENTRY_DSN=https://…@o….ingest.sentry.io/…
```

- Init: `app/src/lib/sentry.ts` — DSN yoksa no-op
- Hatalar: `reportSilent` + `AppErrorBoundary` → `captureException`
- Plugin: `app.json` → `@sentry/react-native` (native; DSN yine env)

Sahte DSN koyma.

## Kontrol listesi

- [x] `preview` + `production` profilleri + channel
- [x] `expo-updates` + `runtimeVersion`
- [x] Sentry opsiyonel wiring + `.env.example`
- [ ] `eas login` / `eas init` (hesap sahibi)
- [ ] İlk preview AAB (ücretli)
- [ ] İlk `eas update --channel preview` denemesi
- [ ] Production OTA + rollback kanıtı
