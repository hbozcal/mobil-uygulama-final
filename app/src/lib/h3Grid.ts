/**
 * Uber H3 benzeri altıgen hücre indeksi (hafif yerel uygulama).
 * Gerçek `h3-js` ile değiştirilebilir; API aynı kalır.
 *
 * Amaç: nokta → hücre id; yarıçap → komşu hücre kümesi; O(1) set lookup.
 */

import { roundLatLng } from '@komsukapisi/core';

const R_EARTH = 6371000;

/** ~H3 res 8 ölçeği (metre) */
function cellSizeM(res: number): number {
  // kaba eşleme: res 8 ≈ 460 m
  return 460 * Math.pow(2, 8 - res);
}

function latLngToMeters(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng * Math.PI) / 180) * R_EARTH * Math.cos((lat * Math.PI) / 180);
  const y = ((lat * Math.PI) / 180) * R_EARTH;
  return { x, y };
}

/** Düzlemsel “küp” ızgara → okunabilir hücre id (altıgen komşuluk için axial). */
export function latLngToCell(lat: number, lng: number, res = 8): string {
  const rounded = roundLatLng(lat, lng);
  const size = cellSizeM(res);
  const { x, y } = latLngToMeters(rounded.lat, rounded.lng);
  // axial hex: q, r
  const q = Math.round((Math.sqrt(3) / 3 / size) * x - ((1 / 3) * y) / size);
  const r = Math.round(((2 / 3) * y) / size);
  return `h${res}:${q}:${r}`;
}

function parseCell(cell: string): { res: number; q: number; r: number } | null {
  const m = /^h(\d+):(-?\d+):(-?\d+)$/.exec(cell);
  if (!m) return null;
  return { res: Number(m[1]), q: Number(m[2]), r: Number(m[3]) };
}

/** Merkez hücre + ring (Uber k-ring benzeri). */
export function cellsInRadius(centerCell: string, radiusM: number): string[] {
  const parsed = parseCell(centerCell);
  if (!parsed) return [centerCell];
  const size = cellSizeM(parsed.res);
  const ring = Math.max(0, Math.ceil(radiusM / size));
  const out: string[] = [];
  for (let dq = -ring; dq <= ring; dq++) {
    for (let dr = -ring; dr <= ring; dr++) {
      // hex mesafe
      const ds = -dq - dr;
      const dist = (Math.abs(dq) + Math.abs(dr) + Math.abs(ds)) / 2;
      if (dist <= ring) {
        out.push(`h${parsed.res}:${parsed.q + dq}:${parsed.r + dr}`);
      }
    }
  }
  return out;
}

export function cellsCoveringLatLng(lat: number, lng: number, radiusM: number, res = 8): string[] {
  return cellsInRadius(latLngToCell(lat, lng, res), radiusM);
}
