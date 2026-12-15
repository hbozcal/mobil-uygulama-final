import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { filterByBlockedAuthors, getBlockedUidSet } from '../lib/blocks';
import { listingKeys } from '../lib/queryClient';
import { filterListings, listOpenByMahalle } from '../repository/listingsRepo';
import type { Listing, ListingType } from '../types';
import type { MahalleFilter } from './useMahalleFilters';

/**
 * Offline-first yerel önbellek: her zaman SQLite’tan okur.
 * Sunucu sayfalaması ekranda ayrı tutulur; sync sonrası invalidate edilir.
 */
export function useMahalleLocalListings(
  mahalleId: string | null,
  filter: MahalleFilter,
  debouncedQuery: string,
) {
  return useQuery({
    queryKey: listingKeys.mahalleFiltered(mahalleId ?? '', filter, debouncedQuery),
    enabled: !!mahalleId && filter !== 'favorites',
    networkMode: 'offlineFirst',
    queryFn: async (): Promise<Listing[]> => {
      const mid = mahalleId!;
      const [list, blocked] = await Promise.all([
        listOpenByMahalle(mid),
        getBlockedUidSet(),
      ]);
      const filtered = filterByBlockedAuthors(list, blocked);
      if (filter === 'all') {
        return filterListings(filtered, { type: 'all', query: debouncedQuery });
      }
      return filterListings(filtered, {
        type: filter as ListingType,
        query: debouncedQuery,
      });
    },
  });
}

export function useInvalidateMahalleListings() {
  const qc = useQueryClient();
  return useCallback(
    (mahalleId?: string | null) => {
      if (mahalleId) {
        void qc.invalidateQueries({ queryKey: listingKeys.mahalle(mahalleId) });
      } else {
        void qc.invalidateQueries({ queryKey: listingKeys.all });
      }
    },
    [qc],
  );
}
