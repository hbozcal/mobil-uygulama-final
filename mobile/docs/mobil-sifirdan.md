# KomşuKapısı — sıfırdan mobil (`mobile/`)

Expo SDK 58 + Expo Router istemcisi. Backend: `backend/` → `http://127.0.0.1:8787/v1`.

Üst düzey README: [`../README.md`](../README.md).

## Çalıştırma

```bash
# terminal 1 — backend
cd backend && npm start

# terminal 2 — mobil
cd mobile
cp .env.example .env   # gerekirse URL düzenle
npm install
npm start
```

| Cihaz | `EXPO_PUBLIC_API_URL` |
|--------|-------------------------|
| Emulator Android | `http://10.0.2.2:8787` |
| Gerçek telefon | `http://192.168.x.x:8787` (PC LAN IP) |

## Mimari

- **`app/`** — Expo Router ekranları (mahalle, ilan ver, detay, ilanlarım)
- **`src/services/`** — `getApiBaseUrl()`, REST çağrıları
- **`src/repository/`** — sqlite (`listingsStore`), `syncRepo` (outbox + `syncMahalle`)
- **`src/lib/`** — `merge`, `status`, `session`, `db`, `syncConfig`, `syncStats`

Offline: yazmalar sqlite + outbox; online: `flushOutbox` → snapshot pull → merge → push.

## Kısıt → kod

1. **open → responded → completed** (geri dönüş yok): `status.ts`
2. **İki kaynak birleşimi**: `merge.ts` + `syncMahalle` içinde `mergeSnapshots`
3. **Outbox**: `enqueueOutbox` / `flushOutbox` (`create_listing`, `create_response`, `patch_status`)
4. **HTTP-only**: `syncConfig.ts` — Firebase kasıtlı olarak yok (`mobile/` MVP)

## Ekranlar

- Mahalle seç → liste (filtre/arama) → ilan ver → detay (yanıt/tamamla) → ilanlarım
- Mahalle sekmesinde sync notu; geliştirmede `syncStats` (ok/fail/flushed)
- Cihazlar arası: HTTP snapshot poll (`startMahalleRealtime`, ~10s)

## P0–P2

| Aşama | İçerik |
|--------|--------|
| P0 | İskelet, API, sqlite, temel ekranlar |
| P1 | Outbox, merge, monoton durum, poll |
| P2 | EAS (`eas.json`, `app.config.js`), `.env.example`, vitest, `syncConfig`/`syncStats`, README |

## Doğrulama

```bash
cd mobile && npm run typecheck && npm test
```

İki cihaz sync duman testi (telefon gerekmez; backend tek başına):

```bash
cd backend && npm run smoke:two-client
```

Canlı `npm start` çalışıyorsa aynı porta bağlanır; yoksa geçici sunucu açar.

## EAS

`eas.json` preview + production profilleri (`com.hbozcal.komsukapisi.mobile`). `EXPO_PUBLIC_API_URL` EAS build env veya secret olarak verilmeli (üretimde HTTPS URL).