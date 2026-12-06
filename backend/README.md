# KomşuKapısı sync backend

İki (veya daha fazla) telefonun aynı mahalle snapshot’ını paylaşması için HTTP hub.

- **PUT** ile gelen veri sunucuda `mergeSnapshots` ile birleşir → durum geriye gitmez, yanıt kaybolmaz.
- **SSE** (`/events`) ile diğer cihazlar yenilemeden güncellenir.

## Çalıştırma

```bash
cd backend
npm install
npm start
```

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
