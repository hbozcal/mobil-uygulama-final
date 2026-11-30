# Play Console + EAS / yerel imza (Hafta 3)

## Keystore (oluşturuldu — 2026-11-30)

| Ayar | Değer |
| --- | --- |
| Araç | `keytool` (Android Studio JBR) |
| Dosya | `secrets/komsukapisi-upload.keystore` (**Git’e koyma**) |
| Alias | `komsukapisi` |
| Tip | PKCS12 |
| SHA1 | `15:63:DB:B3:A7:65:D4:89:2D:25:CA:5F:E3:1F:34:F0:54:20:EA:BA` |
| SHA256 | `50:F1:D5:0B:33:16:8E:22:6B:51:6E:55:22:11:78:F3:72:5E:EE:2F:C1:C4:D0:F6:9F:D8:A0:66:51:DF:4D:FA` |
| Yedek | `secrets/` + şifreli USB/cloud |
| Sorun / çözüm | EAS login yoktu → yerel keystore üretildi. Yerel `bundleRelease` Windows path/CMake’de kırıldı → **EAS cloud AAB** |

## AAB (önerilen yol)

```bash
npm i -g eas-cli
eas login
cd app
eas build -p android --profile preview
# AAB hazır olunca Play Console → Testing → Internal testing → yükle
```

Paket: `com.hbozcal.komsukapisi` · `eas.json` preview = AAB

## Play Console iç test

1. [play.google.com/console](https://play.google.com/console) → Create app  
2. Internal testing → Create new release → AAB  
3. Play App Signing kabul  
4. Testers → kendini ekle → SS: `docs/kanit/hafta3-play-ic-test.png`

## Durum

- [x] Keystore + fingerprint notu  
- [x] EAS profil (`app/eas.json`)  
- [ ] Cloud AAB (eas login gerekir)  
- [ ] İç test SS  
