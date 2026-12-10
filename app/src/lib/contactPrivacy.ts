/**
 * İletişim gizliliği: e-posta/telefon hesap doğrulaması içindir.
 * Mesaj, ilan ve yanıtta numara ASLA gösterilmez / API’ye sızmaz.
 */

const PHONE_RE =
  /(?:\+?90|0)?[\s\-.]?\(?\d{3}\)?[\s\-.]?\d{3}[\s\-.]?\d{2}[\s\-.]?\d{2}|\b\d{10,11}\b/g;
const IBAN_RE = /\bTR\d{2}\s?(?:\d{4}\s?){5}\d{0,2}\b/gi;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

export function containsPhoneOrIban(text: string): boolean {
  return PHONE_RE.test(text) || IBAN_RE.test(text);
}

/** Yanıt metninden telefon / IBAN / e-posta maskele. */
export function scrubContactLeaks(text: string): string {
  return text
    .replace(PHONE_RE, '[numara gizlendi]')
    .replace(IBAN_RE, '[IBAN gizlendi]')
    .replace(EMAIL_RE, '[e-posta gizlendi]');
}

/** UI’da telefon gösterme — yalnızca doğrulandı rozeti. */
export function phonePublicLabel(verified: boolean | undefined): string {
  return verified ? 'Telefon doğrulandı (gizli)' : 'Telefon doğrulanmadı';
}

export function emailPublicLabel(verified: boolean | undefined): string {
  return verified ? 'E-posta doğrulandı' : 'E-posta doğrulanmadı';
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

/** Ders prototipi OTP — gerçek SMS/e-posta sağlayıcısı yok. */
export const DEMO_OTP = '123456';

export function otpMatches(input: string): boolean {
  return input.replace(/\s/g, '') === DEMO_OTP;
}
