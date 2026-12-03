# Haftalık Rapor – Hafta 3

| | | | |
| --- | --- | --- | --- |
| Öğrenci | Harun Bozçal | Numara | 231903017 |
| Proje | KomşuKapısı | Tarih | 03.12.2026 |
| Depo | https://github.com/hbozcal/mobil-uygulama-final | | |

PDF: `docs/Hafta-3-Rapor.pdf`

## 1. Hedef

Çekirdek özellik 1 (mahalle akışı + ilan oluşturma) çalışsın; kişisel kısıt (kamera + offline taslak) prototipi görünsün; imza anahtarı hazır olsun; Play Console’da uygulama kaydı ve iç test yolu açılsın.

## 2. Dil / teknoloji tercihi (neden bu dil?)

**Seçim:** TypeScript + Expo (React Native) · paket `com.hbozcal.komsukapisi` · Android odaklı.

| Alternatif | Neden seçilmedi |
| --- | --- |
| Saf Kotlin + Jetpack Compose | 6 haftada UI + Room + Play + kısıt aynı anda; öğrenme eğrisi ve kurulum maliyeti yüksek |
| Flutter / Dart | Ders ekosistemi ve önceki hafta Expo iskeletiyle uyumsuz; çift dil maliyeti |
| Saf JavaScript (tipsiz) | İlan/taslak modellerinde tip hataları geç yakalanır |

**Neden TypeScript?**

1. **Tip güvenliği:** `Listing`, `Draft`, `Session` modelleri derleme anında kontrol edilir; offline taslak ve filtre hataları erken yakalanır.  
2. **Expo SDK 58 uyumu:** Kamera (`expo-image-picker`), ağ (`expo-network`), sqlite (`expo-sqlite`), Router tek dilde bağlanır.  
3. **6 haftalık MVP:** Native Kotlin’e göre ekran + Play yolu daha hızlı; Room yerine `expo-sqlite` aynı rolü görür.  
4. **Anlaşılabilir kod:** Final savunmasında AI kodunu sorgulamak TypeScript ile daha net (Hafta 4 hazırlığı).

**Uygulama dili (UI):** Türkçe — hedef kullanıcı mahalle komşusu; mikro metinler suçlamayan Türkçe (HCI).

Bu tercih README ve `app/package.json` ile sabittir; Hafta 3 kodu TypeScript’tir (`npm run typecheck`).

## 3. Çekirdek özellik 1

**Akış:** Açılış → mahalle seç → Mahalle (liste + arama + filtre) ⇄ İlan ver ⇄ İlanlarım → İlan detayı.

| İşlev | Kanıt |
| --- | --- |
| Mahalle listesi | `docs/kanit/hafta3-02-mahalle.png` |
| İlan oluşturma | `docs/kanit/hafta3-03-ilan-foto.png` |
| İlanlarım / tamamla | `docs/kanit/hafta3-05-ilanlarim.png` |
| Detay + arama/filtre | kod: `app/app/(tabs)/`, `ilan/[id].tsx` · commit `c963119` |

Telefon alanı yok; ihtiyaç=turuncu / teklif=yeşil.

## 4. Kişisel kısıt (kamera + offline)

| Adım | Ne oldu | Kanıt |
| --- | --- | --- |
| Kamera / galeri | Opsiyonel foto → `persistPhoto` | `hafta3-03-ilan-foto.png` |
| Offline yayın | `pendingPublish=1` sqlite taslak | `hafta3-04-offline.png` |
| Flush | Ağ gelince Mahalle / İlanlarım / bootstrap | `hafta3-05-ilanlarim.png` |

## 5. Play Console / imza / AAB

| Madde | Durum | Kanıt |
| --- | --- | --- |
| Play uygulama kaydı | Taslak oluşturuldu | Paket `com.hbozcal.komsukapisi` · `docs/play-console-checklist.md` |
| Keystore | Hazır (Git dışı) | `docs/play-eas-notlari.md` · SHA1/SHA256 |
| `eas.json` preview AAB | Hazır | `app/eas.json` |
| Cloud AAB → iç test | **Açık** | EAS login + yükleme bekleniyor |
| İç test SS | **Açık** | Hedef: `docs/kanit/hafta3-play-ic-test.png` |

**İmza notu (ayar / sorun / çözüm):** Yerel `gradlew bundleRelease` Windows MAX_PATH + NDK/CMake’de kırıldı → upload keystore yerelde üretildi; AAB için **EAS cloud** (`eas build -p android --profile preview`) önerildi. Ayrıntı: `docs/play-eas-notlari.md`.

## 6. Hafta içi commitler (≥3)

| Commit | Link |
| --- | --- |
| Çekirdek + kısıt + kanıt | https://github.com/hbozcal/mobil-uygulama-final/commit/54812ddd77a6617bb14babba9fd91d67bf7a7c41 |
| AAB/Play rapor netleştirme | https://github.com/hbozcal/mobil-uygulama-final/commit/8c883f5b9587ff7f446db40afbb1cd7f350c3454 |
| EAS preview + keystore README | https://github.com/hbozcal/mobil-uygulama-final/commit/dd4aacc0931a7d6d82472271ef1b500a4441dbd7 |

Ek (aynı hafta): arama/detay `c963119` · README `42bfb5a` · UI tasarım sistemi `1adc2fe`.

## 7. AI günlüğü (≥6) ve AI düzeltmesi

Kaynak: `docs/ai-gunlugu.md` — Hafta 3’te **9 satır**.

**Örnek düzeltme:** AI “Room + Firebase zorunlu / native Room şablonu” dedi → Expo’da Room yok; **expo-sqlite** drafts+cache seçildi; demo modda Firebase config null iken lokal çalışır.

Diğer düzeltmeler: mesaj ekranını Hafta 4’e erteleme; WorkManager yerine `pendingPublish` + flush; zorunlu foto yerine opsiyonel kamera.

## 8. Mimari (Hafta 3 gerçekleşen)

```
UI (Expo Router) → hooks/session → listingsRepo → expo-sqlite
                                         ↘ Firebase stub (opsiyonel)
```

Hafta 2 planındaki “Room” ifadesi uygulamada **expo-sqlite** ile karşılandı (ajan uzlaşısı: `docs/ajan-tartisma-hafta3.md`).

## 9. Zorunlu kanıt checklist

- [x] Çekirdek özellik ekran görüntüleri  
- [x] Kişisel kısıt kanıtı (foto + offline)  
- [x] İmzalama adımlarının kısa notu  
- [ ] İmzalı AAB iç testte *(EAS login sonrası)*  
- [ ] Play Console iç test ekran görüntüsü  
- [x] ≥3 commit (linkler yukarıda)  
- [x] AI günlüğü ≥6 + en az 1 AI düzeltmesi  
- [x] Dil tercihi gerekçesi (bu rapor §2)  

## 10. Gelecek hafta

1. EAS AAB → dahili test + SS  
2. Çekirdek özellik 2  
3. AI kod sorgulama (≥3 sorun + düzeltme)  
