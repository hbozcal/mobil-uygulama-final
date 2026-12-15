import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect } from 'react';
import { queryClient } from '../lib/queryClient';
import { useLocaleStore } from '../store/localeStore';
import { useSessionStore } from '../store/sessionStore';
import { ThemeProvider } from '../theme/ThemeProvider';

export function AppProviders({ children }: { children: ReactNode }) {
  const hydrateSession = useSessionStore((s) => s.hydrate);
  const hydrateLocale = useLocaleStore((s) => s.hydrate);

  useEffect(() => {
    void hydrateSession();
    void hydrateLocale();
  }, [hydrateSession, hydrateLocale]);

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ThemeProvider>
  );
}
