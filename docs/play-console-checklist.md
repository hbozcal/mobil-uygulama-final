# Play Console — KomşuKapısı hızlı doldurma (Hafta 3)

**Durum (2 Ara 2026):** Uygulama oluşturuldu · paket doğru · taslak.

| Alan | Değer |
| --- | --- |
| Uygulama | Komşu kapısı |
| Paket | `com.hbozcal.komsukapisi` |
| Hesap | PALA STÜDYO |
| Durum | Taslak |

Dashboard’da **Uygulamanızın kurulumunu tamamlayın → Görevleri görüntüle**.

---

## 1. Gizlilik politikası

1. Aç: **Gizlilik politikasını ayarlayın**
2. URL (dosyayı GitHub’a push ettikten sonra):  
   `https://github.com/hbozcal/mobil-uygulama-final/blob/master/docs/gizlilik-politikasi.md`  
   (Google reddederse GitHub Pages veya public HTML kullan.)
3. Kaydet.

Kaynak dosya: `docs/gizlilik-politikasi.md`

## 2. Oturum açma bilgileri (App access)

- **Tüm işlevler özel hesap olmadan kullanılabilir** seç.
- Demo oturum otomatik; testçi login’i gerekmez.
- Kaydet.

## 3. Reklam

- **Hayır**, uygulamada reklam yok.
- Kaydet.

## 4. İçerik derecelendirme

1. IARC anketini başlat.
2. Kategori: **Utility / Productivity** (veya Communication / Social — mahalle yardım).
3. Şiddet / cinsellik / uyuşturucu / kumar: **Hayır**.
4. Kullanıcı etkileşimi: kullanıcı ilan metni paylaşabilir → “Users can interact” benzeri soruda **evet** (metin).
5. Anketi bitir → derecelendirmeyi uygula.

## 5. Hedef kitle

- Hedef yaş: **18+** (veya 13+; çocuk odaklı değil).
- “Çocuklara yönelik değil” / Attractive to children: **Hayır**.
- Kaydet.

## 6. Veri güvenliği (Data safety)

| Soru | Cevap |
| --- | --- |
| Veri toplanıyor mu? | Evet (yerel / opsiyonel) |
| Satış? | Hayır |
| Reklam için paylaşım? | Hayır |
| Konum | Toplanmaz (mahalle seçimi manuel) |
| Fotoğraf | Opsiyonel, ilan için; cihazda |
| Kişisel iletişim (telefon) | Toplanmaz |
| Şifreleme | HTTPS (uzak kullanılırsa) |
| Silme isteği | Uygulama silinince yerel veri gider |

## 7. Mağaza girişi (kısa)

- Kısa açıklama: `Mahallede ihtiyaç ve teklif; WhatsApp’ta kaybolmadan.`
- Tam açıklama: README’deki “Neden” özeti.
- İkon: `app/assets/icon.png`
- Telefon SS: `docs/kanit/hafta3-0*.png` (en az 2)

## 8. Dahili test + AAB (kritik kanıt)

```bash
npm i -g eas-cli
eas login
cd app
eas build -p android --profile preview
```

1. Build bitince AAB indir.
2. Play → **Test et ve yayınla → Dahili test → Yeni sürüm oluştur** → AAB yükle.
3. Kendini tester ekle → davet linki.
4. SS al → `docs/kanit/hafta3-play-ic-test.png`

Keystore notu: `docs/play-eas-notlari.md` · dosya `secrets/`

## 9. Kapalı test / üretim

**Hafta 4:** Alpha kapalı test **Etkin** · AAB **1.0.1** · 10 Ara 2026 10:26 (Opera SS: `docs/kanit/closed-testing-active-opera.png`).

Üretim önkoşulu (kişisel hesap): **≥12 tester opt-in × 14 gün**.

---

## Rapor 3’e yazılacak kanıtlar

- [x] Uygulama kaydı + paket adı SS (dashboard)
- [ ] İç test kanalı SS (`hafta3-play-ic-test.png`)
- [x] İmza notu (`play-eas-notlari.md`)
- [ ] AAB yüklendi notu
