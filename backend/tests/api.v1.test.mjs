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
  process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'komsukapi-test-'));
  // store may already be loaded — createApp reads live store helpers
  const { createApp } = require('../src/server.js');
  app = createApp();
});

describe('KomşuKapısı API v1', () => {
  it('GET /health returns ok and api v1', async () => {
    const res = await request(app).get('/health').expect(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.api).toBe('v1');
  });

  it('GET /v1/neighborhoods returns at least 3 neighborhoods', async () => {
    const res = await request(app).get('/v1/neighborhoods').expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(3);
  });

  it('POST /v1/session returns uid', async () => {
    const res = await request(app)
      .post('/v1/session')
      .send({ displayName: 'Test Komşu', mahalleId: MAHALLE_ID })
      .expect(201);
    expect(res.body.uid).toBeTruthy();
    expect(typeof res.body.uid).toBe('string');
  });

  let listingId;
  let authorId;
  let responderId;

  it('POST listing to mahalle creates open listing', async () => {
    authorId = 'author_test_1';
    const res = await request(app)
      .post(`/v1/mahalle/${MAHALLE_ID}/listings`)
      .send({
        type: 'need',
        title: 'Test ihtiyacı',
        description: 'API test ilanı',
        authorId,
        authorName: 'Yazar',
      })
      .expect(201);
    listingId = res.body.id;
    expect(res.body.status).toBe('open');
    expect(res.body.mahalleId).toBe(MAHALLE_ID);
  });

  it('POST response bumps listing status to responded', async () => {
    responderId = 'responder_test_1';
    const res = await request(app)
      .post(`/v1/listings/${listingId}/responses`)
      .send({
        fromUserId: responderId,
        fromUserName: 'Yanıtlayan',
        message: 'Yardım edebilirim',
      })
      .expect(201);
    expect(res.body.listing.status).toBe('responded');
    expect(res.body.response.listingId).toBe(listingId);

    const listing = await request(app).get(`/v1/listings/${listingId}`).expect(200);
    expect(listing.body.status).toBe('responded');
  });

  it('PATCH complete by author sets completed', async () => {
    const res = await request(app)
      .patch(`/v1/listings/${listingId}`)
      .send({ status: 'completed', actorId: authorId })
      .expect(200);
    expect(res.body.status).toBe('completed');
  });

  it('PATCH regress to open keeps completed (monotonic)', async () => {
    const res = await request(app)
      .patch(`/v1/listings/${listingId}`)
      .send({ status: 'open', actorId: authorId })
      .expect(200);
    expect(res.body.status).toBe('completed');
  });

  it('PUT snapshot merge: completed wins; both responses kept', async () => {
    const mergeMahalle = 'cicek';
    const lstId = 'lst_merge_test';
    const now = Date.now();

    await request(app)
      .put(`/v1/mahalle/${mergeMahalle}/snapshot`)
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
});
