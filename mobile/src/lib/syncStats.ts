let syncOk = 0;
let syncFail = 0;
let flushedTotal = 0;

export function recordSyncOk(): void {
  syncOk += 1;
}

export function recordSyncFail(): void {
  syncFail += 1;
}

export function recordFlushed(count: number): void {
  if (count > 0) flushedTotal += count;
}

export function getSyncStats(): Readonly<{ syncOk: number; syncFail: number; flushed: number }> {
  return { syncOk, syncFail, flushed: flushedTotal };
}

/** `__DEV__` Mahalle sekme notu için kısa satır */
export function formatSyncStatsDebug(): string {
  const s = getSyncStats();
  return `sync ok=${s.syncOk} fail=${s.syncFail} flushed=${s.flushed}`;
}