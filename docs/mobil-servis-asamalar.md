# KomşuKapısı mobil servis aşamaları

## Aşama 1 — Express REST API (`backend/`, port 8787)

### Tamamlanan

- [x] `backend/src/store.js` — JSON mağaza (mahalle + sessions), eski düz snapshot migrasyonu
- [x] `backend/src/merge.js` — `mergeListing` / `mergeResponse` export
- [x] `backend/src/services/sessionService.js`
- [x] `backend/src/services/neighborhoodService.js` — `app/src/data/neighborhoods.ts` ile aynı ID’ler
- [x] `backend/src/services/listingsService.js` — CRUD + monoton durum
- [x] `backend/src/services/responsesService.js` — yanıt + ilanı `responded` yapma
- [x] `backend/src/services/syncService.js` — pull/push snapshot + SSE broadcast
- [x] `backend/src/routes/v1.js` — `/v1` sözleşmesi
- [x] `backend/src/server.js` — legacy + v1, `0.0.0.0:8787`
- [x] Legacy uçlar korundu: `GET /health`, `GET|PUT /mahalle/:id`, `GET /mahalle/:id/events`

### v1 uçları (özet)

| Metot | Yol | Açıklama |
|-------|-----|----------|
| POST | `/v1/session` | Oturum oluştur |
| PATCH | `/v1/session/:uid` | Oturumu güncelle |
| GET | `/v1/neighborhoods` | Mahalle listesi |
| GET | `/v1/mahalle/:id/listings` | İlan listesi (`?status=`) |
| POST | `/v1/mahalle/:id/listings` | İlan oluştur |
| GET | `/v1/listings/:id` | Tek ilan |
| PATCH | `/v1/listings/:id` | Durum (`status`, `actorId`) |
| GET | `/v1/listings/:id/responses` | Yanıtlar |
| POST | `/v1/listings/:id/responses` | Yanıt ekle |
| GET | `/v1/mahalle/:id/snapshot` | Snapshot çek |
| PUT | `/v1/mahalle/:id/snapshot` | Snapshot birleştir |

## Aşama 2 — Expo mobil servis istemcisi

- [x] `app/src/services/apiClient.ts` — base URL + fetch
- [x] `sessionApi` / `listingsApi` / `responsesApi` / `neighborhoodsApi` / `snapshotApi`
- [x] Repo online → API; offline → outbox (mevcut sync)
- [x] `EXPO_PUBLIC_API_URL=http://127.0.0.1:8787`

## Aşama 3 — UI ↔ servis bağlama

- [x] `mahalle-sec` — `neighborhoodsApi.listNeighborhoods()` + `NEIGHBORHOODS` yedek
- [x] Mahalle sekmesi — senkron etiketi, çek-bırak yenileme, kısa API çevrimiçi/çevrimdışı
- [x] `ilan/[id]` — yanıt / tamamla (`respondToListing`, `completeListing`), hata `Alert`
- [x] `ilan-ver` — `publishListing` (mevcut)
- [x] `useAppBootstrap` — oturum sonrası çevrimiçi `syncMahalle`, `EXPO_PUBLIC_API_URL`

## Aşama 4 — Vitest / Supertest API testleri

- [x] `backend/src/server.js` — `createApp()` export (listen yalnızca `npm start`)
- [x] `vitest`, `supertest` dev bağımlılıkları; `npm test` / `npm run test:watch`
- [x] `backend/tests/api.v1.test.mjs` — health, mahalleler, oturum, ilan, yanıt, monoton durum, snapshot merge
- [x] Testler `DATA_DIR` ile geçici dizin kullanır (gerçek `data/` korunur)

## Aşama 5 — Localhost doğrulama

- [x] `cd backend && npm start` → `http://127.0.0.1:8787` (`/health` → `api: v1`)
- [x] `cd backend && npm test` → 8 test yeşil
- [x] Expo: `EXPO_PUBLIC_API_URL=http://127.0.0.1:8787` (emülatörde `10.0.2.2:8787`)

### Çalıştırma

```bash
cd backend && npm install && npm start
cd backend && npm test
cd app && npx expo start
```

## Aşama 6 — Sıfırdan mobil istemci (`mobile/`)

