# Haftalık Rapor – Hafta 4

| | | | |
| --- | --- | --- | --- |
| Öğrenci | Harun Bozçal | Numara | 231903017 |
| Proje | KomşuKapısı | Tarih | 10.12.2026 |
| Depo | https://github.com/hbozcal/mobil-uygulama-final | | |

PDF: `docs/Hafta-4-Rapor.pdf`

## 1. Hedef

Çekirdek özellik 2 (yanıt → kabul → tamamla + düzenle/geri çek + güven) çalışsın; AI kod sorgulama (≥3 sorun + düzeltme) belgelensin; imzalı AAB **1.0.1** kapalı test (Alpha) kanalında **yayınlansın**.

## 2. Durum özeti (bu hafta bitti / kaldı)

| Madde | Durum |
| --- | --- |
| Çekirdek özellik 2 (ilan yaşam döngüsü + yanıt) | **Tamam** |
| Faz 1–5 (auth, medya, güven, ölçek, cilalama) | **Tamam** — `docs/fazlar.md` |
| AAB 1.0.1 / versionCode 2 | **Tamam** — CI + `docs/kanit/releases/komsukapisi-1.0.1.aab` |
| Play içerik beyanları + mağaza girişi | **Tamam** (Opera kanıtları) |
| Kapalı test Alpha yayın | **Tamam** — Etkin · 1.0.1 · 10 Ara 10:26 |
| AI kod sorgulama (≥3) | **Tamam** — §7 + `docs/ai-gunlugu.md` |
| ≥12 tester opt-in + 14 gün | **Açık** (üretim kilidi; Hafta 5–6) |
| Tam sohbet / mesaj odası UI | Bilinçli kapsam dışı (yanıt ilan detayında) |

## 3. Çekirdek özellik 2

**Akış:** İlan detayı → yanıt yaz / “Yardım edebilirim” → sahip kabul eder → güvenlik CTA → tamamla; sahip düzenler veya geri çeker.

| İşlev | Kanıt |
| --- | --- |
| Yanıt + durum `responded` | `app/app/ilan/[id].tsx` · `respondToListing` |
| Sahip kabulü | `acceptResponseByOwner` · Faz 2 |
| Düzenle / geri çek | `/ilan/[id]/duzenle` · `withdrawListing` |
| Şikâyet / engelle | `reportsApi` · `blocks` · Faz 3 |
| Favori + paylaşım deep link | `favorites` · `komsukapisi://ilan/{id}` · Faz 5 |
| Cihazlar arası sync / outbox | `backend/` · `syncRepo` · monoton durum |

Telefon alanı yok; yanıt uygulama içinde kalır (HCI). Figma’daki “Mesaj” ekranı ayrı sohbet odası değildir — ürün kararı: **ilan üstünde durumlu yanıt**.

## 4. Play Console — kapalı test

| Madde | Durum | Kanıt |
| --- | --- | --- |
| Paket | `com.hbozcal.komsukapisi` | Play uygulama kaydı |
| AAB | 1.0.1 / versionCode 2 | `docs/kanit/releases/komsukapisi-1.0.1.aab` |
| Kanal | Kapalı test · Alpha · **Etkin** | `docs/kanit/closed-testing-active-opera.png` |
| Kullanılabilirlik | Belirli test kullanıcılarına açık (10 Ara 10:26) | aynı SS |
| Ülke | 1 (TR) | kanal özeti |
| Gönderim | Kapalı test + mağaza girişi + içerik + ayarlar · **Yayınlandı** (10 Ara 10:17) | Operaim etkinliği (Opera) |
| Kategori düzeltmesi | Sosyal → **Seyahat ve Yerel** (CSAE engeli) | `store-settings-opera.png` |
| Tester listeleri | E-posta listeleri + katılım bağlantısı | `closed-testers-opera.png` |

**Kişisel hesap kuralı (kalan):** ≥12 tester opt-in × **14 gün** dolmadan üretim / açık test yolu açılmaz. Saat, Alpha’nın kullanıma sunulduğu **10.12.2026 10:26** itibarıyla işlemeye başlar; opt-in sayısı Play’de takip edilir.

## 5. Hafta içi commitler (≥3)

| Commit | Link |
| --- | --- |
| Sync/outbox + AAB CI | https://github.com/hbozcal/mobil-uygulama-final/commit/1688286 |
| Mobil v1 API + istemci + testler | https://github.com/hbozcal/mobil-uygulama-final/commit/4a93fad |
| AAB CI imza / SDK düzeltmeleri | https://github.com/hbozcal/mobil-uygulama-final/commit/ac6babe |
| Faz 1–5 Play 1.0.1 | https://github.com/hbozcal/mobil-uygulama-final/commit/05e154a |

## 6. AI günlüğü (≥6) — Hafta 4 satırları

Kaynak: `docs/ai-gunlugu.md` — Hafta 4’te **≥6 satır** eklendi.

Özet temalar: Bearer oturum (spoof engeli), monoton durum birleşimi, CSAE kategori, GitHub Actions AAB (EAS yok), Opera CDP (Cursor tarayıcı değil), sohbet yerine durumlu yanıt.

## 7. AI kod sorgulama (≥3 sorun + düzeltme)

| # | AI önerisi / üretilen kod | Sorun | Benim düzeltmem |
| --- | --- | --- | --- |
| 1 | İstemciden `authorId` göndermek yeterli | Kimlik spoof / sahte yanıt | `POST /v1/session` → Bearer; sunucu `authorId`/`fromUserId` token’dan |
| 2 | Çakışmada “son yazan kazanır” veya durum geri alınabilir | Offline + iki cihaz; tamamlanma kaybolur | Monoton rank: open → responded → completed; yanıtlar id birleşimi |
| 3 | Mağaza kategorisi **Sosyal** | CSAE / çocuk güvenliği engeli; kapalı test kilit | Kategori **Seyahat ve Yerel**; beyanlar + listing tamam |
| 4 | Yalnız EAS cloud AAB | Bu ortamda EAS login yok; Windows yerel bundle kırılgan | GitHub Actions imzalı AAB + `docs/kanit/releases/` |
| 5 | Ayrı sohbet / mesaj odası (çekirdek 2) | HCI bellek yükü; numara sızma riski | İlan detayında yanıt + kabul; telefon yok |
| 6 | Play otomasyonu Cursor/Playwright tarayıcı | Hocanın Opera şartı / oturum kopması | Opera GX CDP `:9222` + ham DevTools |

## 8. Mimari (Hafta 4 gerçekleşen)

```
UI (Expo Router) → listingsRepo / syncRepo → expo-sqlite + outbox
                         ↘ HTTP /v1 (Bearer) → backend SQLite + SSE
```

Faz ekranı: `/ilerleme` — 1–5 tamam.

## 9. Zorunlu kanıt checklist

- [x] Çekirdek özellik 2 (yanıt / kabul / tamamla / düzenle)  
- [x] AI kod sorgulama ≥3 + AI günlüğü ≥6  
- [x] İmzalı AAB 1.0.1  
- [x] Kapalı test Alpha Etkin SS (`closed-testing-active-opera.png`)  
- [x] ≥3 commit (linkler yukarıda)  
- [ ] ≥12 tester opt-in + 14 gün *(üretim önkoşulu; sonraki haftalar)*  

## 10. Gelecek hafta (Hafta 5)

1. Tester davet linkini paylaş → opt-in sayısı ≥12  
2. Test planı + ASO / mağaza metinleri cilası  
3. 14 günlük kapalı test takibi  
