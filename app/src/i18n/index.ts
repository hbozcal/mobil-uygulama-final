import { getLocale, type AppLocale } from '../store/localeStore';
import { ar } from './ar';
import { en } from './en';
import { tr, type TrDictionary } from './tr';

const catalogs: Record<AppLocale, TrDictionary> = {
  tr,
  en,
  ar,
};

function resolvePath(obj: unknown, parts: string[]): unknown {
  let cur: unknown = obj;
  for (const part of parts) {
    if (!cur || typeof cur !== 'object' || !(part in cur)) return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : `{{${key}}}`,
  );
}

function catalogFor(locale?: AppLocale): TrDictionary {
  const loc = locale ?? getLocale();
  return catalogs[loc] ?? tr;
}

/** UI string — aktif locale (`localeStore` / `useUiLocale`, varsayılan tr). */
export function t(key: string, vars?: Record<string, string | number>): string {
  const path = String(key).split('.');
  const raw = resolvePath(catalogFor(), path) ?? resolvePath(tr, path);
  if (typeof raw !== 'string') return key;
  return interpolate(raw, vars);
}

export const reportReasonKeys = [
  'spam',
  'inappropriate',
  'fraud',
  'pii',
  'other',
] as const;

export type ReportReasonKey = (typeof reportReasonKeys)[number];

export function reportReasonLabel(key: ReportReasonKey): string {
  return t(`listingDetail.reportReasons.${key}`);
}

export function statusLabelI18n(status: 'open' | 'responded' | 'completed' | string): string {
  if (status === 'open' || status === 'responded' || status === 'completed') {
    return t(`status.${status}`);
  }
  return status;
}

export { tr, en, ar };
export type { TrDictionary, AppLocale };
