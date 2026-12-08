import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';

const require = createRequire(import.meta.url);
const MAHALLE_ID = 'yesiltepe';

let app;

beforeAll(() => {
  process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'komsukapi-sync2c-'));
  const { createApp } = require('../src/server.js');
  app = createApp();
});

function bearer(token) {
  return { Authorization: `Bearer ${token}` };
}

async function createDeviceSession(displayName) {
  const res = await request(app)
    .post('/v1/session')
    .send({ displayName, mahalleId: MAHALLE_ID })
    .expect(201);
  return { uid: res.body.uid, token: res.body.token };
}

describe('Aşama 8 — iki istemci sync doğrulama', () => {
  let deviceA;
  let deviceB;

  it('iki cihaz oturumu oluşturur', async () => {
    deviceA = await createDeviceSession('Cihaz A');
    deviceB = await createDeviceSession('Cihaz B');
    expect(deviceA.uid).toBeTruthy();
    expect(deviceB.uid).toBeTruthy();
    expect(deviceA.token).toBeTruthy();
    expect(deviceB.uid).not.toBe(deviceA.uid);
  });

  describe('monoton durum ve cihazlar arası görünürlük', () => {
    let listingId;

    it('A ilan açar; B snapshot/listede görür', async () => {
      const created = await request(app)
        .post(`/v1/mahalle/${MAHALLE_ID}/listings`)
        .set(bearer(deviceA.token))
        .send({
          type: 'need',
          title: 'İki cihaz test',
          description: 'Sync e2e',
        })
        .expect(201);
      listingId = created.body.id;
      expect(created.body.status).toBe('open');
      expect(created.body.authorId).toBe(deviceA.uid);

      const listingOnB = await request(app).get(`/v1/listings/${listingId}`).expect(200);
      expect(listingOnB.body.status).toBe('open');

      const snapB = await request(app).get(`/v1/mahalle/${MAHALLE_ID}/snapshot`).expect(200);
      expect(snapB.body.listings.some((l) => l.id === listingId)).toBe(true);
    });

    it('B yanıtlar → responded; A anında görür', async () => {
      const res = await request(app)
        .post(`/v1/listings/${listingId}/responses`)
        .set(bearer(deviceB.token))
        .send({
          message: 'Yardım edebilirim',
        })
        .expect(201);
      expect(res.body.listing.status).toBe('responded');

      const onA = await request(app).get(`/v1/listings/${listingId}`).expect(200);
      expect(onA.body.status).toBe('responded');

      const snapA = await request(app).get(`/v1/mahalle/${MAHALLE_ID}/snapshot`).expect(200);
      const merged = snapA.body.listings.find((l) => l.id === listingId);
      expect(merged?.status).toBe('responded');
    });

    it('A tamamlar → completed; B görür; open geri dönüş yok', async () => {
      const done = await request(app)
        .patch(`/v1/listings/${listingId}`)
        .set(bearer(deviceA.token))
        .send({ status: 'completed' })
        .expect(200);
      expect(done.body.status).toBe('completed');

      const onB = await request(app).get(`/v1/listings/${listingId}`).expect(200);
      expect(onB.body.status).toBe('completed');

      const regress = await request(app)
        .patch(`/v1/listings/${listingId}`)
        .set(bearer(deviceA.token))
        .send({ status: 'open' })
        .expect(200);
      expect(regress.body.status).toBe('completed');

      const snap = await request(app).get(`/v1/mahalle/${MAHALLE_ID}/snapshot`).expect(200);
      expect(snap.body.listings.find((l) => l.id === listingId)?.status).toBe('completed');
    });
  });

  describe('çevrimdışı tarzı ayrışmış snapshot birleşimi', () => {
    const mergeMahalle = 'cicek';
    const lstId = 'lst_two_client_offline';
    const now = Date.now();
    let mergeToken;

    it('A ve B farklı snapshot push — her iki yanıt + yüksek durum kalır', async () => {
      const syncUser = await request(app)
        .post('/v1/session')
        .send({ displayName: 'Merge', mahalleId: mergeMahalle })
        .expect(201);
      mergeToken = syncUser.body.token;
      const mergeAuth = bearer(mergeToken);

      const snapA = await request(app)
        .put(`/v1/mahalle/${mergeMahalle}/snapshot`)
        .set(mergeAuth)
        .send({
          mahalleId: mergeMahalle,
          listings: [
            {
              id: lstId,
              type: 'offer',
              title: 'Lokal A',
              description: 'd',
              status: 'open',
              authorId: deviceA.uid,
              authorName: 'A',
              mahalleId: mergeMahalle,
              createdAt: now - 2000,
              updatedAt: now - 1000,
            },
          ],
          responses: [
            {
              id: 'rsp_offline_a',
              listingId: lstId,
              fromUserId: deviceB.uid,
              fromUserName: 'B',
              message: 'yanıt A cihazından',
              kind: 'reply',
              createdAt: now - 800,
              updatedAt: now - 800,
            },
          ],
          revisedAt: now - 900,
        })
        .expect(200);

      expect(snapA.body.listings[0].status).toBe('open');

      const snapB = await request(app)
        .put(`/v1/mahalle/${mergeMahalle}/snapshot`)
        .set(mergeAuth)
        .send({
          mahalleId: mergeMahalle,
          listings: [
            {
              id: lstId,
              type: 'offer',
              title: 'Lokal B',
              description: 'd',
              status: 'responded',
              authorId: deviceA.uid,
              authorName: 'A',
              mahalleId: mergeMahalle,
              createdAt: now - 2000,
              updatedAt: now - 100,
            },
          ],
          responses: [
            {
              id: 'rsp_offline_b',
              listingId: lstId,
              fromUserId: deviceA.uid,
              fromUserName: 'A',
              message: 'yanıt B cihazından',
              kind: 'reply',
              createdAt: now - 200,
              updatedAt: now - 200,
            },
          ],
          revisedAt: now - 50,
        })
        .expect(200);

      expect(snapB.body.listings.find((l) => l.id === lstId)?.status).toBe('responded');
      const responseIds = snapB.body.responses.map((r) => r.id).sort();
      expect(responseIds).toEqual(['rsp_offline_a', 'rsp_offline_b']);

      const finalSnap = await request(app)
        .get(`/v1/mahalle/${mergeMahalle}/snapshot`)
        .expect(200);
      expect(finalSnap.body.listings.find((l) => l.id === lstId)?.status).toBe('responded');
      expect(finalSnap.body.responses.map((r) => r.id).sort()).toEqual([
        'rsp_offline_a',
        'rsp_offline_b',
      ]);
    });

    it('tamamlanmış durum mergeStatus ile kazanır', async () => {
      const t = Date.now();
      const mergeAuth = bearer(mergeToken);
      await request(app)
        .put(`/v1/mahalle/${mergeMahalle}/snapshot`)
        .set(mergeAuth)
        .send({
          mahalleId: mergeMahalle,
          listings: [
            {
              id: lstId,
              type: 'offer',
              title: 'Completed push',
              description: 'd',
              status: 'completed',
              authorId: deviceA.uid,
              authorName: 'A',
              mahalleId: mergeMahalle,
              createdAt: t - 5000,
              updatedAt: t,
            },
          ],
          responses: [],
          revisedAt: t,
        })
        .expect(200);

      const after = await request(app)
        .put(`/v1/mahalle/${mergeMahalle}/snapshot`)
        .set(mergeAuth)
        .send({
          mahalleId: mergeMahalle,
          listings: [
            {
              id: lstId,
              type: 'offer',
              title: 'Open regress attempt',
              description: 'd',
              status: 'open',
              authorId: deviceA.uid,
              authorName: 'A',
              mahalleId: mergeMahalle,
              createdAt: t - 5000,
              updatedAt: t + 1,
            },
          ],
          responses: [],
          revisedAt: t + 1,
        })
        .expect(200);

      expect(after.body.listings.find((l) => l.id === lstId)?.status).toBe('completed');
    });
  });

  describe('eşzamanlı yanıt çakışması', () => {
    let conflictListingId;

    it('aynı ilana iki farklı yanıt — ikisi de snapshot’ta kalır', async () => {
      const listing = await request(app)
        .post(`/v1/mahalle/${MAHALLE_ID}/listings`)
        .set(bearer(deviceA.token))
        .send({
          type: 'need',
          title: 'Çakışma testi',
          description: 'concurrent',
        })
        .expect(201);
      conflictListingId = listing.body.id;

      const [r1, r2] = await Promise.all([
        request(app)
          .post(`/v1/listings/${conflictListingId}/responses`)
          .set(bearer(deviceB.token))
          .send({
            id: 'rsp_concurrent_1',
            message: 'İlk yanıt',
          }),
        request(app)
          .post(`/v1/listings/${conflictListingId}/responses`)
          .set(bearer(deviceA.token))
          .send({
            id: 'rsp_concurrent_2',
            message: 'İkinci yanıt',
          }),
      ]);

      expect([r1.status, r2.status].sort()).toEqual([201, 201]);

      const responses = await request(app)
        .get(`/v1/listings/${conflictListingId}/responses`)
        .expect(200);
      const ids = responses.body.map((r) => r.id).sort();
      expect(ids).toEqual(['rsp_concurrent_1', 'rsp_concurrent_2']);

      const snap = await request(app).get(`/v1/mahalle/${MAHALLE_ID}/snapshot`).expect(200);
      const onListing = snap.body.responses.filter((r) => r.listingId === conflictListingId);
      expect(onListing.map((r) => r.id).sort()).toEqual(['rsp_concurrent_1', 'rsp_concurrent_2']);
    });
  });
});