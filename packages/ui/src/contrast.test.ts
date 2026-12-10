import { describe, expect, it } from 'vitest';
import { darkColors, lightColors } from './tokens';

function relativeLuminance(hex: string): number {
  const h = hex.replace('#', '');
  const channels = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const lin = channels.map((c) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!;
}

function contrastRatio(fg: string, bg: string): number {
  const a = relativeLuminance(fg);
  const b = relativeLuminance(bg);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('WCAG AA text contrast (≥4.5:1)', () => {
  it('light mutedSoft on canvas, soft, surface', () => {
    const fg = lightColors.mutedSoft;
    expect(contrastRatio(fg, lightColors.canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(fg, lightColors.soft)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(fg, lightColors.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it('light muted on canvas and surface', () => {
    expect(contrastRatio(lightColors.muted, lightColors.canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(lightColors.muted, lightColors.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it('dark mutedSoft on canvas and surface', () => {
    const fg = darkColors.mutedSoft;
    expect(contrastRatio(fg, darkColors.canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(fg, darkColors.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it('dark muted on canvas and surface', () => {
    expect(contrastRatio(darkColors.muted, darkColors.canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(darkColors.muted, darkColors.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it('ink / onSurface on primary surfaces', () => {
    expect(contrastRatio(lightColors.ink, lightColors.canvas)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(darkColors.ink, darkColors.canvas)).toBeGreaterThanOrEqual(4.5);
  });
});
