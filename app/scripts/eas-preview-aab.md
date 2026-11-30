# EAS preview AAB (Hafta 3)

```bash
npm i -g eas-cli
eas login
cd app
eas build -p android --profile preview
```

Çıktı AAB’yi Play Console → Testing → Internal testing’e yükle.  
Keystore yedeği: `../secrets/` (Git dışı). Fingerprint: `docs/play-eas-notlari.md`.
