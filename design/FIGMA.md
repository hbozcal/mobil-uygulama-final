# Figma’da KomşuKapısı tasarımı

## Açık dosya (Opera / Figma web)

https://www.figma.com/design/5S1tVJ48VMAsR8FPHgC5ZG/Untitled

Üstteki adı `KomşuKapısı` yap.

## Hızlı tamamlama (web Figma)

Web Figma’da **Import plugin from manifest** masaüstü uygulamaya göre kısıtlı. Bu yüzden 6 hazır telefon ekranı PNG üretildi:

`design/figma-screens/`

| Dosya | Ekran |
| --- | --- |
| `01-acilis.png` | Açılış |
| `02-mahalle.png` | Mahalle akışı |
| `03-ilan-yaz.png` | İlan yaz |
| `04-detay.png` | İlan detay |
| `05-mesaj.png` | Mesaj |
| `06-ilanlarim.png` | İlanlarım |

### Adımlar

1. Figma dosyasını aç (yukarıdaki link).
2. `figma-screens` klasöründeki PNG’leri canvas’a sürükle.
3. Her görseli iPhone 13/14 (390×844) frame’e yerleştir veya **Frame selection**.
4. Soldan sağa diz.
5. **Prototype** bağları:
   - Açılış Devam → Mahalle
   - Mahalle kart → Detay
   - İlan ver sekmesi → İlan yaz
   - Yayınla → Mahalle
   - Yanıtla → Mesaj
   - Mesaj → İlanlarım
   - Tamamlandı → Mahalle
6. **▶ Present** ile oyna.
7. **Share → Copy link** → `docs/hafta-2-rapor.md` güncelle.

## Masaüstü + eklenti

1. **Open in desktop app**
2. Plugins → Development → Import plugin from manifest…
3. `design/figma-plugin/manifest.json` → Run

## Yardımcı

`design/figma-baslat.bat` — Opera’da yeni dosya + eklenti klasörü.
