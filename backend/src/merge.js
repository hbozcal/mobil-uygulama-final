/** Durum rank — istemciyle aynı kural (geriye gitmez). withdrawn burada yok (ayrı yaşam döngüsü). */
const STATUS_RANK = { open: 0, responded: 1, completed: 2 };

/** İlan sahibi geri çektiğinde kullanılır; açık listelerde gösterilmez, snapshot'ta kalır. */
function isWithdrawn(raw) {
  return raw === 'withdrawn';
}

function normalizeStatus(raw) {
  if (raw === 'withdrawn') return 'withdrawn';
  if (raw === 'responded') return 'responded';
  if (raw === 'completed' || raw === 'closed') return 'completed';
  return 'open';
}

function mergeStatus(a, b) {
  const x = normalizeStatus(a);
  const y = normalizeStatus(b);
  return STATUS_RANK[x] >= STATUS_RANK[y] ? x : y;
}

function mergeListing(a, b) {
  const aUp = a.updatedAt ?? a.createdAt ?? 0;
  const bUp = b.updatedAt ?? b.createdAt ?? 0;
  const newer = aUp >= bUp ? a : b;
  const aW = isWithdrawn(a.status);
  const bW = isWithdrawn(b.status);
  // Soft-delete yapışır: daha yeni "open" kopya geri çekilmiş ilanı diriltmez.
  const status =
    aW || bW
      ? 'withdrawn'
      : mergeStatus(normalizeStatus(a.status), normalizeStatus(b.status));
  return {
    ...newer,
    status,
    createdAt: Math.min(a.createdAt ?? aUp, b.createdAt ?? bUp),
    updatedAt: Math.max(aUp, bUp),
    imageUri: newer.imageUri ?? a.imageUri ?? b.imageUri ?? null,
  };
}

function mergeListings(local, remote) {
  const map = new Map();
  for (const item of local || []) {
    map.set(item.id, { ...item, status: normalizeStatus(item.status) });
  }
  for (const item of remote || []) {
    const prev = map.get(item.id);
    const next = { ...item, status: normalizeStatus(item.status) };
    map.set(item.id, prev ? mergeListing(prev, next) : next);
  }
  return [...map.values()].sort((x, y) => (y.createdAt ?? 0) - (x.createdAt ?? 0));
}

const RESPONSE_KIND_RANK = { reply: 0, accept: 1, complete: 2 };

function mergeResponseKind(a, b) {
  const ra = RESPONSE_KIND_RANK[a || 'reply'] ?? 0;
  const rb = RESPONSE_KIND_RANK[b || 'reply'] ?? 0;
  return ra >= rb ? a || 'reply' : b || 'reply';
}

function mergeResponses(local, remote) {
  const map = new Map();
  for (const r of [...(local || []), ...(remote || [])]) {
    const prev = map.get(r.id);
    if (!prev) {
      map.set(r.id, r);
      continue;
    }
    map.set(r.id, mergeResponsePair(prev, r));
  }
  return [...map.values()].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
}

function mergeResponsePair(a, b) {
  const aUp = a.updatedAt ?? a.createdAt ?? 0;
  const bUp = b.updatedAt ?? b.createdAt ?? 0;
  const newer = bUp >= aUp ? b : a;
  return {
    ...newer,
    kind: mergeResponseKind(a.kind, b.kind),
    createdAt: Math.min(a.createdAt ?? aUp, b.createdAt ?? bUp),
    updatedAt: Math.max(aUp, bUp),
  };
}

function mergeSnapshots(a, b) {
  if (!a) return b;
  if (!b) return a;
  if (a.mahalleId !== b.mahalleId) {
    throw new Error('Mahalle uyuşmazlığı');
  }
  return {
    mahalleId: a.mahalleId,
    listings: mergeListings(a.listings, b.listings),
    responses: mergeResponses(a.responses, b.responses),
    revisedAt: Math.max(a.revisedAt || 0, b.revisedAt || 0, Date.now()),
  };
}

function mergeResponse(a, b) {
  if (!a) return b;
  if (!b) return a;
  return mergeResponsePair(a, b);
}

module.exports = {
  mergeSnapshots,
  normalizeStatus,
  mergeStatus,
  isWithdrawn,
  mergeListing,
  mergeResponse,
  mergeListings,
  mergeResponses,
};
