import type { ListingStatus } from '../types';

/** Monoton sıra: geriye gitmez (çakışma kuralı). */
export const STATUS_RANK: Record<ListingStatus, number> = {
  open: 0,
  responded: 1,
  completed: 2,
};

export function statusLabel(status: ListingStatus): string {
  switch (status) {
    case 'open':
      return 'Açık';
    case 'responded':
      return 'Yanıtlandı';
    case 'completed':
      return 'Tamamlandı';
    default:
      return status;
  }
}

/** Eski 'closed' kayıtlarını completed say. */
export function normalizeStatus(raw: string | null | undefined): ListingStatus {
  if (raw === 'responded') return 'responded';
  if (raw === 'completed' || raw === 'closed') return 'completed';
  return 'open';
}

/** İki durumdan ileri olanı seç — asla geriye düşmez. */
export function mergeStatus(a: ListingStatus, b: ListingStatus): ListingStatus {
  return STATUS_RANK[a] >= STATUS_RANK[b] ? a : b;
}

export function canTransition(from: ListingStatus, to: ListingStatus): boolean {
  return STATUS_RANK[to] >= STATUS_RANK[from];
}
