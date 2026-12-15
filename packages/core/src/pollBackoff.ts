/** Üstel geri çekilme + jitter (ms). Değişiklik gelince reset. */

export type PollBackoffState = {
  intervalMs: number;
  minMs: number;
  maxMs: number;
};

export function createPollBackoff(
  minMs = 4000,
  maxMs = 60_000,
): PollBackoffState {
  return { intervalMs: minMs, minMs, maxMs };
}

/** Başarılı değişiklik / kullanıcı etkileşimi → tabana dön */
export function resetPollBackoff(state: PollBackoffState): PollBackoffState {
  return { ...state, intervalMs: state.minMs };
}

/** Boş tur → 4→8→16→…→max + ±20% jitter */
export function nextPollBackoff(state: PollBackoffState): PollBackoffState {
  const doubled = Math.min(state.intervalMs * 2, state.maxMs);
  const jitter = doubled * (0.8 + Math.random() * 0.4);
  return { ...state, intervalMs: Math.round(jitter) };
}
