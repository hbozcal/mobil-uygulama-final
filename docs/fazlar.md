# KomşuKapısı — Yayın fazları

Uygulama içi ekran: **İlanlarım → İlerleyiş / yol haritası** (`/ilerleme`).

Tüm fazlar (1–5) uygulama İlerleyiş ekranında tamamlandı olarak görünür.

## Faz 1 — Temel güven (tamamlandı)

- Oturum token: `POST /v1/session` → `token`; yazma isteklerinde `Authorization: Bearer …`
- Kimlik spoof engeli: `authorId` / `fromUserId` sunucuda token’dan
- Görünen ad ekranı (`/profil-ad`)
- Medya: `POST /v1/media` → `GET /media/:id`
- İlerleyiş ekranı

## Faz 2 — İlan yaşam döngüsü (tamamlandı)

- İlan düzenle (`/ilan/[id]/duzenle`) / geri çek (`DELETE` → `withdrawn`)
- Sahibin yanıtı kabul etmesi (`POST .../responses/:id/accept`)
- Detay güvenlik CTA (kabul sonrası net adımlar)

## Faz 3 — Topluluk güveni (tamamlandı)

- Şikâyet (`POST /v1/reports`) / engelle (`/v1/blocks`) + istemci filtre
- Mahalle davet kodu (`POST /v1/neighborhoods/verify`) — örn. Yeşiltepe `BF3BA0`
- Push iskeleti (`PUT /v1/session/:uid/push-token` + İlanlarım bildirimi aç/kapa)

## Faz 4 — Keşif / ölçek (tamamlandı)

- `GET /v1/mahalle/:id/listings` → `{ items, total, limit, offset }` + `q` / `type`
- Rate limit (60/dk, POST 20/dk) + SQLite `data/komsukapisi.sqlite`
- SSE: `/v1/mahalle/:id/events` (istemci XHR; poll yedek)

## Faz 5 — Cilalama (tamamlandı)

- Skeleton yükleme, yerel favoriler, paylaşım / `komsukapisi://ilan/{id}`
- Backend JSON log + `GET /metrics`
- Play metinleri: [play-magaza-varliklari.md](./play-magaza-varliklari.md)

## Faz 6 — Konum hiyerarşisi (Sahibinden) — devam

- Şehir → ilçe → mahalle seçim akışı (`/mahalle-sec`)
- Yerel TR örnek hiyerarşi + API normalize (`district`)
- GPS önerisi hâlâ teyit + davet kodundan ayrı

## Faz 7 — Yarıçap politikası (2500 → 5000 m) — iskelet

- Varsayılan tarama / görünürlük **2500 m**
- Açık ilan **48 saat** yanıtsız kalırsa erişim **5000 m** (`geoPolicy.ts`)
- Oturum: `browseRadiusMeters`, `radiusTier`

## Faz 8 — H3 / altıgen indeks (Uber tarzı) — iskelet

- Hücre id: `h3Grid.ts` (`latLngToCell`, `cellsInRadius`)
- Mahalle merkezinden `h3Index`; liste sorgusu hücre kümesi ile hızlandırılacak
- Sonraki adım: gerçek `h3-js` + backend hücre indeksi

## Faz 9 — İletişim doğrulama + gizlilik (zorunlu)

- E-posta doğrulama (`/dogrula-email`) — devam için zorunlu
- Telefon doğrulama (`/dogrula-telefon`) — devam için zorunlu
- `phonePrivate` yalnız oturumda; API/ilan/yanıtta yayınlanmaz
- Mesajlarda telefon/IBAN otomatik maskelenir (`contactPrivacy.ts`)
- Akış: ad → e-posta → telefon → mahalle → uygulama
