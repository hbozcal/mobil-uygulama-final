import { colorsFor, type ColorTokens } from '@komsukapisi/ui';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

type ThemeContextValue = {
  scheme: 'light' | 'dark';
  colors: ColorTokens;
};

const ThemeContext = createContext<ThemeContextValue>({
  scheme: 'light',
  colors: colorsFor('light'),
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const scheme: 'light' | 'dark' = system === 'dark' ? 'dark' : 'light';
  const value = useMemo(
    () => ({ scheme, colors: colorsFor(scheme) }),
    [scheme],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

export function useThemeColors(): ColorTokens {
  return useContext(ThemeContext).colors;
}
