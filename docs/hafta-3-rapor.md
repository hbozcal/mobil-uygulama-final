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
| AI günlüğü ≥6 | `docs/ai-gunlugu.md` (Hafta 3: 7 satır) |
| Keystore | `docs/play-eas-notlari.md` (SHA1/SHA256) · dosya `secrets/` |
| İmzalı AAB | `docs/kanit/releases/komsukapisi-1.0.0.aab` |
| Play iç test SS | Play hesabı girişi sonrası eklenecek (`hafta3-play-ic-test.png`) |

Tam board: `docs/kanit/hafta3-kanit-board.png` · interaktif: `docs/kanit/hafta3-demo.html`

## 3. Zorunlu kanıt checklist

- [x] Çekirdek özellik ekran görüntüleri
- [x] Kişisel kısıt kanıtı (foto + offline)
- [x] İmzalama notu (ayar / sorun / çözüm)
- [x] İmzalı AAB üretildi
- [ ] Play Console iç test ekran görüntüsü *(oturum açılınca)*
- [x] AI günlüğü ≥6 + AI düzeltmesi
- [x] ≥3 commit (bu haftanın push’u)

## 4. AI

Bu hafta 7 satır eklendi. Örnek düzeltme: AI “Room zorunlu” dedi → Expo’da **expo-sqlite**; tabs mahalle kilidi ve flush kapsamı ajan QA sonrası düzeltildi.

## 5. Engel

EAS / Play Console oturumu bu ortamda yok (Google Sign-in). AAB yerel üretildi; yükleme için geliştirici hesabı ile Console’a girmek şart.

## 6. Gelecek hafta

1. AAB’yi iç teste yükle + SS
2. Çekirdek özellik 2
3. AI kod sorgulama (3 sorun)

## Mimari not

UI (Expo Router) → hooks → Repository → expo-sqlite (+ opsiyonel Firebase stub)
