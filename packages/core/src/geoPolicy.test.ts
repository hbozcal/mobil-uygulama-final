import { describe, expect, it } from 'vitest';
import { GEO, roundLatLng } from './geoPolicy';

describe('roundLatLng', () => {
  it('rounds to COORD_DECIMALS (~100 m)', () => {
    const r = roundLatLng(41.0082376, 28.9783589);
    expect(r.lat).toBe(41.008);
    expect(r.lng).toBe(28.978);
    expect(GEO.COORD_DECIMALS).toBe(3);
  });

  it('accepts custom decimals', () => {
    expect(roundLatLng(41.0082376, 28.9783589, 2)).toEqual({
      lat: 41.01,
      lng: 28.98,
    });
  });
});
