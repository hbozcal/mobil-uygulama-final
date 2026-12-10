/**
 * İletişim gizliliği: e-posta/telefon hesap doğrulaması içindir.
 * Mesaj, ilan ve yanıtta numara ASLA gösterilmez / API’ye sızmaz.
 */

import { t } from '../i18n';

const PHONE_RE =
  /(?:\+?90|0)?[\s\-.]?\(?\d{3}\)?[\s\-.]?\d{3}[\s\-.]?\d{2}[\s\-.]?\d{2}|\b\d{10,11}\b/g;
const IBAN_RE = /\bTR\d{2}\s?(?:\d{4}\s?){5}\d{0,2}\b/gi;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

export function containsPhoneOrIban(text: string): boolean {
  PHONE_RE.lastIndex = 0;
  IBAN_RE.lastIndex = 0;
  return PHONE_RE.test(text) || IBAN_RE.test(text);
}

/** Yanıt metninden telefon / IBAN / e-posta maskele. */
export function scrubContactLeaks(text: string): string {
  return text
    .replace(PHONE_RE, t('privacy.scrubPhone'))
    .replace(IBAN_RE, t('privacy.scrubIban'))
    .replace(EMAIL_RE, t('privacy.scrubEmail'));
}

/** UI’da telefon gösterme — yalnızca doğrulandı rozeti. */
export function phonePublicLabel(verified: boolean | undefined): string {
  return verified ? t('privacy.phoneVerified') : t('privacy.phoneUnverified');
}

export function emailPublicLabel(verified: boolean | undefined): string {
  return verified ? t('privacy.emailVerified') : t('privacy.emailUnverified');
}

/** TR cep formatı gevşek doğrulama */
export function normalizeTrPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('5')) return `+90${digits}`;
  if (digits.length === 11 && digits.startsWith('05')) return `+90${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith('90')) return `+${digits}`;
  if (digits.length === 13 && digits.startsWith('905')) return `+${digits}`;
  return null;
}

export function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

/**
 * Yalnızca geliştirme. Production bundle’da Metro `__DEV__` → false;
 * `if (__DEV__)` dalı ölü kod olarak atılır — demo sabitleri sızmaz.
 */
function demoOtpValue(): string | null {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    return '123456';
  }
  return null;
}

/** Ekranda gösterilecek prototip ipucu; production’da null. */
export function getDemoOtpHint(): string | null {
  return demoOtpValue();
}

/** OTP doğrulama — production’da demo kod ASLA kabul edilmez. */
export function otpMatches(input: string): boolean {
  const expected = demoOtpValue();
  if (!expected) return false;
  return input.replace(/\s/g, '') === expected;
}

/** Mahalle davet bypass — yalnız __DEV__. */
export function isDemoInviteCode(code: string): boolean {
  if (typeof __DEV__ === 'undefined' || !__DEV__) return false;
  const normalized = code.trim().toUpperCase();
  return (
    normalized === '123456' ||
    normalized === 'DEMO' ||
    normalized === 'BF3BA0'
  );
}
