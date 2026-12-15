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
2. URL (push sonrası; HTML tercih):  
   `https://hbozcal.github.io/mobil-uygulama-final/gizlilik.html`  
   yedek: `https://github.com/hbozcal/mobil-uygulama-final/blob/master/docs/gizlilik.html`  
   Markdown: `docs/gizlilik-politikasi.md`
3. Kaydet.

**2026-12-10 güncelleme (Faz 10):** Metin e-posta doğrulama + telefon bayrağı + KVKK md. 10/11 ile genişletildi. Play’de URL’yi HTML’e çevirip Data safety’de e-posta (Personal info) toplandığını işaretle; telefon numarası kalıcı toplanmıyor (yalnızca verified flag).

**2026-12-10 Opera CDP (başarılı kaydet):**

| Alan | Sonuç | Kanıt |
| --- | --- | --- |
| Satıcı durumu | **Hayır** seçildi → *Değişiklik kaydedildi* | `docs/kanit/f10-trader-status-opera.png` |
| Gizlilik URL | `…/blob/master/docs/gizlilik.html` kaydedildi | `docs/kanit/f10-privacy-policy-opera.png` |
| Yayın özeti | 2 değişiklik taslakta; hızlı kontrol «1 sorun / ~13 dk» | `docs/kanit/f10-publishing-overview-opera.png` |

Kalan (elle): Yayınlama özeti → **incelemeye gönder** (hızlı kontrol bitince). GitHub blob Play’in «standart sayfa» kuralına takılırsa yedek: `https://hbozcal.github.io/mobil-uygulama-final/gizlilik.html` veya raw HTML. Data safety beyanları daha önce tamam (e-posta kişisel bilgi; telefon kalıcı toplanmıyor).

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
| Veri toplanıyor mu? | Evet (yerel / opsiyonel API) |
| Satış? | Hayır |
| Reklam için paylaşım? | Hayır |
| Konum | Varsayılan toplanmaz; isteğe bağlı eşleme, yuvarlanır |
| Fotoğraf | Opsiyonel, ilan için |
| E-posta | Hesap doğrulama (ilanlarda gösterilmez) |
| Telefon numarası | Kalıcı toplanmaz; yalnız doğrulandı bayrağı |
| Şifreleme | HTTPS (uzak kullanılırsa) + SecureStore token |
| Silme isteği | Uygulama silinince yerel veri; uygulama içi silme Faz 10 pending |

## 7. Mağaza girişi (kısa) — Hafta 5 güncelleme

- Metinler (kısa/uzun): `docs/play-magaza-varliklari.md`
- Kısa: `Mahallende ihtiyaç ve teklif — numarasız, komşuna yakın.`
- Uzun: gelen kutusu, KVKK, çevrimdışı taslak, afet banner (varsa)
- ASO anahtar kelimeler: `docs/hafta-5-aso.md`
- İkon: `app/assets/icon.png`
- Telefon SS: `docs/kanit/hafta3-0*.png` + mümkünse gelen kutusu ekranı (en az 2)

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
