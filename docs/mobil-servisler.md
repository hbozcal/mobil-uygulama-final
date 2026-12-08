# KomşuKapısı mobil servisler (localhost)

## Backend

```bash
cd backend
npm install
npm start          # http://127.0.0.1:8787
npm test           # 8 API testi
```

Sağlık: `GET /health` → `{ "ok": true, "api": "v1" }`

Önemli uçlar: `/v1/session`, `/v1/neighborhoods`, `/v1/mahalle/:id/listings`, `/v1/listings/:id/responses`, `/v1/mahalle/:id/snapshot`

Ayrıntılı aşama listesi: [mobil-servis-asamalar.md](mobil-servis-asamalar.md)

## Expo uygulama

### Sıfırdan istemci (`mobile/` — tercih edilen)

`mobile/.env`:

```
EXPO_PUBLIC_API_URL=http://127.0.0.1:8787
```

```bash
cd mobile
npm start
```

Ayrıntı: [mobile/docs/mobil-sifirdan.md](../mobile/docs/mobil-sifirdan.md)

### Önceki istemci (`app/`)

`app/.env` aynı URL. `cd app && npx expo start`

Android emülatör: `http://10.0.2.2:8787`  
Fiziksel telefon: bilgisayarın LAN IP’si (`http://192.168.x.x:8787`)

Çevrimiçi: REST + snapshot sync. Çevrimdışı: sqlite + outbox.
