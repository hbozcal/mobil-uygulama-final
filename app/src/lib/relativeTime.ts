import { t } from '../i18n';

/** Göreli zaman — aktif locale; ekranda ve erişilebilirlikte aynı metin. */
export function formatRelativeTimeTr(ts: number, now = Date.now()): string {
  const sec = Math.max(0, Math.floor((now - ts) / 1000));
  if (sec < 45) return t('relative.justNow');
  const m = Math.floor(sec / 60);
  if (m < 60) return m === 1 ? t('relative.minuteOne') : t('relative.minuteN', { n: m });
  const h = Math.floor(m / 60);
  if (h < 24) return h === 1 ? t('relative.hourOne') : t('relative.hourN', { n: h });
  const d = Math.floor(h / 24);
  if (d < 30) return d === 1 ? t('relative.dayOne') : t('relative.dayN', { n: d });
  const mo = Math.floor(d / 30);
  return mo === 1 ? t('relative.monthOne') : t('relative.monthN', { n: mo });
}
