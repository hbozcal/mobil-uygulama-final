import { describe, expect, it } from 'vitest';
import {
  containsPhoneOrIban,
  isValidEmail,
  normalizeTrPhone,
  scrubContactLeaks,
} from './contactPrivacy';

describe('containsPhoneOrIban', () => {
  it('detects TR mobile formats', () => {
    expect(containsPhoneOrIban('Bana 0532 111 22 33 yaz')).toBe(true);
    expect(containsPhoneOrIban('+90 532-111-2233')).toBe(true);
    expect(containsPhoneOrIban('Sadece metin')).toBe(false);
  });

  it('does not stick global regex state across calls', () => {
    expect(containsPhoneOrIban('05321112233')).toBe(true);
    expect(containsPhoneOrIban('05321112233')).toBe(true);
    expect(containsPhoneOrIban('temiz metin')).toBe(false);
  });

  it('detects IBAN', () => {
    expect(containsPhoneOrIban('TR33 0006 1005 1978 6457 8413 26')).toBe(true);
  });
});

describe('scrubContactLeaks', () => {
  it('masks phone, IBAN, and email', () => {
    const phoneOnly = scrubContactLeaks('Ara 0555 123 45 67 lütfen');
    expect(phoneOnly).toContain('[numara gizlendi]');

    const emailOnly = scrubContactLeaks('Yaz: komsu@ornek.com');
    expect(emailOnly).toContain('[e-posta gizlendi]');

    const ibanOnly = scrubContactLeaks('IBAN TR33 0006 1005 1978 6457 8413 26');
    expect(ibanOnly).toContain('[IBAN gizlendi]');
  });
});

describe('normalizeTrPhone', () => {
  it('normalizes common inputs', () => {
    expect(normalizeTrPhone('532 111 22 33')).toBe('+905321112233');
    expect(normalizeTrPhone('05321112233')).toBe('+905321112233');
    expect(normalizeTrPhone('123')).toBeNull();
  });
});

describe('isValidEmail', () => {
  it('validates basic email shape', () => {
    expect(isValidEmail('a@b.co')).toBe(true);
    expect(isValidEmail('not-email')).toBe(false);
  });
});