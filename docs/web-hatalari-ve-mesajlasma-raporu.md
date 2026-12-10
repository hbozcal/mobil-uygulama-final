# Web hataları, iyileştirmeler ve mesajlaşma raporu

Tarih: 2026-12-10 · Kaynak: localhost Expo web (görseller 1–6)

## 1. Yayın mesajı (görsel 6) — düzeltildi

| Önce | Sonra |
|------|--------|
| Form doluyken bile “İlanın mahallene düştü.” kalıyordu | Toast yalnızca `publishListing` başarısından sonra **“Yayınlandı”** |
| Yeni ilan yazılırken eski toast silinmiyordu | Alan değişince / 4 sn sonra toast kapanır |

Dosya: `app/app/(tabs)/ilan-ver.tsx`

---

## 2. Görseller 1–5 — hata kök nedeni

Hepsi aynı aile: **React DOM `validateDOMNesting`** → web’de `<button>` içinde `<button>` yasak.

| # | LogBox özeti | Kök neden | Dosya |
|---|--------------|-----------|--------|
| 1 | `<button>` cannot be descendant of `<button>` | `ListingCard` dış `Pressable` (`accessibilityRole="button"`) + iç favori `Pressable` | `src/components/ListingCard.tsx` |
| 2–3, 5 | `validateDOMNesting` / Pressable stack | Aynı nesting; LogBox “1/2”–“2/2” çift kaydı | react-native-web → react-dom |
| 4 | nested `<button>` + `ilanlarim.tsx` | `Link asChild` + `Pressable role=button` (Expo Router web’de çift etkileşimli düğüm) | `app/(tabs)/ilanlarim.tsx` |

**Neden sadece web?** Native’de `Pressable` native view’dır; HTML düğüm kuralları yok. `react-native-web` `accessibilityRole="button"` → gerçek `<button>`.

### Yapılan somut düzeltmeler

1. **ListingCard:** Kart gövdesi `View`; başlık/açıklama tıklaması ayrı `Pressable`; favori kardeş (iç içe değil).
2. **ilanlarim:** `Link asChild` kaldırıldı → tek `Pressable` + `router.push('/ilerleme')`.

### Ek önerilen iyileştirmeler (henüz yapılmadı)

| Öncelik | İş | Neden |
|---------|-----|--------|
| P0 | Web smoke: Mahalle / İlanlarım / favori açık feed | Nesting regressyonu yakalamak |
| P1 | Ortak kural: kartta aksiyon varsa dış sarmalayıcı `View`; tek `role="button"` | Yeni kartlarda tekrar etmesin |
| P1 | `Link asChild` + `Pressable` web’de yasak veya lint | Aynı LogBox’ı önler |
| P2 | Dev’de LogBox’ı ignore etmeyip CI’da `console.error` assert | Hydration/nesting erken fail |
| P2 | Favori: `hitSlop` + `e.stopPropagation` dokümantasyonu | Kart + ikon tıklama çakışması |

---

## 3. Mesajlaşma iyileştirme raporu

Bugün model: ilan detayında **tek seferlik yanıt listesi** (`Yanıtla` / `Yardım edebilirim`), telefon scrub, sahip “yanıtı kabul et”. Ayrı **konuşma / inbox** yok.

### Kısa vadede (1–2 sprint)

1. **Kabul sonrası thread:** Seçilen komşu + sahip için ilan altında sıralı mesaj zinciri (gönderen, saat, metin).
2. **Okundu / yeni yanıt rozeti:** İlanlarım ve detayda “X yeni yanıt”.
3. **Hazır şablonlar:** “Ne zaman uygun?”, “Kapıda bırakabilirim” — telefonsuz hızlı yanıt.
4. **Push:** Yalnızca kendi ilanına yanıt + kabul edildiğinde karşı tarafa bildirim (mevcut push iskeletiyle).
5. **Boş durum UX:** Yanıt yokken sahip için “Paylaş” CTA; yanıtlayanda karakter limiti + scrub geri bildirimi.

### Orta vadede

6. **Gelen kutusu sekmesi:** Tüm thread’ler; ilan başlığı + son mesaj + göreli zaman.
7. **Yazıyor… / çevrimdışı kuyruk:** Mesaj draft + net gelince gönder (ilan draft modeline benzer).
8. **Güvenlik paneli:** Thread içinde tekrarlayan numara/IBAN uyarısı; şikâyet tek dokunuş (detaydaki şikâyet ile birleştir).
9. **Buluşma önerisi (opsiyonel):** Saat/yer metin şablonu — konum pini değil, mahalle düzeyinde metin.

### Bilinçli olarak dışarıda bırakılanlar

- WhatsApp’a otomatik düşme (ürün vaadi: uygulama içi kalmak).
- Tam sohbet uygulaması (ses, grup, dosya) — mahalle MVP kapsamını şişirir.

### Başarı ölçütleri (öneri)

- Yanıt → kabul → en az 1 follow-up mesaj oranı
- Thread başına telefon scrub tetiklenme sayısı (hedef: düşük / kullanıcı düzeltmesi yüksek)
- “Yanıt gelmedi” şikâyeti vs push açma oranı

---

## 4. Özet aksiyon listesi

- [x] Yayın toast: sadece başarıda “Yayınlandı”
- [x] ListingCard nested button
- [x] ilanlarim Link/Pressable nesting
- [ ] Inbox + thread (ürün kararı)
- [ ] Web nesting lint / smoke test
