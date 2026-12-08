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
  const monotonic = mergeStatus(
    aW ? 'open' : normalizeStatus(a.status),
    bW ? 'open' : normalizeStatus(b.status),
  );
  let status = monotonic;
  if (monotonic === 'completed') {
    status = 'completed';
  } else if (aW && bW) {
    status = 'withdrawn';
  } else if (aW && aUp >= bUp) {
    status = 'withdrawn';
  } else if (bW && bUp >= aUp) {
    status = 'withdrawn';
  }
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

function mergeResponses(local, remote) {
  const map = new Map();
  for (const r of [...(local || []), ...(remote || [])]) {
    const prev = map.get(r.id);
    const rUp = r.updatedAt ?? r.createdAt ?? 0;
    const pUp = prev ? prev.updatedAt ?? prev.createdAt ?? 0 : -1;
    if (!prev || rUp >= pUp) map.set(r.id, r);
  }
  return [...map.values()].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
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
  const aUp = a.updatedAt ?? a.createdAt ?? 0;
  const bUp = b.updatedAt ?? b.createdAt ?? 0;
  return aUp >= bUp ? a : b;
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
