# KomşuKapısı sync backend

İki (veya daha fazla) telefonun aynı mahalle snapshot’ını paylaşması için HTTP hub.

- **PUT** ile gelen veri sunucuda `mergeSnapshots` ile birleşir → durum geriye gitmez, yanıt kaybolmaz.
- **SSE** ile diğer cihazlar yenilemeden güncellenir:
  - `GET /mahalle/:id/events` (legacy)
  - `GET /v1/mahalle/:id/events` (mobil API ile aynı önek; `EventSource` URL’si)
- Kalıcı depolama: `data/komsukapisi.sqlite` (`better-sqlite3`). İlk açılışta `mahalle-store.json` varsa tek seferlik içe aktarılır; JSON yedek olarak yazılmaya devam eder.

### Listeler (Faz 4)

`GET /v1/mahalle/:id/listings` → `{ items, total, limit, offset }`

Sorgu: `q` (başlık/açıklama/yazar), `type` (`need`|`offer`), `status`, `limit` (varsayılan 20, en fazla 50), `offset`.

## Çalıştırma

```bash
cd backend
npm install
npm start
```

## Test ve iki-istemci duman

```bash
cd backend && npm test
cd backend && npm run smoke:two-client
```

`smoke:two-client`: İki oturumlu senkron senaryosunu çalıştırır; `npm start` açıksa `PORT` (varsayılan 8787) kullanır, değilse geçici sunucu başlatır.

Varsayılan: `http://0.0.0.0:8787`

Telefonda Expo ile denemek için bilgisayarın LAN IP’sini kullan:

```
EXPO_PUBLIC_SYNC_URL=http://192.168.1.20:8787
```

`app/.env` içine yaz; Metro’yu yeniden başlat.

## Render / Railway

Aynı klasörü deploy et; `PORT` ortam değişkeni host tarafından gelir.
Uygulamada `EXPO_PUBLIC_SYNC_URL` = deploy URL.

## Firebase alternatifi

Firestore tercih edersen `EXPO_PUBLIC_FIREBASE_*` doldur; sync hub gerekmez.
Firebase yapılandırılmışsa istemci Firestore’u kullanır.
