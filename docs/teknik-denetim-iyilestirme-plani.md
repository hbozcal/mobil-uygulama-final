# KomşuKapısı: Teknik Denetim Sonrası İyileştirme ve Geliştirme Raporu

Kaynak: Teknik denetim raporu (10 başlık). Bu belge, denetimde tespit edilen her eksikliği nasıl kapatacağımızı, hangi sırayla, hangi ölçütle yapacağımızı tanımlar.

**Durum (2026-12-10):** Faz 0–9 **tamam** (tam Drizzle repo göçü / `apps/mobile` fiziksel taşıma hariç). Faz 10 **docs/wiring ilerliyor**: opsiyonel Sentry (`EXPO_PUBLIC_SENTRY_DSN`), `eas.json` preview+production channel, [eas-ota.md](eas-ota.md). Kalan: gerçek DSN + `eas login`/`eas update` denemesi (ücretli build yok).

---

## 0. Yönetici Özeti

**Durum:** Kod işlevsel ve iyi düşünülmüş (offline-first, CRDT benzeri birleştirme, tek yönlü durum ilerlemesi). Asıl riskler mimari tekrar (`app/` ve `mobile/`), test ve CI eksikliği, sessizce yutulan hatalar ve tip güvensizliği.

**Ana tavsiye:** Denetimdeki sıra (önce monorepo) yerine şu sırayı öneriyorum:

1. **Hangi repo canlı?** kararını ver (yarım gün). Karar verilmeden diğer işlerin yarısı çöpe gidebilir.
2. **Güvenlik ağı kur:** CI, lint, typecheck, kritik testler (merge, status, sync).
3. **Hata yönetimi ve tipli API istemcisi.**
4. **React Query + durum yönetimi.**
5. **Sync ve repository katmanı sadeleştirme.**
6. **Monorepo birleştirme** (testler ve CI hazır olduğu için güvenle).
7. **Tasarım sistemi, performans, güvenlik sertleştirme, gözlemlenebilirlik.**

Gerekçe: Test ve CI olmadan yapılan büyük refaktör (monorepo, sync yeniden yazımı) sessiz regresyon üretir. Önce ağ, sonra operasyon.

**Tahmini toplam süre:** 3-4 hafta (1 geliştirici). Denetimdeki 2-3 hafta tahmini, test yazımı ve sync refaktörü dahil edilince gerçekçi olarak biraz uzar.

---

## 1. Karar Kapısı: Hangi Uygulama Kanonik?

**Bulgu:** `app/` (Firebase, push, bloklama/şikâyet, geo/konum var; test yoktu) ile `mobile/` (daha minimal; vitest testleri var) neredeyse birebir aynı.

**Karar (uygulandı):** Kanonik = `app/` — Play `com.hbozcal.komsukapisi` / 1.0.1 Alpha. Ayrıntı: ADR 0001.

**Yapılacaklar (kalan)**
1. ~~Mağazada/EAS'ta hangisinin yayında olduğunu doğrula~~ → `app/` doğrulandı.
2. ~~Kanonik = `app/`~~.
3. `mobile/` only dosyalar: testler taşındı; `syncStats`, `api.ts`/`mobileApi.ts` Faz 3’te değerlendir.
4. ~~ADR~~ yazıldı.
5. `mobile/` README’ye deprecated notu; isteğe bağlı arşiv dalı.

**Kabul kriteri:** Tek bir kanonik uygulama belirli, diğeri arşiv dalına alınmış veya paylaşımlı pakete dönüştürülmüş.

---

## 2. Mimari ve Kod Kalitesi

### 2.1 Çift uygulama yapısı → Monorepo
**Hedef yapı**
```
/
├─ apps/
│  └─ mobile/            (kanonik Expo uygulaması ← bugünkü app/)
├─ packages/
│  ├─ core/              (domain: status, merge, tipler, kurallar; saf TS, RN bağımsız)
│  ├─ api/               (zod şemaları + tipli istemci)
│  ├─ db/                (şema, migration, repository)
│  └─ ui/                (tasarım sistemi bileşenleri, token'lar)
├─ turbo.json / pnpm-workspace.yaml
└─ .github/workflows/
```
**Adımlar**
1. pnpm workspaces + Turborepo kur (Nx daha ağır; bu ölçek için Turborepo yeterli).
2. Önce `core` paketini çıkar (bağımlılığı en az, en çok test edilen kısım: `status`, `merge`).
3. Sonra `api`, `db`, `ui` sırasıyla. Her çıkarımdan sonra uygulama derlenmeli ve testler yeşil kalmalı.
4. Metro için `watchFolders` ve `resolver.nodeModulesPaths` ayarı; Expo SDK'nın monorepo desteğini kullan.
5. `tsconfig.base.json` + paket başına `references`.

