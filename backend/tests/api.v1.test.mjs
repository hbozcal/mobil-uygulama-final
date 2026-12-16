import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';

const require = createRequire(import.meta.url);
const backendRoot = path.dirname(fileURLToPath(import.meta.url));
const MAHALLE_ID = 'yesiltepe';

let app;

beforeAll(() => {
  process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'komsukapi-test-'));
  const { createApp } = require('../src/server.js');
  app = createApp();
});

function bearer(token) {
  return { Authorization: `Bearer ${token}` };
}

describe('KomşuKapısı API v1', () => {
  it('POST /v1/session keeps a free client uid', async () => {
    const uid = 'u_client_keep_01';
    const res = await request(app)
      .post('/v1/session')
      .send({ displayName: 'Yerel', mahalleId: MAHALLE_ID, uid })
      .expect(201);
    expect(res.body.uid).toBe(uid);
    const again = await request(app)
      .post('/v1/session')
      .send({ displayName: 'Baska', uid })
      .expect(201);
    expect(again.body.uid).not.toBe(uid);
  });

  it('GET /health returns ok and api v1', async () => {
    const res = await request(app).get('/health').expect(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.api).toBe('v1');
  });

  it('GET /metrics returns ok and numeric counters', async () => {
    const res = await request(app).get('/metrics').expect(200);
    expect(res.body.ok).toBe(true);
    expect(typeof res.body.uptimeSec).toBe('number');
    expect(typeof res.body.requests_total).toBe('number');
    expect(res.body.requests_by_status).toBeTypeOf('object');
    expect(typeof res.body.listings_created).toBe('number');
    expect(typeof res.body.responses_created).toBe('number');
    expect(typeof res.body.reports_created).toBe('number');
    expect(typeof res.body.sse_clients).toBe('number');
    expect(typeof res.body.rate_limited).toBe('number');
    expect(res.body.requests_total).toBeGreaterThanOrEqual(1);
  });

  it('GET /v1/neighborhoods returns at least 3 neighborhoods', async () => {
    const res = await request(app).get('/v1/neighborhoods').expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(3);
  });

  it('POST /v1/session returns uid and token', async () => {
    const res = await request(app)
      .post('/v1/session')
      .send({ displayName: 'Test Komşu', mahalleId: MAHALLE_ID })
      .expect(201);
    expect(res.body.uid).toBeTruthy();
    expect(typeof res.body.uid).toBe('string');
    expect(res.body.token).toBeTruthy();
    expect(typeof res.body.token).toBe('string');
    expect(res.body.displayName).toBe('Test Komşu');
    expect(res.body.mahalleId).toBe(MAHALLE_ID);
    expect(typeof res.body.updatedAt).toBe('number');
  });

  let listingId;
  let authToken;
  let authorId;

  it('POST listing without auth returns 401', async () => {
    await request(app)
      .post(`/v1/mahalle/${MAHALLE_ID}/listings`)
      .send({
        type: 'need',
        title: 'Yetkisiz',
        description: '401 test',
        authorId: 'spoof',
        authorName: 'Sahte',
      })
      .expect(401);
  });

  it('POST listing with token creates open listing (author from session)', async () => {
    const session = await request(app)
      .post('/v1/session')
      .send({ displayName: 'Yazar', mahalleId: MAHALLE_ID })
      .expect(201);
    authToken = session.body.token;
    authorId = session.body.uid;

    const res = await request(app)
      .post(`/v1/mahalle/${MAHALLE_ID}/listings`)
      .set(bearer(authToken))
      .send({
        type: 'need',
        title: 'Test ihtiyacı',
        description: 'API test ilanı',
        authorId: 'spoof_id',
        authorName: 'Spoof',
      })
      .expect(201);
    listingId = res.body.id;
    expect(res.body.status).toBe('open');
    expect(res.body.mahalleId).toBe(MAHALLE_ID);
    expect(res.body.authorId).toBe(authorId);
    expect(res.body.authorName).toBe('Yazar');
  });

  it('POST /v1/media returns id and url', async () => {
    const res = await request(app)
      .post('/v1/media')
      .set(bearer(authToken))
      .attach('file', Buffer.from('fake-image-bytes'), 'photo.jpg')
      .expect(201);
    expect(res.body.id).toBeTruthy();
    expect(res.body.url).toBe(`/media/${res.body.id}`);

    await request(app).get(res.body.url).expect(200);
  });

  it('POST response bumps listing status to responded', async () => {
    const responder = await request(app)
      .post('/v1/session')
      .send({ displayName: 'Yanıtlayan', mahalleId: MAHALLE_ID })
      .expect(201);

    const res = await request(app)
      .post(`/v1/listings/${listingId}/responses`)
      .set(bearer(responder.body.token))
      .send({
        fromUserId: 'spoof',
        fromUserName: 'Spoof',
        message: 'Yardım edebilirim',
      })
      .expect(201);
    expect(res.body.listing.status).toBe('responded');
    expect(res.body.response.listingId).toBe(listingId);
    expect(res.body.response.fromUserId).toBe(responder.body.uid);

    const listing = await request(app).get(`/v1/listings/${listingId}`).expect(200);
    expect(listing.body.status).toBe('responded');
  });

  it('PATCH complete by author sets completed', async () => {
    const res = await request(app)
      .patch(`/v1/listings/${listingId}`)
      .set(bearer(authToken))
      .send({ status: 'completed' })
      .expect(200);
    expect(res.body.status).toBe('completed');
  });

  it('PATCH regress to open keeps completed (monotonic)', async () => {
    const res = await request(app)
      .patch(`/v1/listings/${listingId}`)
      .set(bearer(authToken))
      .send({ status: 'open' })
      .expect(200);
    expect(res.body.status).toBe('completed');
  });

  it('PUT snapshot merge: completed wins; both responses kept', async () => {
    const mergeMahalle = 'cicek';
    const lstId = 'lst_merge_test';
    const now = Date.now();

    const syncSession = await request(app)
      .post('/v1/session')
      .send({ displayName: 'Sync', mahalleId: mergeMahalle })
      .expect(201);
    const syncAuth = bearer(syncSession.body.token);

    await request(app)
      .put(`/v1/mahalle/${mergeMahalle}/snapshot`)
      .set(syncAuth)
      .send({
        mahalleId: mergeMahalle,
        listings: [
          {
            id: lstId,
            type: 'offer',
            title: 'Lokal',
            description: 'd',
            status: 'completed',
            authorId: 'a1',
            authorName: 'A',
            mahalleId: mergeMahalle,
            createdAt: now - 1000,
            updatedAt: now,
          },
        ],
        responses: [
          {
            id: 'rsp_local',
            listingId: lstId,
            fromUserId: 'u1',
            fromUserName: 'U1',
            message: 'local',
            kind: 'reply',
            createdAt: now - 500,
            updatedAt: now - 500,
          },
        ],
        revisedAt: now,
      })
      .expect(200);

    const merged = await request(app)
      .put(`/v1/mahalle/${mergeMahalle}/snapshot`)
      .set(syncAuth)
      .send({
        mahalleId: mergeMahalle,
        listings: [
          {
            id: lstId,
            type: 'offer',
            title: 'Uzak',
            description: 'd',
            status: 'open',
            authorId: 'a1',
            authorName: 'A',
            mahalleId: mergeMahalle,
            createdAt: now - 1000,
            updatedAt: now - 100,
          },
        ],
        responses: [
          {
            id: 'rsp_remote',
            listingId: lstId,
            fromUserId: 'u2',
            fromUserName: 'U2',
            message: 'remote',
            kind: 'reply',
            createdAt: now - 200,
            updatedAt: now - 200,
          },
        ],
        revisedAt: now - 50,
      })
      .expect(200);

    expect(merged.body.listings).toHaveLength(1);
    expect(merged.body.listings[0].status).toBe('completed');
    const ids = merged.body.responses.map((r) => r.id).sort();
    expect(ids).toEqual(['rsp_local', 'rsp_remote']);
  });

  describe('Faz 2 — sahip düzenleme, geri çekme, kabul', () => {
    let faz2ListingId;
    let faz2Token;
    let faz2ResponseId;
    let otherToken;

    it('sahip ilanı düzenleyebilir (tamamlanmadan)', async () => {
      const owner = await request(app)
        .post('/v1/session')
        .send({ displayName: 'Faz2 Sahip', mahalleId: MAHALLE_ID })
        .expect(201);
      faz2Token = owner.body.token;

      const created = await request(app)
        .post(`/v1/mahalle/${MAHALLE_ID}/listings`)
        .set(bearer(faz2Token))
        .send({
          type: 'offer',
          title: 'Eski başlık',
          description: 'Eski açıklama',
        })
        .expect(201);
      faz2ListingId = created.body.id;

      const patched = await request(app)
        .patch(`/v1/listings/${faz2ListingId}`)
        .set(bearer(faz2Token))
        .send({
          title: 'Yeni başlık',
          description: 'Yeni açıklama',
          imageUri: '/media/test.jpg',
          type: 'need',
        })
        .expect(200);
      expect(patched.body.title).toBe('Yeni başlık');
      expect(patched.body.description).toBe('Yeni açıklama');
      expect(patched.body.imageUri).toBe('/media/test.jpg');
      expect(patched.body.type).toBe('need');
      expect(patched.body.status).toBe('open');
    });

    it('sahip olmayan düzenleyemez → 403', async () => {
      const other = await request(app)
        .post('/v1/session')
        .send({ displayName: 'Başkası', mahalleId: MAHALLE_ID })
        .expect(201);
      otherToken = other.body.token;

      await request(app)
        .patch(`/v1/listings/${faz2ListingId}`)
        .set(bearer(otherToken))
        .send({ title: 'Hack' })
        .expect(403);
    });

    it('sahip yanıtı kabul eder → responded ve kind accept', async () => {
      const reply = await request(app)
        .post(`/v1/listings/${faz2ListingId}/responses`)
        .set(bearer(otherToken))
        .send({ message: 'Kabul için yanıt' })
        .expect(201);
      faz2ResponseId = reply.body.response.id;
      expect(reply.body.response.kind).toBe('reply');

      const accepted = await request(app)
        .post(`/v1/listings/${faz2ListingId}/responses/${faz2ResponseId}/accept`)
        .set(bearer(faz2Token))
        .send({})
        .expect(200);
      expect(accepted.body.listing.status).toBe('responded');
      expect(accepted.body.response.kind).toBe('accept');
    });

    it('sahip olmayan kabul edemez → 403', async () => {
      await request(app)
        .post(`/v1/listings/${faz2ListingId}/responses/${faz2ResponseId}/accept`)
        .set(bearer(otherToken))
        .send({})
        .expect(403);
    });

    it('aynı yanıtı iki kez kabul → idempotent', async () => {
      const owner = await request(app)
        .post('/v1/session')
        .send({ displayName: 'Sahip2', mahalleId: MAHALLE_ID })
        .expect(201);
      const helper = await request(app)
        .post('/v1/session')
        .send({ displayName: 'Yardımcı2', mahalleId: MAHALLE_ID })
        .expect(201);
      const lst = await request(app)
        .post(`/v1/mahalle/${MAHALLE_ID}/listings`)
        .set(bearer(owner.body.token))
        .send({ type: 'need', title: 'Çift kabul', description: 'd' })
        .expect(201);
      const rsp = await request(app)
        .post(`/v1/listings/${lst.body.id}/responses`)
        .set(bearer(helper.body.token))
        .send({ message: 'Ben' })
        .expect(201);
      const first = await request(app)
        .post(`/v1/listings/${lst.body.id}/responses/${rsp.body.response.id}/accept`)
        .set(bearer(owner.body.token))
        .send({})
        .expect(200);
      expect(first.body.response.kind).toBe('accept');
      const second = await request(app)
        .post(`/v1/listings/${lst.body.id}/responses/${rsp.body.response.id}/accept`)
        .set(bearer(owner.body.token))
        .send({})
        .expect(200);
      expect(second.body.response.kind).toBe('accept');
      expect(second.body.response.id).toBe(first.body.response.id);
    });

    it('DELETE ile withdrawn; açık listede görünmez, GET ile erişilir', async () => {
      const withdrawn = await request(app)
        .delete(`/v1/listings/${faz2ListingId}`)
        .set(bearer(faz2Token))
        .expect(200);
      expect(withdrawn.body.status).toBe('withdrawn');

      const feed = await request(app)
        .get(`/v1/mahalle/${MAHALLE_ID}/listings`)
        .expect(200);
      expect(feed.body.items.some((l) => l.id === faz2ListingId)).toBe(false);

      const feedOpen = await request(app)
        .get(`/v1/mahalle/${MAHALLE_ID}/listings?status=active`)
        .expect(200);
      expect(feedOpen.body.items.some((l) => l.id === faz2ListingId)).toBe(false);

      const direct = await request(app).get(`/v1/listings/${faz2ListingId}`).expect(200);
      expect(direct.body.status).toBe('withdrawn');
    });

    it('sahip olmayan geri çekemez → 403', async () => {
      const another = await request(app)
        .post(`/v1/mahalle/${MAHALLE_ID}/listings`)
        .set(bearer(faz2Token))
        .send({ type: 'need', title: 'Silinecek', description: 'd' })
        .expect(201);

      await request(app)
        .delete(`/v1/listings/${another.body.id}`)
        .set(bearer(otherToken))
        .expect(403);
    });

    it('aynı client id ile yanıt tekrar POST → dedupe', async () => {
      const created = await request(app)
        .post('/v1/mahalle/' + MAHALLE_ID + '/listings')
        .set(bearer(faz2Token))
        .send({
          id: 'lst_dedupe_rsp',
          type: 'need',
          title: 'Dedupe yanıt',
          description: 'x',
        })
        .expect(201);

      const lid = created.body.id;
      const first = await request(app)
        .post(`/v1/listings/${lid}/responses`)
        .set(bearer(otherToken))
        .send({ id: 'rsp_dedupe_1', message: 'bir' })
        .expect(201);
      const second = await request(app)
        .post(`/v1/listings/${lid}/responses`)
        .set(bearer(otherToken))
        .send({ id: 'rsp_dedupe_1', message: 'iki' })
        .expect(201);
      expect(second.body.response.id).toBe(first.body.response.id);
      expect(second.body.response.message).toBe('bir');

      const list = await request(app)
        .get(`/v1/listings/${lid}/responses`)
        .expect(200);
      const same = list.body.filter((r) => r.id === 'rsp_dedupe_1');
      expect(same).toHaveLength(1);
    });

    it('aynı client id ile ilan tekrar POST → tek kayıt', async () => {
      const id = 'lst_dedupe_pub';
      const first = await request(app)
        .post(`/v1/mahalle/${MAHALLE_ID}/listings`)
        .set(bearer(faz2Token))
        .send({ id, type: 'need', title: 'Ilk', description: 'a' })
        .expect(201);
      const second = await request(app)
        .post(`/v1/mahalle/${MAHALLE_ID}/listings`)
        .set(bearer(faz2Token))
        .send({ id, type: 'need', title: 'Ikinci', description: 'b' })
        .expect(201);
      expect(second.body.id).toBe(first.body.id);
      expect(second.body.title).toBe('Ilk');
      const snap = await request(app).get(`/v1/mahalle/${MAHALLE_ID}/snapshot`).expect(200);
      const hits = snap.body.listings.filter((l) => l.id === id);
      expect(hits).toHaveLength(1);
      expect(hits[0].title).toBe('Ilk');
    });

    it('tamamlanmış ilana yanıt → 400', async () => {
      const created = await request(app)
        .post('/v1/mahalle/' + MAHALLE_ID + '/listings')
        .set(bearer(faz2Token))
        .send({
          type: 'need',
          title: 'Bitmiş ilan',
          description: 'x',
        })
        .expect(201);
      await request(app)
        .patch(`/v1/listings/${created.body.id}`)
        .set(bearer(faz2Token))
        .send({ status: 'completed' })
        .expect(200);

      await request(app)
        .post(`/v1/listings/${created.body.id}/responses`)
        .set(bearer(otherToken))
        .send({ message: 'geç' })
        .expect(400);
    });

    it('accept + complete birlikte ilanı tamamlar', async () => {
      const owner = await request(app)
        .post('/v1/session')
        .send({ displayName: 'Tamamlayan', mahalleId: MAHALLE_ID })
        .expect(201);
      const neighbor = await request(app)
        .post('/v1/session')
        .send({ displayName: 'Komşu', mahalleId: MAHALLE_ID })
        .expect(201);

      const lst = await request(app)
        .post(`/v1/mahalle/${MAHALLE_ID}/listings`)
        .set(bearer(owner.body.token))
        .send({ type: 'need', title: 'Bitirilecek', description: 'd' })
        .expect(201);

      const rsp = await request(app)
        .post(`/v1/listings/${lst.body.id}/responses`)
        .set(bearer(neighbor.body.token))
        .send({ message: 'Tamam' })
        .expect(201);

      const done = await request(app)
        .post(`/v1/listings/${lst.body.id}/responses/${rsp.body.response.id}/accept`)
        .set(bearer(owner.body.token))
        .send({ complete: true })
        .expect(200);
      expect(done.body.listing.status).toBe('completed');
      expect(done.body.response.kind).toBe('complete');
    });
  });

  describe('Faz 3 — rapor, engel, davet, push', () => {
    it('POST /v1/reports oluşturur', async () => {
      const user = await request(app)
        .post('/v1/session')
        .send({ displayName: 'Raporcu', mahalleId: MAHALLE_ID })
        .expect(201);

      const res = await request(app)
        .post('/v1/reports')
        .set(bearer(user.body.token))
        .send({
          targetType: 'listing',
          targetId: 'lst_test',
          reason: 'Uygunsuz içerik',
        })
        .expect(201);

      expect(res.body.id).toMatch(/^rpt_/);
      expect(res.body.fromUid).toBe(user.body.uid);
      expect(res.body.targetType).toBe('listing');
      expect(res.body.targetId).toBe('lst_test');
      expect(res.body.reason).toBe('Uygunsuz içerik');
      expect(res.body.mahalleId).toBe(MAHALLE_ID);
      expect(typeof res.body.createdAt).toBe('number');
    });

    it('engelleme sonrası yanıt → 403 engellendi', async () => {
      const owner = await request(app)
        .post('/v1/session')
        .send({ displayName: 'Engel Sahip', mahalleId: MAHALLE_ID })
        .expect(201);
      const neighbor = await request(app)
        .post('/v1/session')
        .send({ displayName: 'Engellenen', mahalleId: MAHALLE_ID })
        .expect(201);

      const lst = await request(app)
        .post(`/v1/mahalle/${MAHALLE_ID}/listings`)
        .set(bearer(owner.body.token))
        .send({ type: 'need', title: 'Engel testi', description: 'd' })
        .expect(201);

      await request(app)
        .post('/v1/blocks')
        .set(bearer(owner.body.token))
        .send({ blockedUid: neighbor.body.uid })
        .expect(201);

      const blocked = await request(app)
        .get('/v1/blocks')
        .set(bearer(owner.body.token))
        .expect(200);
      expect(blocked.body.some((b) => b.blockedUid === neighbor.body.uid)).toBe(true);

      await request(app)
        .post(`/v1/listings/${lst.body.id}/responses`)
        .set(bearer(neighbor.body.token))
        .send({ message: 'Yanıt denemesi' })
        .expect(403);
    });

    it('POST /v1/neighborhoods/verify başarı ve hata', async () => {
      const { getNeighborhood } = require('../src/services/neighborhoodService');
      const code = getNeighborhood(MAHALLE_ID).inviteCode;

      const user = await request(app)
        .post('/v1/session')
        .send({ displayName: 'Doğrulayan', mahalleId: null })
        .expect(201);

      const ok = await request(app)
        .post('/v1/neighborhoods/verify')
        .set(bearer(user.body.token))
        .send({ mahalleId: MAHALLE_ID, inviteCode: code })
        .expect(200);

      expect(ok.body.ok).toBe(true);
      expect(ok.body.mahalleId).toBe(MAHALLE_ID);
      expect(ok.body.session.mahalleVerified).toBe(true);
      expect(ok.body.session.mahalleId).toBe(MAHALLE_ID);

      await request(app)
        .post('/v1/neighborhoods/verify')
        .send({ mahalleId: MAHALLE_ID, inviteCode: 'WRONG0' })
        .expect(400);
    });

    it('push-token kayıt ve silme', async () => {
      const user = await request(app)
        .post('/v1/session')
        .send({ displayName: 'Push', mahalleId: MAHALLE_ID })
        .expect(201);

      await request(app)
        .put(`/v1/session/${user.body.uid}/push-token`)
        .set(bearer(user.body.token))
        .send({ token: 'fcm-device-token-abc', platform: 'android' })
        .expect(200);

      const { getSession } = require('../src/store');
      const raw = getSession(user.body.uid);
      expect(raw.pushToken).toBe('fcm-device-token-abc');
      expect(raw.pushPlatform).toBe('android');

      const pub = await request(app)
        .get(`/v1/session/${user.body.uid}`)
        .expect(200);
      expect(pub.body.pushToken).toBeUndefined();

      await request(app)
        .delete(`/v1/session/${user.body.uid}/push-token`)
        .set(bearer(user.body.token))
        .expect(200);

      expect(getSession(user.body.uid).pushToken).toBeUndefined();
    });
  });

  describe('Faz 4 — sayfalama, arama, SQLite, SSE v1', () => {
    it('GET listings döner { items, total, limit, offset }', async () => {
      const res = await request(app)
        .get(`/v1/mahalle/${MAHALLE_ID}/listings`)
        .expect(200);
      expect(Array.isArray(res.body.items)).toBe(true);
      expect(typeof res.body.total).toBe('number');
      expect(res.body.limit).toBe(20);
      expect(res.body.offset).toBe(0);
      expect(res.body.total).toBeGreaterThanOrEqual(res.body.items.length);
    });

    it('sayfalama limit ve offset uygular', async () => {
      const owner = await request(app)
        .post('/v1/session')
        .send({ displayName: 'Sayfalama', mahalleId: 'pinar' })
        .expect(201);
      const token = owner.body.token;
      const mahalle = 'pinar';

      const titles = ['AAA ilk', 'BBB ikinci', 'CCC üçüncü'];
      for (const title of titles) {
        await request(app)
          .post(`/v1/mahalle/${mahalle}/listings`)
          .set(bearer(token))
          .send({ type: 'need', title, description: 'sayfalama test' })
          .expect(201);
        await new Promise((r) => setTimeout(r, 5));
      }

      const page0 = await request(app)
        .get(`/v1/mahalle/${mahalle}/listings?limit=2&offset=0`)
        .expect(200);
      expect(page0.body.limit).toBe(2);
      expect(page0.body.offset).toBe(0);
      expect(page0.body.items).toHaveLength(2);
      expect(page0.body.total).toBeGreaterThanOrEqual(3);
      expect(page0.body.items[0].title).toBe('CCC üçüncü');

      const page1 = await request(app)
        .get(`/v1/mahalle/${mahalle}/listings?limit=2&offset=2`)
        .expect(200);
      expect(page1.body.items.length).toBeGreaterThanOrEqual(1);
      expect(page1.body.items[0].title).toBe('AAA ilk');
    });

    it('q ile başlık/açıklama/yazar araması (büyük-küçük harf duyarsız)', async () => {
      const owner = await request(app)
        .post('/v1/session')
        .send({ displayName: 'AramaUsta', mahalleId: 'dere' })
        .expect(201);

      await request(app)
        .post('/v1/mahalle/dere/listings')
        .set(bearer(owner.body.token))
        .send({
          type: 'offer',
          title: 'Özel KelimeX burada',
          description: 'normal açıklama',
        })
        .expect(201);

      const byTitle = await request(app)
        .get('/v1/mahalle/dere/listings?q=kelimex')
        .expect(200);
      expect(byTitle.body.items.some((l) => l.title.includes('KelimeX'))).toBe(true);

      const byAuthor = await request(app)
        .get('/v1/mahalle/dere/listings?q=aramausta')
        .expect(200);
      expect(byAuthor.body.items.some((l) => l.authorName === 'AramaUsta')).toBe(true);
    });

    it('type filtresi need | offer', async () => {
      const resNeed = await request(app)
        .get(`/v1/mahalle/${MAHALLE_ID}/listings?type=need&limit=50`)
        .expect(200);
      expect(resNeed.body.items.every((l) => l.type === 'need')).toBe(true);

      const resOffer = await request(app)
        .get(`/v1/mahalle/${MAHALLE_ID}/listings?type=offer&limit=50`)
        .expect(200);
      expect(resOffer.body.items.every((l) => l.type === 'offer')).toBe(true);
    });

    it('JSON mağazadan SQLite tek seferlik import', () => {
      const importDir = fs.mkdtempSync(path.join(os.tmpdir(), 'komsukapi-import-'));
      const jsonPath = path.join(importDir, 'mahalle-store.json');
      const now = Date.now();
      fs.writeFileSync(
        jsonPath,
        JSON.stringify({
          mahalle: {
            importtest: {
              mahalleId: 'importtest',
              listings: [
                {
                  id: 'lst_import_1',
                  type: 'need',
                  title: 'Import ilan',
                  description: 'd',
                  status: 'open',
                  authorId: 'u1',
                  authorName: 'U',
                  mahalleId: 'importtest',
                  createdAt: now,
                  updatedAt: now,
                },
              ],
              responses: [],
              revisedAt: now,
            },
          },
          sessions: {},
          reports: [],
          blocks: [],
        }),
        'utf8',
      );

      const helperPath = path.join(importDir, 'import-smoke.mjs');
      fs.writeFileSync(
        helperPath,
        `import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
process.env.DATA_DIR = ${JSON.stringify(importDir.replace(/\\/g, '/'))};
const store = require(${JSON.stringify(path.join(backendRoot, '..', 'src', 'store.js').replace(/\\/g, '/'))});
const fs = require('node:fs');
const path = require('node:path');
const out = {
  importedFromJson: store.importedFromJson,
  sqlite: fs.existsSync(path.join(process.env.DATA_DIR, 'komsukapisi.sqlite')),
  listing: !!store.getMahalleSnap('importtest')?.listings?.find((l) => l.id === 'lst_import_1'),
};
console.log(JSON.stringify(out));
`,
        'utf8',
      );

      const run = spawnSync('node', [helperPath], {
        cwd: path.join(backendRoot, '..'),
        encoding: 'utf8',
      });
      expect(run.status).toBe(0);
      const out = JSON.parse(run.stdout.trim());
      expect(out.importedFromJson).toBe(true);
      expect(out.sqlite).toBe(true);
      expect(out.listing).toBe(true);
    });

    it('GET /v1/mahalle/:id/events SSE yanıt başlığı', () => {
      const v1 = require('../src/routes/v1');
      const hasEvents = v1.stack.some(
        (layer) =>
          layer.route?.path === '/mahalle/:id/events' && layer.route.methods?.get,
      );
      expect(hasEvents).toBe(true);
    });
  });
});