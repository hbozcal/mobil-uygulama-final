/** Türkçe göreli zaman — ekranda ve erişilebilirlikte aynı uzun metin. */
export function formatRelativeTimeTr(ts: number, now = Date.now()): string {
  const sec = Math.max(0, Math.floor((now - ts) / 1000));
  if (sec < 45) return 'Az önce';
  const m = Math.floor(sec / 60);
  if (m < 60) return m === 1 ? '1 dakika önce' : `${m} dakika önce`;
  const h = Math.floor(m / 60);
  if (h < 24) return h === 1 ? '1 saat önce' : `${h} saat önce`;
  const d = Math.floor(h / 24);
  if (d < 30) return d === 1 ? '1 gün önce' : `${d} gün önce`;
  const mo = Math.floor(d / 30);
  return mo === 1 ? '1 ay önce' : `${mo} ay önce`;
}
