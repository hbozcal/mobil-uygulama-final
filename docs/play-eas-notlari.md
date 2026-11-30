# Play Console + EAS / yerel imza (Hafta 3)

## Amaç
İmzalı AAB’yi Google Play **iç test** kanalına yüklemek.

## Keystore (oluşturuldu — 2026-11-30)

| Ayar | Değer |
| --- | --- |
| Araç | `keytool` (Android Studio JBR) |
| Dosya | `secrets/komsukapisi-upload.keystore` (Git dışı) |
| Alias | `komsukapisi` |
| Tip | PKCS12 |
| Geçerlilik | ~2054 |
| SHA1 | `15:63:DB:B3:A7:65:D4:89:2D:25:CA:5F:E3:1F:34:F0:54:20:EA:BA` |
| SHA256 | `50:F1:D5:0B:33:16:8E:22:6B:51:6E:55:22:11:78:F3:72:5E:EE:2F:C1:C4:D0:F6:9F:D8:A0:66:51:DF:4D:FA` |
| Yedek | `secrets/` + şifreli USB/cloud; şifre `credentials.local.txt` (Git dışı) |
| Sorun / çözüm | İlk denemede EAS oturumu yoktu → yerel keystore + `gradlew bundleRelease` |

## AAB üretimi

### Yerel (yapıldı)
```bash
cd app
npx expo prebuild -p android
# android/keystore.properties → secrets keystore
cd android
.\gradlew.bat bundleRelease
# çıktı: app/build/outputs/bundle/release/app-release.aab
# kopya: docs/kanit/releases/komsukapisi-1.0.0.aab
```

### EAS (opsiyonel, oturum gerekir)
```bash
npm i -g eas-cli
eas login
cd app
eas build -p android --profile preview
```

## Play Console iç test (hesap girişi gerekir)

1. [Play Console](https://play.google.com/console) → Create app → `KomşuKapısı` · paket `com.hbozcal.komsukapisi`
2. Testing → Internal testing → Create new release → AAB yükle
3. Play App Signing kabul et
4. Testers → kendini ekle → Copy link ile kur
5. Bu ekranın görüntüsünü `docs/kanit/hafta3-play-ic-test.png` olarak kaydet

**Durum:** AAB + keystore hazır. Play Console’da oturum açılmadan yükleme tamamlanamaz (geliştirici hesabı / eğitmen hesabı).

## Rapor kanıtları

- [x] Keystore oluşturma + fingerprint notu
- [x] İmzalı AAB üretimi (yerel)
- [ ] Play iç test kanalı ekran görüntüsü (oturum sonrası)