**Riskler:** Metro/EAS monorepo yapılandırması; sürüm çakışmaları. **Önlem:** Tek sürümlü bağımlılıklar (`pnpm.overrides`), `expo-doctor` çalıştır.
**Kabul kriteri:** Tek komutla (`pnpm turbo run lint typecheck test build`) tüm paketler doğrulanıyor; tekrarlayan kod sıfır.

### 2.2 Tip güvenliği (`data as T` cast)
**Çözüm:** Her API cevabı için Zod şeması; `apiFetch` şemayı parametre olarak alır.
```ts
// packages/api/src/client.ts
import { z } from "zod";

export async function apiFetch<S extends z.ZodTypeAny>(
  path: string,
  schema: S,
  init: ApiInit = {},
): Promise<z.infer<S>> {
  const res = await doRequest(path, init);
  const json = await parseJson(res);
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    throw new ApiError("INVALID_RESPONSE", res.status, { issues: parsed.error.issues });
  }
  return parsed.data;
}
```
**Adımlar:** Önce en çok kullanılan 5 uç noktaya (listeler, yanıtlar, oturum, medya, sync) şema yaz. Sonra kalanlar. Mümkünse şemalar backend ile aynı kaynaktan üretilsin (OpenAPI veya paylaşılan Zod paketi).
**Kabul kriteri:** Kodda `as T` ile API verisi cast edilmiyor (lint kuralı: `@typescript-eslint/consistent-type-assertions`).

### 2.3 Hata yönetimi (`catch { /* ignore */ }` 15+ yer)
**Çözüm:** Tipli hata sınıfları + merkezi raporlama (`AppError` / `ApiError` / `NetworkError` / `OfflineError`).
**Adımlar**
1. Tüm boş/yutan catch’leri listele; `reportSilent` / toast / `throw` üçlüsüne ayır.
2. ESLint: `no-empty` (allowEmptyCatch: false).
3. Global `ErrorBoundary` + Sentry.
**Kabul kriteri:** Kodda yorumlu boş `catch` yok; her yutulan hata en az log'lanıyor.

### 2.4 Test kapsamı
| Katman | Araç | Öncelikli hedefler |
|---|---|---|
| Birim | Vitest | `status`, `merge`, geohash, zaman, maskeleme, hata eşleme |
| Entegrasyon | Vitest + in-memory SQLite | repository: yayınla, outbox, sync |
| Bileşen | RNTL | ListingCard, filtre, buton, boş/hata |
| E2E | Maestro | onboarding → ilan → yanıt; çevrimdışı |

**Hedef:** `core`/`db` ≥ %80, genel ≥ %60. Önce merge/status (taşındı), sonra sync/idempotency.

### 2.5 Lint / Typecheck / CI
**Başlangıç (yapıldı):** `.github/workflows/ci.yml` — `app` typecheck + vitest.
**Sonraki:** husky + lint-staged, branch koruması, `expo-doctor`, gitleaks, turbo.

---

## 3–10. Veri, API, State, UI, Performans, Güvenlik, DevOps, Özellik eşitliği

*(Denetim metniyle aynı kabul kriterleri; uygulama sırasında bu dosyada “Durum” satırları güncellenir.)*

### 3. Veri katmanı — özet kabuller
- `db.native.ts` / `db.web.ts` + ortak tip
- Outbox + idempotency (publish race)
- Tek geçişli `syncMahalle` + property-based merge test
- Poll: AppState + backoff; mümkünse Firestore `onSnapshot`
- Drizzle migration

### 4. API — özet
- Tek `apiFetch` + Zod; config Zod; timeout; 401 single-flight; `x-request-id`
- **Doğrulandı:** `app/src/services/apiConfig.ts` — `EXPO_PUBLIC_API_URL` / extra / `127.0.0.1:8787`; Zod doğrulama hâlâ yok (Faz 3).

### 5. State — özet
- Bootstrap fazları; TanStack Query + offlineFirst; session Zustand; realtime → invalidateQueries

