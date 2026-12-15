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
  {
    id: 'faz6',
    title: 'Faz 6 — Konum hiyerarşisi (Sahibinden)',
    items: [
      { id: 'f6-city', label: 'Şehir → ilçe → mahalle seçimi', status: 'done' },
      { id: 'f6-gps', label: 'GPS önerisi + elle teyit', status: 'done' },
      { id: 'f6-data', label: 'TR hiyerarşi veri seti + normalize', status: 'done' },
    ],
  },
  {
    id: 'faz7',
    title: 'Faz 7 — Yarıçap 2.5→5 km',
    items: [
      { id: 'f7-base', label: 'Varsayılan görünürlük 2500 m', status: 'done' },
      {
        id: 'f7-expand',
        label: '48s yanıtsız → 5000 m politika',
        status: 'done',
      },
      {
        id: 'f7-feed',
        label: 'Akışta hücre/yarıçap filtre (backend)',
        status: 'done',
      },
    ],
  },
  {
    id: 'faz8',
    title: 'Faz 8 — H3 altıgen indeks',
    items: [
      { id: 'f8-cell', label: 'lat/lng → hex hücre id', status: 'done' },
      { id: 'f8-ring', label: 'Yarıçapa göre k-ring hücreleri', status: 'done' },
      {
        id: 'f8-api',
        label: 'API’de hücreyle ilan sorgusu',
        status: 'done',
      },
    ],
  },
  {
    id: 'faz9',
    title: 'Faz 9 — E-posta + telefon doğrulama',
    items: [
      { id: 'f9-email', label: 'E-posta doğrulama (zorunlu)', status: 'done' },
      { id: 'f9-phone', label: 'Telefon doğrulama (zorunlu, gizli)', status: 'done' },
      {
        id: 'f9-mask',
        label: 'Mesajda numara maskeleme / asla gösterme',
        status: 'done',
      },
    ],
  },
  {
    id: 'faz10',
    title: 'Faz 10 — KVKK / gizlilik',
    items: [
      { id: 'f10-policy', label: 'Güncel gizlilik + HTML (Play URL)', status: 'done' },
      { id: 'f10-consent', label: 'Uygulama içi KVKK onay ekranı', status: 'done' },
      { id: 'f10-delete', label: 'Hesap / veri silme talebi akışı', status: 'done' },
      {
        id: 'f10-play',
        label: 'Play trader + gizlilik URL + Data safety (Opera kaydet)',
        status: 'done',
      },
    ],
  },
  {
    id: 'faz11',
    title: 'Faz 11 — Mesajlaşma',
    items: [
      { id: 'f11-thread', label: 'Kabul sonrası thread (ilan altında)', status: 'done' },
      { id: 'f11-badge', label: 'Yeni yanıt rozeti', status: 'done' },
      { id: 'f11-inbox', label: 'Gelen kutusu sekmesi', status: 'done' },
      { id: 'f11-push', label: 'Thread push (yanıt + kabul)', status: 'done' },
    ],
  },
  {
    id: 'faz12',
    title: 'Faz 12 — Afet / acil yardım',
    items: [
      { id: 'f12-mode', label: 'Mahalle afet modu bayrağı', status: 'done' },
      { id: 'f12-banner', label: 'Acil ihtiyaç vurgusu / banner', status: 'done' },
      { id: 'f12-templates', label: 'Hazır afet ilan şablonları', status: 'done' },
      { id: 'f12-kvkk', label: 'Afet veri işlemenin KVKK notu', status: 'done' },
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
