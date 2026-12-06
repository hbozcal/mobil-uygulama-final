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
- [x] `backend/tests/api.v1.test.js` — health, mahalleler, oturum, ilan, yanıt, monoton durum, snapshot merge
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