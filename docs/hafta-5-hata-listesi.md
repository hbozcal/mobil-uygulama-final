# Hafta 5 — Hata listesi ve düzeltmeler (T2)

**Format:** Açık hatalar + bu hafta **kodda düzeltilen 3 madde** (dosya referansları).

## Açık / bilinen (kabul edilen sınırlar)

| ID | Özet | Etki | Plan |
| --- | --- | --- | --- |
| H-01 | Tam push bildirimi sunucu gerektirir | Orta | Faz 11+ backend |
| H-02 | Ayrı sohbet odası UI yok | Düşük | Ürün kararı: ilan + gelen kutusu |
| H-03 | Üretim yayını 14 gün opt-in kuralı | Süreç | `docs/kanit/kapali-test-14gun-takip.md` |
| H-04 | Play özellik grafiği 1024×500 eksik | Mağaza | Tasarım Hafta 6 |

## Bu hafta düzeltilen (≥3)

| ID | Sorun | Önce | Sonra | Dosyalar |
| --- | --- | --- | --- | --- |
| **FIX-1** | Gelen kutusunda okunmamış varken alt sekmede rozet yoktu; kullanıcı yanıtı fark etmiyordu | Yalnız İlanlarım kartında sayaç | **Gelen kutusu** sekmesinde `tabBarBadge` (9+ üst sınır) + erişilebilirlik etiketi | `app/app/(tabs)/_layout.tsx`, `app/src/lib/inboxThreads.ts` (`totalInboxUnread`) |
| **FIX-2** | Görünen ad kontrolü sabit `'Komşu'` string’ine bağlıydı; EN/AR’da yer tutucu tutarsız | `profil-ad` ve `needsDisplayNameSetup` yalnız TR literal | `isPlaceholderDisplayName()` + `session.defaultDisplayName` i18n anahtarları | `app/src/lib/session.ts`, `app/app/profil-ad.tsx`, `app/src/i18n/{tr,en,ar}.ts` |
| **FIX-3** | Sekmeler yüklenirken/başlatma hatasında ekran okuyucu bağlamı zayıf | Sessiz spinner; hata düz metin | `accessibilityLabel` (yükleniyor) + hata görünümünde `accessibilityRole="alert"` | `app/app/(tabs)/_layout.tsx` |

## Testçi geri bildirimi (örnek — doldur)

| Kaynak | Tarih | Özet | FIX ile ilişki |
| --- | --- | --- | --- |
| Kapalı test | | | |
| Okul arkadaşı | | | |

Geri bildirim toplama şablonu: `docs/hafta-5-tanitim-ve-geri-bildirim.md`.