- [x] Expo SDK 58 + Expo Router iskeleti (`mobile/`)
- [x] `/v1` servis katmanı (`src/services/api.ts`, `mobileApi.ts`)
- [x] sqlite + outbox + snapshot merge (`src/repository/*`, `src/lib/merge.ts`)
- [x] Ekranlar: mahalle seç, liste, ilan ver, detay, ilanlarım
- [x] Durum monoton: open → responded → completed
- [x] `EXPO_PUBLIC_API_URL=http://127.0.0.1:8787`
- [x] `npm run typecheck` yeşil
- [x] Doküman: `mobile/docs/mobil-sifirdan.md`

```bash
cd backend && npm start
cd mobile && npm start
```

Gerçek cihaz: `.env` içinde PC LAN IP (`http://192.168.x.x:8787`). Emülatör: `http://10.0.2.2:8787`.

### P0–P2 parity (`mobile/`)

- [x] **P0** — Router ekranları, `/v1` servis, sqlite, temel sync
- [x] **P1** — Outbox, snapshot merge/push, monoton durum, mahalle HTTP poll
- [x] **P2** — `eas.json` + `app.config.js`, `.env.example`, vitest (`merge`/`status`), `syncConfig` (HTTP-only; Firebase bilinçli yok), `syncStats` debug, `mobile/README.md`

```bash
cd mobile && npm run typecheck && npm test
```

## Aşama 7 — Play AAB / EAS hazırlığı (`mobile/`)

- [x] `mobile/scripts/apply-release-signing.mjs` — prebuild sonrası release imzası (`app/` ile aynı mantık)
- [x] `mobile/scripts/build-aab-local.ps1` — yerel AAB (kısa yol uyarısı; MAX_PATH)
- [x] `mobile/docs/play-aab.md` — EAS preview/production, GitHub secrets, LAN vs HTTPS, paket `com.hbozcal.komsukapisi.mobile`
- [x] `.github/workflows/android-aab-mobile.yml` — `workflow_dispatch`, artifact `komsukapisi-mobile-aab` (`app/` workflow ayrı kaldı)
- [x] `mobile/package.json` — `prebuild:android`, `signing:android`; README Android bölümü → `docs/play-aab.md`

```bash
cd mobile && npx expo config --type public
cd mobile && npm run typecheck
# EAS (hesap gerekir):
# cd mobile && npm run build:android:preview
```

## Aşama 8 — Uçtan uca iki-istemci sync doğrulama

Gerçek telefon gerekmez; iki API oturumu (cihaz A / B) ile öğretmen kısıtları otomatik kanıtlanır.

- [x] `backend/tests/sync.two-client.test.mjs` — monoton durum (open → responded → completed), cihazlar arası GET/snapshot görünürlüğü, ayrışmış snapshot merge (iki yanıt + `mergeStatus`), eşzamanlı iki yanıt
- [x] `backend/scripts/smoke-two-client.mjs` — canlı `PORT` (varsayılan 8787) veya geçici `createApp`; Türkçe PASS/FAIL; hata → çıkış 1
- [x] `npm run smoke:two-client` (`backend/package.json`)

### Doğrulama

```bash
cd backend && npm test
cd backend && npm run smoke:two-client
```

`smoke:two-client`: önce `127.0.0.1:PORT/health` dener; sunucu yoksa geçici portta kendi hub’ını açar.

## Aşama 9 — Teslim / kanıt paketi + mobil API sözleşme smoke

- [x] `backend/scripts/smoke-mobile-contract.mjs` — `mobileApi.ts` yolları; şekil doğrulama; `docs/kanit/asama-9-mobile-contract.json`
- [x] `npm run smoke:mobile-contract`, `npm run smoke:all` (`backend/package.json`)
- [x] `docs/kanit/teslim-checklist.md` — öğretmen teslim listesi
- [x] `docs/kanit/asama-9-aab-status.md` — EAS/CI AAB dry-run (giriş/CLI engeli belgelendi)

### Doğrulama

```bash
cd backend && npm test
cd backend && npm run smoke:two-client
cd backend && npm run smoke:mobile-contract
cd backend && npm run smoke:all
cd mobile && npm run typecheck && npm test
```

`API_URL` veya `PORT` ile canlı hub; yoksa geçici `createApp`. Hata → çıkış 1.