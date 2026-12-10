# KomşuKapısı — Hafta 1–4 Birleşik Rapor

| | |
| --- | --- |
| Öğrenci | Harun Bozçal · **231903017** |
| Ders | Mobil Uygulama Geliştirme — Final |
| Proje | KomşuKapısı |
| Depo | https://github.com/hbozcal/mobil-uygulama-final |
| Tarih | 10.12.2026 |
| PDF | `docs/Hafta-1-2-3-4-Birlesik-Rapor.pdf` |

Bu belge Hafta 1–4 haftalık raporlarını tek pakette sunar. Ayrıntılı tekil PDF’ler: `Hafta-1-Rapor.pdf` … `Hafta-4-Rapor.pdf`.

---

## İçindekiler

1. [Kapak özeti](#kapak-özeti)
2. [Hafta 1 — Problem, persona, kağıt](#hafta-1--problem-persona-kağıt)
3. [Hafta 2 — HCI, mimari, Figma](#hafta-2--hci-mimari-figma)
4. [Hafta 3 — Çekirdek, kısıt, dil, Play](#hafta-3--çekirdek-kısıt-dil-play)
5. [Hafta 4 — Çekirdek 2, AI sorgulama, kapalı test](#hafta-4--çekirdek-2-ai-sorgulama-kapalı-test)
6. [Ortak kanıtlar ve depo](#ortak-kanıtlar-ve-depo)

---

## Kapak özeti

**Tek cümle:** KomşuKapısı, mahalle WhatsApp’ında kaybolan ihtiyaç–teklifi durumlu, numarası gizli ilanlara taşır.

| Hafta | Hedef | Durum |
| --- | --- | --- |
| 1 | Problem, persona, kağıt, Git | Tamam |
| 2 | Ekran akışı, rakip, mimari, Figma, açılış | Tamam |
| 3 | Çekirdek özellik 1 + kamera/offline + imza/Play yolu + dil tercihi | Tamam |
| 4 | Çekirdek özellik 2 + AI kod sorgulama + kapalı test Alpha | Tamam · **1.0.1 Etkin** · opt-in/14g açık |

**Paket:** `com.hbozcal.komsukapisi` · **Stack:** TypeScript + Expo SDK 58 · **Kısıt:** kamera + offline taslak · **Play:** Kapalı test Alpha Etkin (1.0.1)

---

## Hafta 1 — Problem, persona, kağıt

Kaynak: `docs/hafta-1-rapor.md` · PDF: `docs/Hafta-1-Rapor.pdf` · Tarih: 24.11.2026

### Problem

Mahalle gruplarında ihtiyaç/teklif mesajları kaybolur; durum ve tamamlanma belirsizdir. KomşuKapısı ilanı kart + durum olarak tutar.

### Persona (özet)

Ayşe (ihtiyaç) · Mehmet (teklif) · Elif (site asistanı / bildir)

### AI düzeltmeleri

GPS zorunlu → mahalle seçimi; telefon açık → gizli; sohbet duvarı → durumlu ilan.

### Kağıt

`docs/kagit-tasarim.jpg` · `docs/kagit-screens/`

---

## Hafta 2 — HCI, mimari, Figma

Kaynak: `docs/hafta-2-rapor.md` · PDF: `docs/Hafta-2-Rapor.pdf` · Tarih: 25.11.2026

### Ekranlar (≥5)

Açılış → Mahalle → İlan yaz → Detay → Mesaj → İlanlarım  
Figma: https://www.figma.com/design/5S1tVJ48VMAsR8FPHgC5ZG/Untitled

### Fark

Nextdoor / Naberise / Letgo değil; durumlu mahalle ihtiyaç–teklif köprüsü.

### Mimari (plan)

UI → Repository → Firebase + Room (Hafta 3’te Room → **expo-sqlite** olarak uygulandı).

### HCI

İhtiyaç=turuncu · Teklif=yeşil · 3 sekme · telefonsuz form · konum kapalı varsayılan

---

## Hafta 3 — Çekirdek, kısıt, dil, Play

Kaynak: `docs/hafta-3-rapor.md` · PDF: `docs/Hafta-3-Rapor.pdf` · Tarih: 03.12.2026

### Dil tercihi

**TypeScript + Expo** — tip güvenliği, SDK 58 (kamera/ağ/sqlite/router), 6 haftalık MVP hızı. Kotlin/Flutter/JS elendi. UI dili Türkçe.

### Çekirdek + kısıt

Mahalle listesi + ilan + detay + arama/filtre · kamera/galeri · offline `pendingPublish` + flush  
Kanıt: `docs/kanit/hafta3-01…05.png`

### Play / imza

Keystore hazır · `eas.json` preview AAB · Play uygulama kayıtlı · AAB yolu netleştirildi

### Örnek commitler

- https://github.com/hbozcal/mobil-uygulama-final/commit/54812ddd77a6617bb14babba9fd91d67bf7a7c41  
- https://github.com/hbozcal/mobil-uygulama-final/commit/8c883f5b9587ff7f446db40afbb1cd7f350c3454  
- https://github.com/hbozcal/mobil-uygulama-final/commit/dd4aacc0931a7d6d82472271ef1b500a4441dbd7  

---

## Hafta 4 — Çekirdek 2, AI sorgulama, kapalı test

Kaynak: `docs/hafta-4-rapor.md` · PDF: `docs/Hafta-4-Rapor.pdf` · Tarih: 10.12.2026

### Çekirdek özellik 2

Yanıt → sahip kabulü → tamamla · düzenle/geri çek · şikâyet/engelle · favori + `komsukapisi://ilan/{id}`  
Faz 1–5 tamam (`docs/fazlar.md`). Ayrı sohbet odası yok — durumlu yanıt ilan detayında.

### AI kod sorgulama (örnek)

Bearer oturum (spoof engeli) · monoton durum birleşimi · CSAE → kategori Seyahat ve Yerel · GitHub Actions AAB · Opera CDP

### Play kapalı test

Alpha **Etkin** · AAB **1.0.1** · 10 Ara 10:26 belirli testerlara açık  
Kanıt: `docs/kanit/closed-testing-active-opera.png`  
Katılım: https://play.google.com/apps/testing/com.hbozcal.komsukapisi  
Kalan: ≥12 opt-in × 14 gün (üretim önkoşulu)

### Örnek commitler

- https://github.com/hbozcal/mobil-uygulama-final/commit/1688286  
- https://github.com/hbozcal/mobil-uygulama-final/commit/4a93fad  
- https://github.com/hbozcal/mobil-uygulama-final/commit/05e154a  

---

## Ortak kanıtlar ve depo

| Belge | Yol |
| --- | --- |
| AI günlüğü | `docs/ai-gunlugu.md` |
| HCI | `docs/hci-shneiderman.md` |
| Fazlar | `docs/fazlar.md` |
| Play / EAS | `docs/play-eas-notlari.md` · `docs/play-console-checklist.md` |
| Gizlilik | `docs/gizlilik-politikasi.md` |
| Tasarım sistemi | `design/DESIGN-SYSTEM.md` |
| Öğrenci kılavuzu | `docs/Final_Projesi_Ogrenci_Kilavuzu.pdf` |

**Depo (public):** https://github.com/hbozcal/mobil-uygulama-final
