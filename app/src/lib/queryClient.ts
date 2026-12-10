import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode: 'offlineFirst',
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      networkMode: 'offlineFirst',
      retry: 0,
    },
  },
});

export const listingKeys = {
  all: ['listings'] as const,
  mahalle: (mahalleId: string) => ['listings', 'mahalle', mahalleId] as const,
  mahalleFiltered: (
    mahalleId: string,
    filter: string,
    q: string,
  ) => ['listings', 'mahalle', mahalleId, filter, q] as const,
  detail: (id: string) => ['listings', 'detail', id] as const,
};

export const responseKeys = {
  list: (listingId: string) => ['responses', listingId] as const,
};

export const outboxKeys = {
  pendingCount: ['outbox', 'pending-count'] as const,
};

export const favoriteKeys = {
  listing: (listingId: string) => ['favorites', 'listing', listingId] as const,
};
