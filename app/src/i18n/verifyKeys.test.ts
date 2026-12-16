import { describe, expect, it } from 'vitest';
import { ar } from './ar';
import { en } from './en';
import { tr } from './tr';

const REQUIRED = [
  'mahalleSec.confirmTitle',
  'mahalleSec.confirmLead',
  'mahalleSec.verifyWithLocation',
  'mahalleSec.continueUnverified',
  'mahalleSec.openInvite',
  'mahalleSec.locMismatch',
  'mahalleSec.locVerified',
  'mahalleHome.verifyBanner',
  'mahalleHome.verifyBusy',
  'mahalleHome.verifyOk',
  'mahalleHome.verifyA11y',
  'mahalleHome.verifyHint',
  'inbox.notifyReplyTitle',
  'inbox.notifyAcceptTitle',
  'inbox.notifyReply',
  'inbox.notifyAccept',
  'listingDetail.toastAcceptQueued',
] as const;

function readPath(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((cur, part) => {
    if (!cur || typeof cur !== 'object') return undefined;
    return (cur as Record<string, unknown>)[part];
  }, obj);
}

describe('GPS-first verification i18n keys', () => {
  for (const locale of [
    ['tr', tr],
    ['en', en],
    ['ar', ar],
  ] as const) {
    const [name, catalog] = locale;
    it(`${name} has all required verification/push strings`, () => {
      for (const key of REQUIRED) {
        const val = readPath(catalog, key);
        expect(typeof val, `${name}.${key}`).toBe('string');
        expect(String(val).length, `${name}.${key}`).toBeGreaterThan(0);
      }
    });
  }

  it('TR verify banner is optional + location, not invite-code-first', () => {
    const banner = tr.mahalleHome.verifyBanner.toLocaleLowerCase('tr-TR');
    expect(banner).not.toContain('davet kodunu gir');
    expect(banner).toContain('konum');
    expect(banner).toContain('isteğe bağlı');
  });
});
