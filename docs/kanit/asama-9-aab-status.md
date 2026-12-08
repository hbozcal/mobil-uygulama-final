# Aşama 9 — AAB dry-run durumu

Oluşturulma: 2026-12-07 (yerel makine)

## EAS CLI

| Kontrol | Sonuç |
|---------|--------|
| Global `eas` komutu | **Yok** — PATH’te tanımlı değil |
| `npx eas-cli@latest whoami` | Çalışır; çıktı: **Not logged in** |
| Sonuç | Bu makinede EAS bulut build **bloklu** (giriş yok); stage başarısız sayılmaz |

Öneri: `npm i -g eas-cli` veya `npx eas-cli login` (öğretmen/CI hesabı ile).

## Repo yapılandırması

| Öğe | Durum |
|-----|--------|
| `mobile/eas.json` | Var — `preview` / `production` AAB, `credentialsSource: local` |
| `.github/workflows/android-aab-mobile.yml` | Var — `workflow_dispatch`, artifact `komsukapisi-mobile-aab` |
| `mobile/scripts/apply-release-signing.mjs` | Var |
| `mobile/scripts/build-aab-local.ps1` | Var |
| `mobile/docs/play-aab.md` | Var |

## GitHub Actions secrets (android-aab-mobile.yml)

Zorunlu (workflow içinde keystore yoksa build fail):

1. `ANDROID_KEYSTORE_BASE64`
2. `ANDROID_STORE_PASSWORD`
3. `ANDROID_KEY_PASSWORD`
4. `ANDROID_KEY_ALIAS`

Secret’lar repoda tutulmaz; workflow ilk adımda base64 keystore yazar.

## Yerel dry-run (bu oturumda çalıştırılmadı)

Tam AAB üretimi JDK 17, Android SDK, upload keystore gerektirir. CI veya `mobile/scripts/build-aab-local.ps1` ile doğrulanır.

```bash
cd mobile && npm run typecheck
cd mobile && npx expo config --type public
# CI: GitHub → Actions → Android AAB (mobile) → Run workflow
```