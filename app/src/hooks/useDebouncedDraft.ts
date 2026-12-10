import { useCallback, useEffect, useRef } from 'react';
import { saveDraft } from '../repository/listingsRepo';
import type { ListingType } from '../types';

export type DebouncedDraftInput = {
  localId?: string;
  type: ListingType;
  title: string;
  description: string;
  photoLocalUri: string | null;
};

function snapshotKey(input: DebouncedDraftInput, pendingPublish: number): string {
  return JSON.stringify({
    type: input.type,
    title: input.title,
    description: input.description,
    photoLocalUri: input.photoLocalUri,
    pendingPublish,
  });
}

type UseDebouncedDraftOptions = {
  debounceMs?: number;
  onDraftId?: (localId: string) => void;
};

export function useDebouncedDraft(
  input: DebouncedDraftInput,
  { debounceMs = 800, onDraftId }: UseDebouncedDraftOptions = {},
) {
  const localIdRef = useRef<string | undefined>(input.localId);
  const lastSavedKeyRef = useRef<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    localIdRef.current = input.localId;
  }, [input.localId]);

  const setBaselineFromLoaded = useCallback((loaded: DebouncedDraftInput) => {
    lastSavedKeyRef.current = snapshotKey(loaded, 0);
    localIdRef.current = loaded.localId;
  }, []);

  const persistNow = useCallback(
    async (pendingPublish = 0): Promise<{ localId: string; skipped: boolean }> => {
      const key = snapshotKey(input, pendingPublish);
      if (lastSavedKeyRef.current === key && localIdRef.current) {
        return { localId: localIdRef.current, skipped: true };
      }
      const saved = await saveDraft({
        localId: localIdRef.current,
        type: input.type,
        title: input.title,
        description: input.description,
        photoLocalUri: input.photoLocalUri,
        pendingPublish,
      });
      localIdRef.current = saved.localId;
      lastSavedKeyRef.current = key;
      onDraftId?.(saved.localId);
      return { localId: saved.localId, skipped: false };
    },
    [input, onDraftId],
  );

  useEffect(() => {
    if (lastSavedKeyRef.current === null) {
      return;
    }
    const key = snapshotKey(input, 0);
    if (lastSavedKeyRef.current === key) {
      return;
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      void persistNow(0);
    }, debounceMs);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [
    input.localId,
    input.type,
    input.title,
    input.description,
    input.photoLocalUri,
    debounceMs,
    persistNow,
  ]);

  return { persistNow, setBaselineFromLoaded, localIdRef };
}