/**
 * Aşama 9 — mobil istemci `/v1` sözleşme duman testi.
 * `mobile/src/services/mobileApi.ts` ile aynı yolları dener.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const KANIT_DIR = path.join(REPO_ROOT, 'docs', 'kanit');
const SUMMARY_PATH = path.join(KANIT_DIR, 'asama-9-mobile-contract.json');

const MAHALLE_ID = 'yesiltepe';
const DEFAULT_BASE = process.env.API_URL || `http://127.0.0.1:${Number(process.env.PORT || 8787)}`;

let passCount = 0;
let failCount = 0;
const results = [];

function record(ok, label, detail) {
  if (ok) {
    passCount += 1;
    console.log(`PASS: ${label}`);
    results.push({ ok: true, label });
  } else {
    failCount += 1;
    const extra = detail ? ` — ${detail}` : '';
    console.log(`FAIL: ${label}${extra}`);
    results.push({ ok: false, label, detail: detail || null });
  }
}

async function fetchJson(base, method, urlPath, body, token) {
  const headers = { Accept: 'application/json' };
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${base}${urlPath}`, {
    method,
    headers,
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

function hasKeys(obj, keys) {
  return obj && typeof obj === 'object' && keys.every((k) => Object.prototype.hasOwnProperty.call(obj, k));
}

function assertListingShape(l, ctx) {
  const keys = ['id', 'type', 'title', 'status', 'authorId', 'mahalleId', 'createdAt', 'updatedAt'];
  if (!hasKeys(l, keys)) {
    record(false, ctx, `eksik alan: ${keys.filter((k) => !l?.[k] && l?.[k] !== 0).join(',')}`);
    return false;
  }
  if (l.type !== 'need' && l.type !== 'offer') {
    record(false, ctx, `type=${l.type}`);
    return false;
  }
  record(true, ctx);
  return true;
}

function assertResponseShape(r, ctx) {
  const keys = ['id', 'listingId', 'fromUserId', 'message', 'kind'];
  if (!hasKeys(r, keys)) {
    record(false, ctx, `eksik alan`);
    return false;
  }
  record(true, ctx);
  return true;
}

async function tryLiveBase() {
  try {
    const u = new URL(DEFAULT_BASE);
    const { status, body } = await fetchJson(`${u.protocol}//${u.host}`, 'GET', '/health');
    if (status === 200 && body?.ok && body?.api === 'v1') {
      return { base: `${u.protocol}//${u.host}`, ephemeral: false };
    }
  } catch {
    // sunucu yok
  }
  return null;
}

async function startEphemeral() {
  process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'komsukapi-smoke-mc-'));
  const { createApp } = require('../src/server.js');
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 8787;
  return {
    base: `http://127.0.0.1:${port}`,
    ephemeral: true,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

async function runContract(base) {
  const suffix = Date.now().toString(36);
  const clientListingId = `lst_client_${suffix}`;

  const sessionCreate = await fetchJson(base, 'POST', '/v1/session', {
    displayName: 'Sözleşme Duman',
    mahalleId: MAHALLE_ID,
  });
  if (sessionCreate.status !== 201 || !sessionCreate.body?.uid) {
    record(false, 'POST /v1/session → uid', `status=${sessionCreate.status}`);
    return { uid: null };
  }
  if (!sessionCreate.body?.token) {
    record(false, 'POST /v1/session → token', 'token yok');
    return { uid: null };
  }
  record(true, 'POST /v1/session → uid');
  const uid = sessionCreate.body.uid;
  const token = sessionCreate.body.token;

  const sessionPatch = await fetchJson(
    base,
    'PATCH',
    `/v1/session/${encodeURIComponent(uid)}`,
    { displayName: 'Sözleşme Güncel' },
    token,
  );
  if (sessionPatch.status !== 200 || sessionPatch.body?.uid !== uid) {
    record(false, 'PATCH /v1/session/:uid', `status=${sessionPatch.status}`);
  } else {
    record(true, 'PATCH /v1/session/:uid');
  }

  const neighborhoods = await fetchJson(base, 'GET', '/v1/neighborhoods');
  if (
    neighborhoods.status !== 200 ||
    !Array.isArray(neighborhoods.body) ||
    neighborhoods.body.length < 1 ||
    !neighborhoods.body.some((n) => n?.id === MAHALLE_ID)
  ) {
    record(false, 'GET /v1/neighborhoods', `status=${neighborhoods.status}`);
  } else {
    record(true, 'GET /v1/neighborhoods');
  }

  const created = await fetchJson(
    base,
    'POST',
    `/v1/mahalle/${MAHALLE_ID}/listings`,
    {
      id: clientListingId,
      type: 'offer',
      title: 'Sözleşme ilanı',
      description: 'mobil api smoke',
      authorId: uid,
      authorName: 'Sözleşme',
    },
    token,
  );
  if (created.status !== 201) {
    record(false, 'POST /v1/mahalle/:id/listings (client id)', `status=${created.status}`);
    return { uid };
  }
  assertListingShape(created.body, 'POST listing şekli (id,type,title,status,authorId,mahalleId,createdAt,updatedAt)');
  if (created.body?.id !== clientListingId) {
    record(false, 'POST listing istemci id korunur', created.body?.id);
  } else {
    record(true, 'POST listing istemci id korunur');
  }
  const listingId = created.body.id;

  const listed = await fetchJson(base, 'GET', `/v1/mahalle/${MAHALLE_ID}/listings?status=active`);
  const listItems = Array.isArray(listed.body) ? listed.body : listed.body?.items;
  if (listed.status !== 200 || !Array.isArray(listItems)) {
    record(false, 'GET /v1/mahalle/:id/listings', `status=${listed.status}`);
  } else {
    const found = listItems.find((l) => l.id === listingId);
    if (!found) {
      record(false, 'GET listings dizide ilan', 'bulunamadı');
    } else {
      assertListingShape(found, 'GET listings öğe şekli');
    }
  }

  const got = await fetchJson(base, 'GET', `/v1/listings/${encodeURIComponent(listingId)}`);
  if (got.status !== 200) {
    record(false, 'GET /v1/listings/:id', `status=${got.status}`);
  } else {
    assertListingShape(got.body, 'GET listing şekli');
  }

  const responder = await fetchJson(base, 'POST', '/v1/session', {
    displayName: 'Yanıtlayan',
    mahalleId: MAHALLE_ID,
  });
  const responderId = responder.body?.uid || `${uid}_b`;
  const responderToken = responder.body?.token;

  const responseCreate = await fetchJson(
    base,
    'POST',
    `/v1/listings/${encodeURIComponent(listingId)}/responses`,
    {
      fromUserId: responderId,
      fromUserName: 'Yanıtlayan',
      message: 'Merhaba',
      kind: 'reply',
    },
    responderToken,
  );
  if (responseCreate.status !== 201 || !responseCreate.body?.response || !responseCreate.body?.listing) {
    record(false, 'POST /v1/listings/:id/responses', `status=${responseCreate.status}`);
  } else {
    assertResponseShape(responseCreate.body.response, 'POST response şekli (id,listingId,fromUserId,message,kind)');
    assertListingShape(responseCreate.body.listing, 'POST response → listing şekli');
  }

  const responseList = await fetchJson(base, 'GET', `/v1/listings/${encodeURIComponent(listingId)}/responses`);
  if (responseList.status !== 200 || !Array.isArray(responseList.body) || responseList.body.length < 1) {
    record(false, 'GET /v1/listings/:id/responses', `status=${responseList.status}`);
  } else {
    assertResponseShape(responseList.body[0], 'GET responses öğe şekli');
  }

  const completed = await fetchJson(
    base,
    'PATCH',
    `/v1/listings/${encodeURIComponent(listingId)}`,
    {
      status: 'completed',
      actorId: uid,
    },
    token,
  );
  if (completed.status !== 200 || completed.body?.status !== 'completed') {
    record(false, 'PATCH /v1/listings/:id completed', JSON.stringify(completed.body?.status));
  } else {
    record(true, 'PATCH /v1/listings/:id → completed');
  }

  const snapGet = await fetchJson(base, 'GET', `/v1/mahalle/${MAHALLE_ID}/snapshot`);
  if (snapGet.status !== 200 && snapGet.status !== 404) {
    record(false, 'GET /v1/mahalle/:id/snapshot', `status=${snapGet.status}`);
  } else if (snapGet.status === 200 && snapGet.body) {
    const s = snapGet.body;
    if (!hasKeys(s, ['mahalleId', 'listings', 'responses', 'revisedAt'])) {
      record(false, 'GET snapshot üst şekil', 'mahalleId/listings/responses/revisedAt');
    } else {
      record(true, 'GET /v1/mahalle/:id/snapshot şekli');
    }
  } else {
    record(true, 'GET /v1/mahalle/:id/snapshot (boş/404 kabul)');
  }

  const now = Date.now();
  const putBody = {
    mahalleId: MAHALLE_ID,
    listings: [
      {
        id: listingId,
        type: 'offer',
        title: 'Sözleşme ilanı',
        description: 'mobil api smoke',
        status: 'completed',
        authorId: uid,
        authorName: 'Sözleşme',
        mahalleId: MAHALLE_ID,
        createdAt: now - 5000,
        updatedAt: now,
      },
    ],
    responses: (responseList.body || []).slice(0, 1),
    revisedAt: now,
  };
  const snapPut = await fetchJson(base, 'PUT', `/v1/mahalle/${MAHALLE_ID}/snapshot`, putBody, token);
  if (snapPut.status !== 200 || !hasKeys(snapPut.body, ['mahalleId', 'listings', 'responses', 'revisedAt'])) {
    record(false, 'PUT /v1/mahalle/:id/snapshot', `status=${snapPut.status}`);
  } else {
    record(true, 'PUT /v1/mahalle/:id/snapshot şekli');
  }

  return { uid, listingId };
}

function writeSummary(meta) {
  fs.mkdirSync(KANIT_DIR, { recursive: true });
  const payload = {
    generatedAt: new Date().toISOString(),
    ...meta,
    passCount,
    failCount,
    ok: failCount === 0,
    checks: results,
  };
  fs.writeFileSync(SUMMARY_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}

async function main() {
  let ctx = await tryLiveBase();
  const serverMode = ctx ? 'live' : 'ephemeral';
  if (ctx) {
    console.log(`Sunucu: canlı ${ctx.base}`);
  } else {
    ctx = await startEphemeral();
    console.log(`Sunucu: geçici ${ctx.base}`);
  }

  let paths = {};
  try {
    paths = await runContract(ctx.base);
  } catch (e) {
    record(false, 'Beklenmeyen hata', e instanceof Error ? e.message : String(e));
  }

  if (ctx.ephemeral && ctx.close) {
    await ctx.close();
  }

  writeSummary({
    apiBase: ctx.base,
    serverMode,
    mahalleId: MAHALLE_ID,
    sessionUid: paths.uid || null,
    listingId: paths.listingId || null,
    summaryPath: SUMMARY_PATH,
  });

  console.log(`\nÖzet: ${passCount} PASS, ${failCount} FAIL`);
  console.log(`JSON: ${SUMMARY_PATH}`);
  if (failCount > 0) {
    process.exit(1);
  }
}

main();