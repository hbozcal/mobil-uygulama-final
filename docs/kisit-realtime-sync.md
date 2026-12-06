# Kısıt: Gerçek zamanlı durum + çevrimdışı birleşme

Hoca kısıtı: ilan durumu **Açık → Yanıtlandı → Tamamlandı** ve yanıtlar farklı cihazlardaki komşulara gerçek zamanlı yansır; çevrimdışı işlem bağlantı gelince tutarlı birleşir; eşzamanlı yazımda çakışma tek doğru sonuca oturur (veri kaybolmaz, durum geriye gitmez).

## Durum makinesi

| Kod | Etiket | Rank |
|-----|--------|------|
| `open` | Açık | 0 |
| `responded` | Yanıtlandı | 1 |
| `completed` | Tamamlandı | 2 |

- `mergeStatus(a,b)` her zaman daha yüksek rank’i seçer → durum **asla geriye gitmez**.
- Eski `closed` kayıtları migrasyonla `completed` olur.

Kaynak: `app/src/lib/status.ts`

## Yanıt modeli

`responses` tablosu: `reply` | `accept` | `complete`. Komşu “Yanıtla / Kabul et” dediğinde:

1. Yanıt sqlite’a yazılır
2. İlan durumu `responded`’e yükseltilir (zaten completed ise reddedilir)
3. İşlem `outbox`’a eklenir
4. Online ise `syncMahalle` çalışır

Kaynak: `app/src/repository/listingsRepo.ts` → `respondToListing`

## Çevrimdışı outbox

`outbox` tablosu: `upsert_listing` | `upsert_response` | `set_status`.

- Offline yazımlar yerel sqlite + outbox’a gider.
- Online olunca `flushOutbox` + `syncMahalle` birleştirir.

## Çakışma birleştirme

`mergeSnapshots` / `mergeListing` / `mergeResponses`:

- Aynı ilan id: meta için `updatedAt` büyük olan; **durum yine max rank**
- Yanıtlar id ile birleşir → kayıp yok
- `createdAt` erken olan korunur

Kaynak: `app/src/lib/merge.ts`

## Cihazlar arası senkron (backend)

Öncelik: **Firestore** (`EXPO_PUBLIC_FIREBASE_*`) → **HTTP hub** (`EXPO_PUBLIC_SYNC_URL` → `backend/`) → AsyncStorage (tek cihaz).

HTTP hub `PUT` sırasında sunucuda `mergeSnapshots` uygular; istemci subscribe/poll ile yenilemeden güncellenir. Kurulum: [docs/backend-sync.md](backend-sync.md).

UI: Mahalle, İlanlarım ve ilan detayında realtime + “gönderilmeyi bekliyor” outbox göstergesi.

## Kanıt noktaları (demo)

1. Cihaz A ilan açar → B listesinde görünür (sync sonrası).
2. B çevrimdışı yanıtlar → online olunca A’da yanıt + “Yanıtlandı”.
3. A ve B aynı anda işlem → sonuç completed/responded max; yanıtlar ikisi de durur.
