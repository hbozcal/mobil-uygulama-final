import { useEffect, useMemo, useReducer } from 'react';
import type { ListingType } from '../types';

export type MahalleFilter = ListingType | 'all' | 'favorites';

type State = {
  filter: MahalleFilter;
  query: string;
  debouncedQuery: string;
};

type Action =
  | { type: 'setFilter'; filter: MahalleFilter }
  | { type: 'setQuery'; query: string }
  | { type: 'setDebounced'; debouncedQuery: string }
  | { type: 'clearQuery' };

const initial: State = {
  filter: 'all',
  query: '',
  debouncedQuery: '',
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'setFilter':
      return { ...state, filter: action.filter };
    case 'setQuery':
      return { ...state, query: action.query };
    case 'setDebounced':
      return { ...state, debouncedQuery: action.debouncedQuery };
    case 'clearQuery':
      return { ...state, query: '', debouncedQuery: '' };
    default:
      return state;
  }
}

const SEARCH_DEBOUNCE_MS = 300;

export function useMahalleFilters() {
  const [state, dispatch] = useReducer(reducer, initial);

  useEffect(() => {
    const t = setTimeout(() => {
      dispatch({ type: 'setDebounced', debouncedQuery: state.query });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [state.query]);

  return useMemo(
    () => ({
      filter: state.filter,
      query: state.query,
      debouncedQuery: state.debouncedQuery,
      setFilter: (filter: MahalleFilter) => dispatch({ type: 'setFilter', filter }),
      setQuery: (query: string) => dispatch({ type: 'setQuery', query }),
      clearQuery: () => dispatch({ type: 'clearQuery' }),
    }),
    [state.filter, state.query, state.debouncedQuery],
  );
}
