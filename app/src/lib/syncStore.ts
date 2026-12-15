import AsyncStorage from '@react-native-async-storage/async-storage';
import { t } from '../i18n';
import { buildAuthHeaders } from '../services/apiClient';
import { getSnapshot, putSnapshot } from '../services/snapshotApi';
import { openMahalleSse } from './mahalleSse';
import { getSyncBackendKind, getSyncUrl } from './syncConfig';
import type { MahalleSnapshot } from '../types';

/** Firebase yalnız ihtiyaçta yüklenir (soğuk açılış / tree-shake). */
async function firestoreMod() {
  return import('./syncFirestore');
}

const localKey = (mahalleId: string) => `komsukapisi:mahalle-sync:v1:${mahalleId}`;

/**
 * Uzak mahalle snapshot çek.
 * Öncelik: Firebase → HTTP hub → AsyncStorage (tek cihaz demo).
 */
export async function pullMahalleSnapshot(mahalleId: string): Promise<MahalleSnapshot | null> {
  const kind = getSyncBackendKind();
  if (kind === 'firebase') {
    const m = await firestoreMod();
    return m.pullFirestore(mahalleId);
  }
  if (kind === 'http') return pullHttp(mahalleId);
  return pullLocal(mahalleId);
}

/**
 * Snapshot gönder; sunucu/istemci birleştirmesi sonrası kanonik sonucu döner.
 */
export async function pushMahalleSnapshot(snap: MahalleSnapshot): Promise<MahalleSnapshot> {
  const kind = getSyncBackendKind();
  if (kind === 'firebase') {
    const m = await firestoreMod();
    await m.pushFirestore(snap);
    const again = await m.pullFirestore(snap.mahalleId);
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
    let stop = () => {};
    let cancelled = false;
    void firestoreMod()
      .then((m) => {
        if (cancelled) return;
        stop = m.subscribeFirestore(mahalleId, onSnap, onError);
      })
      .catch((e) => onError?.(e));
    return () => {
      cancelled = true;
      stop();
    };
  }
  if (kind === 'http') {
    return subscribeHttp(mahalleId, onSnap, onError);
  }
  // Lokal: değişiklik yok; boş stop
  return () => {};
}

export function getActiveSyncLabel(): string {
  const kind = getSyncBackendKind();
  if (kind === 'firebase') return t('sync.firebase');
  if (kind === 'http') return t('sync.http');
  return t('sync.local');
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
