# KomşuKapısı — `mobile/` istemcisi

> **Deprecated (2026-12-10).** Kanonik uygulama **`../app/`** (`com.hbozcal.komsukapisi`, Play Alpha 1.0.1).  
> Karar: [`docs/adr/0001-canonical-app.md`](../docs/adr/0001-canonical-app.md).  
> Bu ağaç salt referans; yeni özellik ve release yalnızca `app/` üzerinde.

Expo SDK 58 + Expo Router. Mahalle içi ilan/yanıt akışı; veri `backend/` HTTP API (`/v1`) üzerinden senkronize edilir.

Detaylı sıfırdan kurulum notları: [`docs/mobil-sifirdan.md`](docs/mobil-sifirdan.md).

## Mimari

```text
app/ (Expo Router)     → ekranlar, navigasyon
src/services/          → api.ts, mobileApi.ts (REST /v1)
src/repository/        → sqlite store, outbox, syncMahalle
src/lib/               → merge, status, session, syncConfig, syncStats
```

**Akış:** UI → repository → (online) API + snapshot merge/push; (offline) sqlite + outbox kuyruğu.

## Kısıt → kod eşlemesi

| Kısıt | Kod |
|--------|-----|
| Durum yalnız ileri: open → responded → completed | `src/lib/status.ts` (`canTransition`, `mergeStatus`) |
| İki cihazda çakışan ilan birleşimi | `src/lib/merge.ts` (`mergeListing`, `mergeSnapshots`) |
| Çevrimdışı yazma, online flush | `src/repository/syncRepo.ts` (`enqueueOutbox`, `flushOutbox`) |
| Mahalle bazlı snapshot hub | `syncMahalle` → GET/PUT `/v1/mahalle/:id/snapshot` |
| Monoton durum sunucuda | backend `merge.js` + istemci outbox `patch_status` |

## HTTP-only (Firebase yok)

`app/` istemcisinde Firebase opsiyoneldir. **`mobile/` bilinçli olarak yalnızca HTTP** kullanır: `src/lib/syncConfig.ts` → `getSyncBackendKind()` her zaman `'http'`. Cihazlar arası senkron snapshot poll + push ile yapılır.

## Ortam

`.env.example` dosyasını `.env` olarak kopyalayın:

```bash
cp .env.example .env
```

| Ortam | `EXPO_PUBLIC_API_URL` |
|--------|-------------------------|
| iOS sim / metro web | `http://127.0.0.1:8787` |
| Android emülatör | `http://10.0.2.2:8787` |
| Gerçek cihaz (aynı Wi‑Fi) | `http://<PC-LAN-IP>:8787` |

Üretim/EAS: `app.config.js` `extra.apiUrl` ve Android `usesCleartextTraffic` (preview/production’da kapalı).

## Çalıştırma

```bash
# Terminal 1
cd backend && npm start

# Terminal 2
cd mobile && npm install && npm start
```

```bash
npm run typecheck
npm test
```

## P0–P2 özet

- **P0:** Router ekranları, `/v1` servis, sqlite + temel sync
- **P1:** Outbox, snapshot merge, durum monotonluğu, mahalle poll
- **P2:** `eas.json`, `app.config.js`, `.env.example`, vitest (merge/status), `syncConfig`/`syncStats`, dokümantasyon

## Android üretim build

Tam akış (EAS, GitHub Actions, HTTPS API, yerel AAB): **[`docs/play-aab.md`](docs/play-aab.md)**.

```bash
npm run prebuild:android        # android/ üret (CNG; elle düzenleme yok)
npm run signing:android         # keystore.properties sonrası release imzası
npm run build:android:preview   # EAS internal AAB
npm run build:android           # EAS production AAB (autoIncrement)
```

Paket: `com.hbozcal.komsukapisi.mobile`.