import { describe, expect, it } from 'vitest';
import {
  buildRespondMessage,
  listingDetailInvalidateKeys,
  listingEditIsDirty,
} from './listingDetailHelpers';

describe('listingDetailInvalidateKeys', () => {
  it('returns stable query keys for a listing id', () => {
    const keys = listingDetailInvalidateKeys('lst_1');
    expect(keys).toHaveLength(4);
    expect(keys[0]).toEqual(['listings', 'detail', 'lst_1']);
    expect(keys[1]).toEqual(['responses', 'lst_1']);
    expect(keys[2]).toEqual(['outbox', 'pending-count']);
    expect(keys[3]).toEqual(['favorites', 'listing', 'lst_1']);
  });
});

describe('buildRespondMessage', () => {
  it('uses default reply text when empty', () => {
    const { body, scrubbed } = buildRespondMessage('reply', '   ');
    expect(body).toBe('Yanıtlandı');
    expect(scrubbed).toBe(false);
  });

  it('uses offer_help preset', () => {
    const { body } = buildRespondMessage('offer_help', '');
    expect(body).toBe('Yardım edebilirim.');
  });

  it('flags and scrubs contact leaks', () => {
    const { body, scrubbed } = buildRespondMessage('reply', '0532 111 22 33');
    expect(scrubbed).toBe(true);
    expect(body).toContain('[numara gizlendi]');
  });
});

describe('listingEditIsDirty', () => {
  it('detects field changes', () => {
    const baseline = { title: 'A', description: 'B', photoUri: null };
    expect(
      listingEditIsDirty(baseline, { title: 'A', description: 'B', photoUri: null }),
    ).toBe(false);
    expect(
      listingEditIsDirty(baseline, { title: 'A2', description: 'B', photoUri: null }),
    ).toBe(true);
    expect(
      listingEditIsDirty(baseline, { title: 'A', description: 'B', photoUri: 'file:///x.jpg' }),
    ).toBe(true);
  });
});