# Hafta 3 — Çekirdek özellik + kısıt prototipi

**Öğrenci:** Harun Bozçal · **No:** 231903017 · **Uygulama:** KomşuKapısı · **Tarih:** 2026-11-30

## 1. Bu hafta hedefim

Çekirdek özellik 1 (mahalle akışı + ilan) çalışsın; kamera+offline kısıt prototipi görünsün; imzalı AAB ve keystore hazır olsun; Play iç test yolu açılsın.

## 2. Ne tamamladım?

| Madde | Kanıt |
| --- | --- |
| Çekirdek özellik 1 | `app/app/(tabs)/` + `docs/kanit/hafta3-02-mahalle.png` |
| Kısıt (kamera/foto) | `docs/kanit/hafta3-03-ilan-foto.png` |
| Kısıt (offline taslak) | `docs/kanit/hafta3-04-offline.png` · `hafta3-05-ilanlarim.png` |
| AI günlüğü ≥6 | `docs/ai-gunlugu.md` (Hafta 3: 9 satır) |
| Keystore | `docs/play-eas-notlari.md` (SHA1/SHA256) · dosya `secrets/` (Git dışı) |
| İmzalı AAB | Yerel `gradlew bundleRelease` denendi; Windows 260-path + Expo native CMake hataları. **EAS cloud build** ile üretilecek |
| Play iç test SS | Play/EAS oturumu sonrası (`hafta3-play-ic-test.png`) |

Board: `docs/kanit/hafta3-kanit-board.png` · hazırlık: `docs/kanit/hafta3-play-hazir.png`

## 3. Zorunlu kanıt checklist

- [x] Çekirdek özellik ekran görüntüleri
- [x] Kişisel kısıt kanıtı (foto + offline)
- [x] İmzalama notu (ayar / sorun / çözüm)
- [ ] İmzalı AAB Play iç testte *(EAS login + build)*
- [ ] Play Console iç test ekran görüntüsü
- [x] AI günlüğü ≥6 + AI düzeltmesi
- [x] ≥3 commit

## 4. AI

Bu hafta ≥6 satır. Örnek: AI “Room zorunlu” → **expo-sqlite**; EAS oturumu yok → yerel keystore + fingerprint.

## 5. Engel / çözüm

| Engel | Çözüm |
| --- | --- |
| EAS / Play oturumu yok | `eas login` sonra `eas build -p android --profile preview` |
| Yerel AAB: path >260 + NDK/SDK 37 | Keystore hazır; AAB’yi EAS cloud’da üret |
| Google Sign-in bu ortamda yok | Play SS kullanıcı hesabıyla |

## 6. Gelecek hafta

1. EAS AAB → iç test + SS  
2. Çekirdek özellik 2  
3. AI kod sorgulama  

## Mimari

UI (Expo Router) → hooks → Repository → expo-sqlite (+ opsiyonel Firebase stub)
