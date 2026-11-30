/**
 * KomşuKapısı design tokens
 * Kaynak: Figma `KomsuKapisi — HCI Premium` + ISO 9241 / WCAG 2.2 AA / Material 3
 *
 * Renk teorisi: analog yeşil zemin (mahalle/güven) + tamamlayıcı toprak turuncusu (ihtiyaç/acil).
 * İhtiyaç ve teklif renkleri asla yer değiştirmez (HCI tutarlılık).
 */

export const colors = {
  /** Canvas — Figma açılış zemini */
  canvas: '#E8EEE6',
  soft: '#F3F6F2',
  white: '#FFFFFF',
  ink: '#1C2B24',
  /** WCAG AA için soft/white üzerinde ≥4.5:1 (eski #5C6D64 bazı yerlerde sınırdaydı) */
  muted: '#3F5249',
  mutedSoft: '#5C6D64',
  line: '#C9D4CC',
  /** İhtiyaç — sıcak turuncu (aksiyon / ihtiyaç) */
  need: '#C45C26',
  needBg: '#F8E8DE',
  /** Teklif — deniz yeşili (güven / sunum) */
  offer: '#2F6F5E',
  offerBg: '#DCEBE4',
  accent: '#1B3A4B',
  danger: '#A33B2B',
  dangerBg: '#F6E4E1',
  focus: '#1C2B24',
  overlay: 'rgba(28, 43, 36, 0.4)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
};

/** Material 3 — minimum dokunma 48dp */
export const touch = {
  min: 48,
  icon: 40,
};

export const radii = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 999,
};

export const elevation = {
  none: {
    shadowColor: 'transparent',
    shadowOpacity: 0,
    elevation: 0,
  },
  card: {
    shadowColor: '#1C2B24',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  fab: {
    shadowColor: '#1C2B24',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
};

/** Material standard easing (yaklaşık cubic-bezier(0.2, 0, 0, 1)) */
export const motion = {
  short: 200,
  medium: 300,
  long: 450,
};

export const typography = {
  display: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.3,
    color: colors.ink,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
    lineHeight: 28,
    color: colors.ink,
  },
  headline: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    lineHeight: 22,
    color: colors.ink,
  },
  body: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  bodyStrong: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.4,
    color: colors.muted,
    textTransform: 'uppercase' as const,
  },
  caption: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
  },
  tab: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    lineHeight: 16,
  },
};
