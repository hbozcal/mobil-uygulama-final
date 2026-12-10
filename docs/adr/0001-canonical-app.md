# ADR 0001 — Kanonik mobil uygulama

- **Durum:** Kabul edildi
- **Tarih:** 2026-12-10
- **Bağlam:** Teknik denetim (çift ağaç: `app/` ve `mobile/`)

## Karar

**Kanonik uygulama = `app/`.**

Play / mağaza paketi: `com.hbozcal.komsukapisi` (Alpha 1.0.1 Etkin).  
`mobile/` paketi: `com.hbozcal.komsukapisi.mobile` — ayrı slug, özellik olarak daha az (Firebase/push/konum yok); eğitim/servis iskeleti.

## Gerekçe

| Ölçüt | `app/` | `mobile/` |
|--------|--------|-----------|
| Play paket adı | `com.hbozcal.komsukapisi` | `…komsukapisi.mobile` |
| Sürüm / AAB | 1.0.1 kapalı test | 1.0.0 / ayrı CI artifact |
| Firebase, push, geo, blok/şikâyet | Var | Yok / minimal |
| Vitest (`status`, `merge`) | Taşındı (bu ADR sonrası) | Kaynak |

Denetim sırası yerine plan: önce kanonik karar → CI/test ağı → sonra monorepo.

## `mobile/`’den taşınacaklar

| Öğe | Karar |
|-----|--------|
| `src/lib/status.test.ts`, `merge.test.ts`, `vitest.config.mjs` | **Taşı** → `app/` |
| `src/lib/syncStats.ts` | İsteğe bağlı; gözlemlenebilirlik fazında değerlendir |
| `src/services/api.ts`, `mobileApi.ts` | İncele; `app` istemcisi ile çakışıyorsa **at** veya `packages/api`’ye birleştir |
| `docs/mobil-sifirdan.md`, `docs/play-aab.md` | Arşiv referansı; Play prosedürü `app` dokümanlarına bakılır |
| Çift EAS / `android-aab-mobile.yml` | Kanonik CI `app` workflow; mobile workflow **deprecate** |

## Sonuç durumu

- Geliştirme ve release yalnızca `app/` üzerinden.
- `mobile/` silinmez; `archive/mobile` dalına veya README’de “deprecated” işaretlenene kadar salt okunur referans.
- Monorepo göçünde hedef yol: `apps/mobile` ← bugünkü `app/` içeriği.

## Sonuçlar

- Çift bakım ve yanlış pakete build riski azalır.
- Testler kanonikte koşar; CI tek working-directory kullanır.
- `mobile`’deki iyi parçalar bilinçli taşınmazsa kaybolabilir — taşıma listesi yukarıda.

## İlgili

- Plan: `docs/teknik-denetim-iyilestirme-plani.md`
- Play kanıt: `docs/hafta-4-rapor.md`, paket `com.hbozcal.komsukapisi`
