# KomşuKapısı — tasarım sistemi

Kaynaklar: Figma [`KomsuKapisi — HCI Premium`](https://www.figma.com/design/5S1tVJ48VMAsR8FPHgC5ZG/Untitled) · 21st.dev (Mobile Navigation Tabs, Chip Filter) · ISO 9241-110 · WCAG 2.2 AA · Material 3 / Google Play.

## Renk teorisi

| Rol | Token | Hex | Anlam |
|-----|-------|-----|-------|
| Canvas | `canvas` | `#E8EEE6` | Analog yeşil zemin (mahalle / güven) |
| Soft | `soft` | `#F3F6F2` | Yüzey / logo kutusu |
| Ink | `ink` | `#1C2B24` | Metin + birincil CTA |
| Muted (AA gövde) | `muted` | `#3F5249` | Soft/white üzerinde ≥4.5:1 |
| Caption | `mutedSoft` | `#5C6D64` | Figma ikincil metin |
| İhtiyaç | `need` | `#C45C26` | Sıcak turuncu (aksiyon) |
| Teklif | `offer` | `#2F6F5E` | Deniz yeşili (sunum) |

İhtiyaç/teklif renkleri **asla yer değiştirmez** (HCI tutarlılık + Shneiderman).

## Tipografi

**Inter** (`@expo-google-fonts/inter`): Regular 400 · SemiBold 600 · Bold 700.  
Material type scale’e yakın: display 28 / title 22 / headline 17 / body 15 / label 12 / caption 13.

## Dokunma & hareket (Material / ISO)

- Minimum dokunma: **48dp** (`touch.min`)
- Geçişler: fade (splash/tabs) · slide_from_right (detay) · slide_from_bottom (mahalle seç)
- Süre: 200 / 300 / 450 ms — Material standard easing yaklaşımı
- Tab aktif göstergesi: üst çizgi (Figma + 21st `border-b-2` deseni)

## Erişilebilirlik (WCAG 2.2)

- Metin kontrastı AA hedefli; gövde `muted`, caption `mutedSoft`
- Buton / chip / arama alanı ≥48dp
- `accessibilityLabel` / `accessibilityRole` / `accessibilityState` kritik kontrollerde
- Odak ve durum: seçili filtre/chip `selected`

## ISO 9241-110 eşleme

- Uygunluk / tutarlılık: sabit tür renkleri, 3 sekme
- Hata toleransı: çevrimdışı taslak, geri bildirim toast
- Kullanıcı kontrolü: mahalle değiştir, ilanı tamamla
- Gizlilik: telefon alanı yok (form + detay notu)
