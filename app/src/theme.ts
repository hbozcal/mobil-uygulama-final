/**
 * KomşuKapısı design tokens
 * Kaynak: Figma + ISO 9241 / WCAG 2.2 AA
 * Karanlık palet: @komsukapisi/ui colorsFor('dark') + ThemeProvider
 */

import {
  colors as lightColors,
  colorsFor,
  darkColors,
  lightColors as lightPalette,
  motion,
  radii,
  spacing,
  touch,
  type ColorTokens,
} from '@komsukapisi/ui';
import { Platform } from 'react-native';

export {
  colorsFor,
  darkColors,
  lightPalette as lightColors,
  motion,
  radii,
  spacing,
  touch,
  type ColorTokens,
};

/** Statik varsayılan (açık) — ThemeProvider dışı / StyleSheet.create için */
export const colors = lightColors;

const PlatformOS = Platform.OS;

/** Native Inter; web'de sistem fontu */
export const fonts = {
  regular:
    PlatformOS === 'web'
      ? 'system-ui, Segoe UI, Roboto, Helvetica, Arial, sans-serif'
      : 'Inter_400Regular',
  semibold:
    PlatformOS === 'web'
      ? 'system-ui, Segoe UI, Roboto, Helvetica, Arial, sans-serif'
      : 'Inter_600SemiBold',
  bold:
    PlatformOS === 'web'
      ? 'system-ui, Segoe UI, Roboto, Helvetica, Arial, sans-serif'
      : 'Inter_700Bold',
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

export function typographyFor(c: ColorTokens) {
  return {
    display: {
      fontFamily: fonts.bold,
      fontSize: 28,
      lineHeight: 34,
      letterSpacing: -0.3,
      color: c.ink,
    },
    title: {
      fontFamily: fonts.bold,
      fontSize: 22,
      lineHeight: 28,
      color: c.ink,
    },
    headline: {
      fontFamily: fonts.bold,
      fontSize: 17,
      lineHeight: 22,
      color: c.ink,
    },
    body: {
      fontFamily: fonts.regular,
      fontSize: 15,
      lineHeight: 22,
      color: c.ink,
    },
    bodyStrong: {
      fontFamily: fonts.semibold,
      fontSize: 15,
      lineHeight: 22,
      color: c.ink,
    },
    label: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      lineHeight: 16,
      letterSpacing: 0.4,
      color: c.muted,
      textTransform: 'uppercase' as const,
    },
    caption: {
      fontFamily: fonts.regular,
      fontSize: 13,
      lineHeight: 18,
      color: c.muted,
    },
    tab: {
      fontFamily: fonts.semibold,
      fontSize: 12,
      lineHeight: 16,
    },
  };
}

/** Açık tema tipografi (StyleSheet varsayılanı) */
export const typography = typographyFor(lightColors);

export { ThemeProvider, useTheme, useThemeColors } from './theme/ThemeProvider';
