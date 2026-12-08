import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { mergeListing, mergeResponses, mergeSnapshots } from './merge';
import {
  ensureFirebaseAuth,
  getFirestoreDb,
  isFirebaseConfigured,
} from './firebase';
import { buildAuthHeaders } from '../services/apiClient';
import { getSnapshot, putSnapshot } from '../services/snapshotApi';
import { openMahalleSse } from './mahalleSse';
import { getSyncBackendKind, getSyncUrl } from './syncConfig';
import type { Listing, ListingResponse, MahalleSnapshot } from '../types';
import { normalizeStatus } from './status';

const localKey = (mahalleId: string) => `komsukapisi:mahalle-sync:v1:${mahalleId}`;

function emptySnap(mahalleId: string): MahalleSnapshot {
  return { mahalleId, listings: [], responses: [], revisedAt: Date.now() };
}

/**
 * Uzak mahalle snapshot çek.
 * Öncelik: Firebase → HTTP hub → AsyncStorage (tek cihaz demo).
 */
export async function pullMahalleSnapshot(mahalleId: string): Promise<MahalleSnapshot | null> {
  const kind = getSyncBackendKind();
  if (kind === 'firebase') return pullFirestore(mahalleId);
  if (kind === 'http') return pullHttp(mahalleId);
  return pullLocal(mahalleId);
}

/**
 * Snapshot gönder; sunucu/istemci birleştirmesi sonrası kanonik sonucu döner.
 */
export async function pushMahalleSnapshot(snap: MahalleSnapshot): Promise<MahalleSnapshot> {
  const kind = getSyncBackendKind();
  if (kind === 'firebase') {
    await pushFirestore(snap);
    const again = await pullFirestore(snap.mahalleId);
    return again ?? snap;
  }
  if (kind === 'http') {
    return pushHttp(snap);
  }
  await pushLocal(snap);
  return snap;
}

/** Gerçek zamanlı dinleme — Firebase onSnapshot veya HTTP kısa poll. */
export function subscribeMahalleSnapshot(
  mahalleId: string,
  onSnap: (snap: MahalleSnapshot) => void,
  onError?: (e: unknown) => void,
): () => void {
  const kind = getSyncBackendKind();
  if (kind === 'firebase') {
    return subscribeFirestore(mahalleId, onSnap, onError);
  }
  if (kind === 'http') {
    return subscribeHttp(mahalleId, onSnap, onError);
  }
  // Lokal: değişiklik yok; boş stop
  return () => {};
}

export function getActiveSyncLabel(): string {
  const kind = getSyncBackendKind();
  if (kind === 'firebase') return 'Cihazlar arası senkron';
  if (kind === 'http') return 'Mahalle senkronu';
  return 'Bu cihazda';
}

// ─── AsyncStorage ─────────────────────────────────────────────

async function pullLocal(mahalleId: string): Promise<MahalleSnapshot | null> {
  const raw = await AsyncStorage.getItem(localKey(mahalleId));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as MahalleSnapshot;
  } catch {
    return null;
  }
}

async function pushLocal(snap: MahalleSnapshot): Promise<void> {
  await AsyncStorage.setItem(localKey(snap.mahalleId), JSON.stringify(snap));
}

// ─── HTTP sync hub ────────────────────────────────────────────

async function pullHttp(mahalleId: string): Promise<MahalleSnapshot | null> {
  const base = getSyncUrl();
  if (!base) return null;
  try {
    const data = await getSnapshot(mahalleId);
    if (!data?.mahalleId) return null;
    return data;
  } catch {
    const auth = await buildAuthHeaders();
    const res = await fetch(`${base}/mahalle/${encodeURIComponent(mahalleId)}`, {
      headers: { Accept: 'application/json', ...auth },
    });
    if (!res.ok) throw new Error(`Sync pull HTTP ${res.status}`);
    const data = await res.json();
    if (!data || !data.mahalleId) return null;
    return data as MahalleSnapshot;
  }
}

