# Hafta 3 — 6 ajan tartışma özeti

Hedef: çekirdek özellik 1 (mahalle akışı + ilan oluşturma), kamera+offline kısıt prototipi, Firebase + yerel katman, EAS→Play iç test yolu.

| Ajan | İtiraz | Uzlaşı |
| --- | --- | --- |
| Ürün / HCI | Mesaj/detay erken | Mahalle listesi + ilan formu + başarı metni; mesaj Hafta 4 |
| Mimari / veri | Raporda “Room”; Expo’da Room yok | **expo-sqlite** = drafts + cache; AsyncStorage yalnız mahalle/oturum bayrakları |
| Expo / Firebase | Email kayıt sürtünmesi | Anonim auth + mahalle seçimi; yapılandırma yoksa **demo lokal mod** |
| Offline / kamera | Upload kuyruğu karmaşık | Taslak her zaman sqlite; foto opsiyonel; offline’ta `pendingPublish` |
| Play / EAS | Keystore gecikmesi | EAS managed keystore + `eas.json` preview; AAB iç test |
| QA / güvenlik | Gevşek rules / telefon alanı | Formda telefon yok; mahalle filtre zorunlu; Storage auth’lu yazma |

## Çekirdek özellik 1 akışı

`Açılış → mahalle seç → Mahalle (liste) → İlan ver → Yayınla / taslak → İlanlarım`

## Entegrasyon checklist

1. Anonim veya demo oturum
2. Mahalle seçilmeden boş durum
3. Liste yalnız seçili mahalle
4. İhtiyaç turuncu / Teklif yeşil
5. Yayın sonrası liste + İlanlarım
6. Telefon alanı yok
7. Offline taslak (sqlite)
8. Foto seçimi (opsiyonel)
9. Demo modda Firebase olmadan da çalışır
10. EAS / Play notları `docs/play-eas-notlari.md`

Ayrıntılı karar paneli: sohbet ajanı çıktısı (Hafta 3 panel).

## Doğrulama paneli (entegrasyon sonrası)

| Ajan | Bulgu | Uygulanan düzeltme |
| --- | --- | --- |
| QA | 13 checklist PASS; tabs mahalle kilidi zayıf | `(tabs)/_layout` → mahalle yoksa Redirect |
| QA | İlanlarım metni flush ile çelişiyordu | Metin + flush İlanlarım’da |
| Mimari | Legacy `App.tsx` / `index.ts` | Silindi; `main: expo-router/entry` |
| Mimari | SDK 58 kök `splash` şema dışı | Kaldırıldı |
| Mimari | gesture-handler import yok | Root `_layout` import |
| Offline | Flush yalnız Mahalle’de | Bootstrap + Mahalle + İlanlarım |
| Offline | Foto URI geçici | `persistPhoto` → documentDirectory |
