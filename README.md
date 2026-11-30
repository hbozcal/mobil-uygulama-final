# KomşuKapısı

Mahalle WhatsApp kaosuna alternatif: ihtiyaç / teklif ilanları, gizli numara, tamamlanınca kapanış.

**Öğrenci:** Harun Bozçal · **No:** 231903017  
**Depo:** https://github.com/hbozcal/mobil-uygulama-final

## Klasör

| Yol | Ne |
| --- | --- |
| `docs/` | Hafta 1–3 raporları, AI günlüğü, HCI, mimari, EAS/Play, ajan tartışması |
| `design/` | HTML prototip, ekran PNG’leri, Figma notu |
| `app/` | Expo SDK 58 + Expo Router (çekirdek özellik + kısıt) |

## Çalıştırma

```bash
cd app
npm install
npm start
npm run typecheck
```

Giriş: `expo-router/entry` · Rotalar: `app/app/` · Veri: `app/src/` (sqlite repository)

## Hafta 3 entegrasyonlar

- **Çekirdek:** mahalle seç → liste → ilan ver → ilanlarım
- **Kısıt:** kamera/galeri + offline taslak (`pendingPublish` → otomatik flush)
- **Veri:** expo-sqlite (Room karşılığı); Firebase opsiyonel stub
- **Play:** `app/eas.json` + `docs/play-eas-notlari.md`

## Hafta 2 kanıt — Figma

https://www.figma.com/design/5S1tVJ48VMAsR8FPHgC5ZG/Untitled  

Share → *Anyone with the link can view* · Sayfa: `KomsuKapisi — HCI Premium` · **Play** = Prototype

## Teslim dosyaları

- `docs/Hafta-1-Rapor.pdf` / `docs/Hafta-2-Rapor.pdf`
- `docs/hafta-3-rapor.md` · `docs/ai-gunlugu.md`
- `design/prototype.html` · `design/ekran-akisi.png`

## Mimari

UI (Expo Router) → hooks → Repository → expo-sqlite (+ opsiyonel Firebase)

## Kişisel kısıt

Kamera + offline taslak (prototip entegre).
