/** Platform bağımsız tasarım token'ları (RN bağımlılığı yok). */

export type ColorTokens = {
  /** Sayfa zemini */
  canvas: string;
  soft: string;
  /** Kart / yüzey */
  surface: string;
  /** Eski ad: white — surface ile aynı rol */
  white: string;
  /** Dolgu düğme / ink üstü metin */
  onPrimary: string;
  /** Ana metin */
  ink: string;
  onSurface: string;
  muted: string;
  mutedSoft: string;
  line: string;
  need: string;
  needBg: string;
  offer: string;
  offerBg: string;
  accent: string;
  danger: string;
  dangerBg: string;
  focus: string;
  overlay: string;
};

export const lightColors: ColorTokens = {
  canvas: '#E8EEE6',
  soft: '#F3F6F2',
  surface: '#FFFFFF',
  white: '#FFFFFF',
  onPrimary: '#FFFFFF',
  ink: '#1C2B24',
  onSurface: '#1C2B24',
  muted: '#3F5249',
  /** İkincil metin — canvas/surface üzerinde ≥4.5:1 (WCAG AA) */
  mutedSoft: '#4A5A52',
  line: '#C9D4CC',
  need: '#C45C26',
  needBg: '#F8E8DE',
  offer: '#2F6F5E',
  offerBg: '#DCEBE4',
  accent: '#1B3A4B',
  danger: '#A33B2B',
  dangerBg: '#F6E4E1',
  focus: '#1C2B24',
  overlay: 'rgba(28, 43, 36, 0.4)',
};

/** Koyu palet — need/offer hue korunur (HCI tutarlılık) */
export const darkColors: ColorTokens = {
  canvas: '#121A16',
  soft: '#1A2420',
  surface: '#1E2A24',
  white: '#1E2A24',
  onPrimary: '#F3F6F2',
  ink: '#E8EEE6',
  onSurface: '#E8EEE6',
  muted: '#A8B5AE',
  /** İkincil metin — canvas/surface üzerinde ≥4.5:1 (WCAG AA) */
  mutedSoft: '#96A49B',
  line: '#2F3D36',
  need: '#E07A45',
  needBg: '#3A2418',
  offer: '#4FA890',
  offerBg: '#1A322C',
  accent: '#8EB8C8',
  danger: '#E07060',
  dangerBg: '#3A1E1A',
  focus: '#E8EEE6',
  overlay: 'rgba(0, 0, 0, 0.55)',
};

/** Geriye dönük varsayılan = açık tema */
export const colors = lightColors;

export function colorsFor(scheme: 'light' | 'dark'): ColorTokens {
  return scheme === 'dark' ? darkColors : lightColors;
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
} as const;

export const touch = {
  min: 48,
  icon: 40,
} as const;

export const radii = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 999,
} as const;

export const motion = {
  short: 200,
  medium: 300,
  long: 450,
} as const;