async function pushHttp(snap: MahalleSnapshot): Promise<MahalleSnapshot> {
  const base = getSyncUrl();
  if (!base) return snap;
  try {
    return await putSnapshot(snap.mahalleId, snap);
  } catch {
    const auth = await buildAuthHeaders();
    const res = await fetch(`${base}/mahalle/${encodeURIComponent(snap.mahalleId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...auth },
      body: JSON.stringify(snap),
    });
    if (!res.ok) throw new Error(`Sync push HTTP ${res.status}`);
    return (await res.json()) as MahalleSnapshot;
  }
}

function mahalleEventStreamUrls(mahalleId: string): string[] {
  const base = getSyncUrl();
  if (!base) return [];
  const id = encodeURIComponent(mahalleId);
  return [`${base}/v1/mahalle/${id}/events`, `${base}/mahalle/${id}/events`];
}

/** SSE; bağlantı kurulamazsa 2.5s poll’a düşer. SSE aktifken poll kapalı. */
function subscribeHttp(
  mahalleId: string,
  onSnap: (snap: MahalleSnapshot) => void,
  onError?: (e: unknown) => void,
): () => void {
  let stopped = false;
  let sseActive = false;
  let stopPoll: (() => void) | null = null;

  const endPoll = () => {
    stopPoll?.();
    stopPoll = null;
  };

  const beginPoll = () => {
    if (stopped || sseActive || stopPoll) return;
    stopPoll = subscribeHttpPoll(mahalleId, onSnap, onError);
  };

  const urls = mahalleEventStreamUrls(mahalleId);
  let sse = openMahalleSse(urls, {
    onSnapshot: onSnap,
    onOpen: () => {
      sseActive = true;
      endPoll();
    },
    onFail: (e) => {
      onError?.(e);
      if (!stopped) beginPoll();
    },
  });

  const connectTimeout = setTimeout(() => {
    if (!stopped && !sseActive) {
      sse.close();
      sse = { close: () => {} };
      beginPoll();
    }
  }, 6000);

  return () => {
    stopped = true;
    clearTimeout(connectTimeout);
    sse.close();
    endPoll();
  };
}

function subscribeHttpPoll(
  mahalleId: string,
  onSnap: (snap: MahalleSnapshot) => void,
  onError?: (e: unknown) => void,
  intervalMs = 2500,
): () => void {
  let stopped = false;
  let lastRevised = 0;
  const tick = async () => {
    if (stopped) return;
    try {
      const snap = await pullHttp(mahalleId);
      if (snap && snap.revisedAt > lastRevised) {
        lastRevised = snap.revisedAt;
        onSnap(snap);
      }
    } catch (e) {
      onError?.(e);
    }
  };
  const id = setInterval(tick, intervalMs);
  tick();
  return () => {
    stopped = true;
    clearInterval(id);
  };
}

// ─── Firestore ────────────────────────────────────────────────

async function pullFirestore(mahalleId: string): Promise<MahalleSnapshot | null> {
  await ensureFirebaseAuth();
  const db = getFirestoreDb();
  if (!db) return null;

  const [listingsQs, responsesQs] = await Promise.all([
    getDocs(collection(db, 'mahalle', mahalleId, 'listings')),
    getDocs(collection(db, 'mahalle', mahalleId, 'responses')),
  ]);

  const listings = listingsQs.docs.map((d) => {
    const raw = d.data() as Listing;
    return { ...raw, id: d.id, status: normalizeStatus(raw.status) };
  });
  const responses = responsesQs.docs.map((d) => {
    const raw = d.data() as ListingResponse;
    return { ...raw, id: d.id };
  });

  if (listings.length === 0 && responses.length === 0) return null;
  return {
    mahalleId,
    listings,
    responses,
    revisedAt: Date.now(),
  };
}

/**
 * Her belgeyi ayrı yazar; istemci zaten merge etmiş olsa da
 * eşzamanlı yazımlarda status max rank korunur (yeniden merge).
 */
async function pushFirestore(snap: MahalleSnapshot): Promise<void> {
  await ensureFirebaseAuth();
  const db = getFirestoreDb();
  if (!db) return;

  // Mevcut uzak ile birleştir (çakışma)
  const remote = await pullFirestore(snap.mahalleId);
  const merged = remote
    ? mergeSnapshots(snap, remote)
    : { ...snap, revisedAt: Date.now() };

  const BATCH = 400;
  const listingWrites = merged.listings;
  const responseWrites = merged.responses;

  for (let i = 0; i < listingWrites.length; i += BATCH) {
    const batch = writeBatch(db);
    const chunk = listingWrites.slice(i, i + BATCH);
    for (const item of chunk) {
      const ref = doc(db, 'mahalle', snap.mahalleId, 'listings', item.id);
      batch.set(ref, { ...item, status: normalizeStatus(item.status) }, { merge: true });
    }
    batch.set(
      doc(db, 'mahalle', snap.mahalleId),
      { revisedAt: merged.revisedAt, mahalleId: snap.mahalleId },
      { merge: true },
    );
    await batch.commit();
  }

  for (let i = 0; i < responseWrites.length; i += BATCH) {
    const batch = writeBatch(db);
    const chunk = responseWrites.slice(i, i + BATCH);
    for (const r of chunk) {
      const ref = doc(db, 'mahalle', snap.mahalleId, 'responses', r.id);
      batch.set(ref, r, { merge: true });
    }
    await batch.commit();
  }

  // Status alanını özellikle max-rank ile güçlendir (merge:true bazen eski status bırakabilir)
  if (remote) {
    for (const item of merged.listings) {
      const prev = remote.listings.find((x) => x.id === item.id);
      if (prev) {
        const fixed = mergeListing(prev, item);
        if (fixed.status !== item.status || fixed.updatedAt !== item.updatedAt) {
          const batch = writeBatch(db);
          batch.set(
            doc(db, 'mahalle', snap.mahalleId, 'listings', item.id),
            fixed,
            { merge: true },
          );
          await batch.commit();
        }
      }
    }
  }
}

function subscribeFirestore(
  mahalleId: string,
  onSnap: (snap: MahalleSnapshot) => void,
  onError?: (e: unknown) => void,
): () => void {
  const db = getFirestoreDb();
  if (!db) return () => {};

  let listings: Listing[] = [];
  let responses: ListingResponse[] = [];
  let readyListings = false;
  let readyResponses = false;

  const emit = () => {
    if (!readyListings || !readyResponses) return;
    onSnap({
      mahalleId,
      listings,
      responses: mergeResponses(responses, []),
      revisedAt: Date.now(),
    });
  };

  let unsubL: Unsubscribe = () => {};
  let unsubR: Unsubscribe = () => {};

  ensureFirebaseAuth()
    .then(() => {
      unsubL = onSnapshot(
        collection(db, 'mahalle', mahalleId, 'listings'),
        (qs) => {
          listings = qs.docs.map((d) => {
            const raw = d.data() as Listing;
            return { ...raw, id: d.id, status: normalizeStatus(raw.status) };
          });
          readyListings = true;
          emit();
        },
        (err) => onError?.(err),
      );
      unsubR = onSnapshot(
        collection(db, 'mahalle', mahalleId, 'responses'),
        (qs) => {
          responses = qs.docs.map((d) => {
            const raw = d.data() as ListingResponse;
            return { ...raw, id: d.id };
          });
          readyResponses = true;
          emit();
        },
        (err) => onError?.(err),
      );
    })
    .catch((e) => onError?.(e));

  return () => {
    unsubL();
    unsubR();
  };
}

export { isFirebaseConfigured };
