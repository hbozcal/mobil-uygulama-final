/**
 * Aşama 8 — iki istemci sync duman testi.
 * Çalışan sunucuya bağlanır (PORT/8787) veya geçici createApp başlatır.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const MAHALLE_ID = 'yesiltepe';
const DEFAULT_PORT = Number(process.env.PORT || 8787);

let passCount = 0;
let failCount = 0;

function pass(label) {
  passCount += 1;
  console.log(`PASS: ${label}`);
}

function fail(label, detail) {
  failCount += 1;
  const extra = detail ? ` — ${detail}` : '';
  console.log(`FAIL: ${label}${extra}`);
}

async function fetchJson(base, method, urlPath, body, token) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${base}${urlPath}`, {
    method,
    headers: Object.keys(headers).length ? headers : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, body: json };
}

async function tryLiveBase() {
  const base = `http://127.0.0.1:${DEFAULT_PORT}`;
  try {
    const { status, body } = await fetchJson(base, 'GET', '/health');
    if (status === 200 && body?.ok && body?.api === 'v1') {
      return { base, ephemeral: false };
    }
  } catch {
    // sunucu yok
  }
  return null;
}

async function startEphemeral() {
  process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'komsukapi-smoke2c-'));
  const { createApp } = require('../src/server.js');
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : DEFAULT_PORT;
  return {
    base: `http://127.0.0.1:${port}`,
    ephemeral: true,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

async function runChecks(base) {
  const sessionA = await fetchJson(base, 'POST', '/v1/session', {
    displayName: 'Smoke A',
    mahalleId: MAHALLE_ID,
  });
  const sessionB = await fetchJson(base, 'POST', '/v1/session', {
    displayName: 'Smoke B',
    mahalleId: MAHALLE_ID,
  });
  if (sessionA.status !== 201 || !sessionA.body?.uid) {
    fail('İki oturum oluşturma', 'Cihaz A oturumu başarısız');
    return;
  }
  if (sessionB.status !== 201 || !sessionB.body?.uid) {
    fail('İki oturum oluşturma', 'Cihaz B oturumu başarısız');
    return;
  }
  if (!sessionA.body?.token || !sessionB.body?.token) {
    fail('İki oturum oluşturma', 'token yok (Faz 1 Bearer)');
    return;
  }
  pass('İki oturum (cihaz A / B) oluşturuldu');
  const deviceA = sessionA.body.uid;
  const deviceB = sessionB.body.uid;
  const tokenA = sessionA.body.token;
  const tokenB = sessionB.body.token;

  const created = await fetchJson(
    base,
    'POST',
    `/v1/mahalle/${MAHALLE_ID}/listings`,
    {
      type: 'need',
      title: 'Smoke ilan',
      description: 'two-client',
      authorId: deviceA,
      authorName: 'Smoke A',
    },
    tokenA,
  );
  if (created.status !== 201 || created.body?.status !== 'open') {
    fail('A ilan açar (open)', `status=${created.status}`);
    return;
  }
  pass('A ilanı open olarak oluşturdu');
  const listingId = created.body.id;

  const seenOpen = await fetchJson(base, 'GET', `/v1/listings/${listingId}`);
  if (seenOpen.body?.status !== 'open') {
    fail('B ilanı open görür', seenOpen.body?.status);
  } else {
    pass('B (GET) ilanı open görür');
  }

  const responded = await fetchJson(
    base,
    'POST',
    `/v1/listings/${listingId}/responses`,
    {
      fromUserId: deviceB,
      fromUserName: 'Smoke B',
      message: 'Yanıt',
    },
    tokenB,
  );
  if (responded.status !== 201 || responded.body?.listing?.status !== 'responded') {
    fail('B yanıtlar → responded', JSON.stringify(responded.body));
  } else {
    pass('B yanıtladı → responded');
  }

  const onA = await fetchJson(base, 'GET', `/v1/listings/${listingId}`);
  if (onA.body?.status !== 'responded') {
    fail('A anında responded görür', onA.body?.status);
  } else {
    pass('A anında responded görür (gerçek zamanlı hub)');
  }

  const completed = await fetchJson(
    base,
    'PATCH',
    `/v1/listings/${listingId}`,
    {
      status: 'completed',
      actorId: deviceA,
    },
    tokenA,
  );
  if (completed.status !== 200 || completed.body?.status !== 'completed') {
    fail('A tamamlar → completed', JSON.stringify(completed.body));
  } else {
    pass('A tamamladı → completed');
  }

  const regress = await fetchJson(
    base,
    'PATCH',
    `/v1/listings/${listingId}`,
    {
      status: 'open',
      actorId: deviceA,
    },
    tokenA,
  );
  if (regress.body?.status !== 'completed') {
    fail('open geri dönüş engellendi (monoton)', regress.body?.status);
  } else {
    pass('open → completed geri dönüş yok (monoton)');
  }

  const mergeMahalle = `smoke_${Date.now().toString(36)}`;
  const lstId = `lst_smoke_${Date.now().toString(36)}`;
  const now = Date.now();

  await fetchJson(
    base,
    'PUT',
    `/v1/mahalle/${mergeMahalle}/snapshot`,
    {
      mahalleId: mergeMahalle,
      listings: [
        {
          id: lstId,
          type: 'offer',
          title: 'Snap A',
          description: 'd',
          status: 'open',
          authorId: deviceA,
          authorName: 'A',
          mahalleId: mergeMahalle,
          createdAt: now - 1000,
          updatedAt: now - 500,
        },
      ],
      responses: [
        {
          id: 'rsp_smoke_a',
          listingId: lstId,
          fromUserId: deviceB,
          fromUserName: 'B',
          message: 'a',
          kind: 'reply',
          createdAt: now - 400,
          updatedAt: now - 400,
        },
      ],
      revisedAt: now - 450,
    },
    tokenA,
  );

  const merged = await fetchJson(
    base,
    'PUT',
    `/v1/mahalle/${mergeMahalle}/snapshot`,
    {
      mahalleId: mergeMahalle,
      listings: [
        {
          id: lstId,
          type: 'offer',
          title: 'Snap B',
          description: 'd',
          status: 'responded',
          authorId: deviceA,
          authorName: 'A',
          mahalleId: mergeMahalle,
          createdAt: now - 1000,
          updatedAt: now - 50,
        },
      ],
      responses: [
        {
          id: 'rsp_smoke_b',
          listingId: lstId,
          fromUserId: deviceA,
          fromUserName: 'A',
          message: 'b',
          kind: 'reply',
          createdAt: now - 100,
          updatedAt: now - 100,
        },
      ],
      revisedAt: now,
    },
    tokenB,
  );

  const mergedIds = (merged.body?.responses || []).map((r) => r.id).sort();
  const mergedStatus = merged.body?.listings?.find((l) => l.id === lstId)?.status;
  if (mergedStatus !== 'responded' || mergedIds.join(',') !== 'rsp_smoke_a,rsp_smoke_b') {
    fail('Ayrışmış snapshot birleşimi', `status=${mergedStatus} responses=${mergedIds.join(',')}`);
  } else {
    pass('Ayrışmış snapshot: iki yanıt + yüksek durum');
  }

  const conflict = await fetchJson(
    base,
    'POST',
    `/v1/mahalle/${MAHALLE_ID}/listings`,
    {
      type: 'need',
      title: 'Concurrent',
      description: 'x',
      authorId: deviceA,
      authorName: 'A',
    },
    tokenA,
  );
  const cId = conflict.body?.id;
  const suffix = Date.now().toString(36);
  const [c1, c2] = await Promise.all([
    fetchJson(
      base,
      'POST',
      `/v1/listings/${cId}/responses`,
      {
        id: `rsp_c1_${suffix}`,
        fromUserId: deviceB,
        fromUserName: 'B',
        message: '1',
      },
      tokenB,
    ),
    fetchJson(
      base,
      'POST',
      `/v1/listings/${cId}/responses`,
      {
        id: `rsp_c2_${suffix}`,
        fromUserId: deviceA,
        fromUserName: 'A',
        message: '2',
      },
      tokenA,
    ),
  ]);
  const snap = await fetchJson(base, 'GET', `/v1/mahalle/${MAHALLE_ID}/snapshot`);
  const onListing = (snap.body?.responses || []).filter((r) => r.listingId === cId);
  const cIds = onListing.map((r) => r.id).sort();
  if (c1.status !== 201 || c2.status !== 201 || cIds.length !== 2) {
    fail('Eşzamanlı iki yanıt kaybolmaz', `statuses=${c1.status},${c2.status} count=${cIds.length}`);
  } else {
    pass('Eşzamanlı iki yanıt snapshot’ta korundu');
  }
}

async function main() {
  let ctx = await tryLiveBase();
  if (ctx) {
    console.log(`Sunucu: canlı ${ctx.base}`);
  } else {
    ctx = await startEphemeral();
    console.log(`Sunucu: geçici ${ctx.base}`);
  }

  try {
    await runChecks(ctx.base);
  } catch (e) {
    fail('Beklenmeyen hata', e instanceof Error ? e.message : String(e));
  }

  if (ctx.ephemeral && ctx.close) {
    await ctx.close();
  }

  console.log(`\nÖzet: ${passCount} PASS, ${failCount} FAIL`);
  if (failCount > 0) {
    process.exit(1);
  }
}

main();