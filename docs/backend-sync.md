# Backend: cihazlar arası senkron

Üç senaryo (gerçek zamanlı / offline birleşme / çakışma) için paylaşımlı depo gerekir.

## Seçenek A — HTTP sync hub (önerilen ders demosu)

```bash
cd backend
npm install
npm start
```

1. PC IP’sini öğren (`ipconfig` → IPv4).
2. `app/.env` oluştur:

```
EXPO_PUBLIC_SYNC_URL=http://192.168.x.x:8787
```

3. Metro’yu yeniden başlat; iki telefonda aynı mahalleyi seç.

Sunucu `PUT /mahalle/:id` ile **mergeSnapshots** uygular: Tamamlandı kazanır, yanıtlar id ile birleşir.

## Seçenek B — Firebase Firestore

1. Firebase Console → proje + Anonymous Auth + Firestore.
2. `backend/firestore.rules` kurallarını yayınla.
3. `app/.env` içine `EXPO_PUBLIC_FIREBASE_*` doldur (şablon: `app/.env.example`).

İstemci `onSnapshot` ile yenilemeden güncellenir.

## Öncelik

`firebase env` → `EXPO_PUBLIC_SYNC_URL` → yoksa lokal AsyncStorage (tek cihaz).

## Offline

İşlemler `outbox` tablosunda; online / AppState active olunca `flushOutbox` + `syncMahalle`.
