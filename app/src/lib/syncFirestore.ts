/**
 * Firebase Firestore sync — yalnız backend=firebase iken dinamik import edilir.
 */
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { ensureFirebaseAuth, getFirestoreDb, isFirebaseConfigured } from './firebase';
import { mergeListing, mergeResponses, mergeSnapshots } from './merge';
import { normalizeStatus } from './status';
import type { Listing, ListingResponse, MahalleSnapshot } from '../types';

export { isFirebaseConfigured };

function listingFromRemote(id: string, raw: Listing): Listing {
  const status =
    String(raw.status) === 'withdrawn'
      ? ('withdrawn' as Listing['status'])
      : normalizeStatus(raw.status);
  return { ...raw, id, status };
}

function statusForWrite(status: string): string {
  if (status === 'withdrawn') return 'withdrawn';
  return normalizeStatus(status);
}

export async function pullFirestore(mahalleId: string): Promise<MahalleSnapshot | null> {
  await ensureFirebaseAuth();
  const db = getFirestoreDb();
  if (!db) return null;

  const [listingsQs, responsesQs] = await Promise.all([
    getDocs(collection(db, 'mahalle', mahalleId, 'listings')),
    getDocs(collection(db, 'mahalle', mahalleId, 'responses')),
  ]);

  const listings = listingsQs.docs.map((d) => listingFromRemote(d.id, d.data() as Listing));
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

export async function pushFirestore(snap: MahalleSnapshot): Promise<void> {
  await ensureFirebaseAuth();
  const db = getFirestoreDb();
  if (!db) return;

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
      batch.set(ref, { ...item, status: statusForWrite(String(item.status)) }, { merge: true });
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

export function subscribeFirestore(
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
  let cancelled = false;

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
      if (cancelled) return;
      unsubL = onSnapshot(
        collection(db, 'mahalle', mahalleId, 'listings'),
        (qs) => {
          listings = qs.docs.map((d) => listingFromRemote(d.id, d.data() as Listing));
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
    cancelled = true;
    unsubL();
    unsubR();
  };
}
