export type PhaseItemStatus = 'pending' | 'done';

export type PhaseItem = {
  id: string;
  label: string;
  status: PhaseItemStatus;
};

export type Phase = {
  id: string;
  title: string;
  items: PhaseItem[];
};

/**
 * Yayın yol haritası — profesyonel eksiklere göre fazlar.
 * Tamamlanan maddeler `done` işaretlenir (İlerleyiş ekranı).
 */
export const PHASES: Phase[] = [
  {
    id: 'faz1',
    title: 'Faz 1 — Temel güven',
    items: [
      { id: 'f1-token', label: 'Oturum token + Bearer yetkilendirme', status: 'done' },
      { id: 'f1-name', label: 'Görünen ad akışı', status: 'done' },
      { id: 'f1-media', label: 'İlan fotoğrafı sunucu yükleme', status: 'done' },
      { id: 'f1-roadmap', label: 'İlerleyiş ekranı', status: 'done' },
      { id: 'f1-authz', label: 'Yazma API’de kimlik token’dan', status: 'done' },
    ],
  },
  {
    id: 'faz2',
    title: 'Faz 2 — İlan yaşam döngüsü',
    items: [
      { id: 'f2-edit', label: 'İlan düzenle / sil / geri çek', status: 'done' },
      { id: 'f2-accept', label: 'Sahibin yanıtı kabul etmesi', status: 'done' },
      { id: 'f2-safety', label: 'Detayda güvenlik CTA’sı', status: 'done' },
    ],
  },
  {
    id: 'faz3',
    title: 'Faz 3 — Topluluk güveni',
    items: [
      { id: 'f3-report', label: 'Şikâyet / engelle', status: 'done' },
      { id: 'f3-mahalle', label: 'Mahalle doğrulama (davet kodu)', status: 'done' },
      { id: 'f3-push', label: 'Push bildirim iskeleti', status: 'done' },
    ],
  },
  {
    id: 'faz4',
    title: 'Faz 4 — Keşif / ölçek',
    items: [
      { id: 'f4-page', label: 'Sayfalama + sunucu araması', status: 'done' },
      { id: 'f4-rate', label: 'Rate limit + kalıcı DB', status: 'done' },
      { id: 'f4-sse', label: 'SSE istemci (poll yerine)', status: 'done' },
    ],
  },
  {
    id: 'faz5',
    title: 'Faz 5 — Cilalama',
    items: [
      { id: 'f5-skel', label: 'Skeleton / favori / paylaşım', status: 'done' },
      { id: 'f5-obs', label: 'Log / metrik', status: 'done' },
      { id: 'f5-play', label: 'Play mağaza varlıkları', status: 'done' },
    ],
  },
];

export function getPhaseProgress(phase: Phase): {
  done: number;
  total: number;
  percent: number;
} {
  const total = phase.items.length;
  const done = phase.items.filter((i) => i.status === 'done').length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { done, total, percent };
}

export function getOverallProgress(phases: Phase[] = PHASES): {
  done: number;
  total: number;
  percent: number;
} {
  const totals = phases.map(getPhaseProgress);
  const done = totals.reduce((s, t) => s + t.done, 0);
  const total = totals.reduce((s, t) => s + t.total, 0);
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { done, total, percent };
}