### 6. UI — özet
- Semantik token + dark; tek `Button`; `expo-image`; nested Pressable web fix; FlatList header filtre — **Faz 7 tamam**

### 7. Performans — özet
- Önce ölç (Atlas); Firebase tree-shake; lazy routes; SQLite index/transaction — **Faz 9 tamam** (Atlas ölçümü opsiyonel kaldı)

### 8. Güvenlik — özet
- Telefon istemcide tutmama veya alan şifreleme; SecureStore token; EXIF strip; gitleaks; konum yuvarlama — **Faz 8 tamam**

### 9. CI/CD — özet
- EAS kanalları, OTA, `@sentry/react-native`, etiket → production

### 10. Özellik eşitliği
- Testler → app (yapıldı); Firebase/push/geo/blok app’te kalsın; mobile deprecate

---

## 11. Uygulama Planı (Önerilen Sıra)

| Faz | İçerik | Süre | Çıkış | Durum |
|---|---|---|---|---|
| 0 | Kanonik + ADR | 0.5 gün | Karar yazılı | **Tamam** |
| 1 | CI, lint, typecheck, husky, gitleaks; status+merge test | 2 gün | PR otomatik | **Tamam** |
| 2 | Hata tipleri, boş catch, Sentry | 1.5 gün | Yutulan hata yok | **Tamam** (DSN opsiyonel env; sahte yok) |
| 3 | Zod + tek apiFetch, config | 2 gün | `as T` kalmadı | **Tamam** |
| 4 | TanStack Query + session, MahalleScreen böl | 3 gün | Parçalar <150 satır | **Tamam** |
| 5 | Outbox, sync, Drizzle, poll | 4 gün | Testler yeşil | **Tamam** (Drizzle runtime göçü kademeli) |
| 6 | Monorepo | 2-3 gün | Turbo verify | **Tamam** (app/ yolu korundu) |
| 7 | DS + UI + konum | 4-5 gün | Prompt kabulleri | **Tamam** (geoPolicy/H3 önceki; DS/UI bu tur) |
| 8 | Güvenlik sertleştirme | 1.5 gün | Kabuller | **Tamam** |
| 9 | Performans + a11y | 2 gün | Metrikler | **Tamam** |
| 10 | EAS/OTA/docs | 1.5 gün | Etiket build | **Docs/wiring tamam**; etiket/OTA denemesi hesap sahibi |

Toplam ~24-27 iş günü (tek geliştirici).

---

## 12. Risk Kaydı

| Risk | Olasılık | Etki | Önlem |
|---|---|---|---|
| Sync yeniden yazımında veri kaybı | Orta | Çok yüksek | Önce testler, migration, preview, rollback |
| Monorepo + Metro/EAS | Orta | Orta | Küçük adımlar + preview build |
| React Query × offline-first | Düşük | Orta | `networkMode: offlineFirst`, SQLite kaynak |
| Backend refresh/idempotency/`since` yok | Bilinmiyor | Orta | Faz 3–5 öncesi sözleşme |
| Kapsam kayması | Yüksek | Orta | Fazlara sadık kal |

---

## 13. Başarı Ölçütleri (Tanım: Bitti)

- CI yeşil olmadan merge yok; `core`/`db` ≥ %80, genel ≥ %60.
- `as T` API cast ve boş `catch` yok.
- Tek kanonik uygulama, paylaşımlı paketler.
- Sync turu başına tek yazma; outbox idempotent.
- DB’de düz metin telefon yok; repo geçmişinde sır yok.
- Soğuk açılış < 2 sn, liste ≥ 55 FPS, arka planda ağ yok.
- Sentry + OTA rollback denenmiş.
- A11y: etiketler, AA kontrast, %200 yazı tipi.

---

## 14. Doğrulanması Gereken Varsayımlar

1. ~~`apiConfig.ts`~~ → Zod + `validateApiConfigOrThrow`; DEFAULT `127.0.0.1:8787`.
2. Backend; refresh token, idempotency, `since`, OpenAPI? → **henüz doğrulanmadı.**
3. Firebase yalnızca `app/` → bilinçli; kanonik tercih.
4. ~~Hangisi mağazada?~~ → `app/` / `com.hbozcal.komsukapisi`.
5. Kullanıcı sayısı / veri hacmi → poll tasarımı için bilinmiyor; varsayılan düşük hacim.
