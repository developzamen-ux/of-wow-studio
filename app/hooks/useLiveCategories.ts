import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { leafIds, pruneEmpty } from '../lib/liveCategories';
import { useCategoryChecks } from './useEmptyWays';

/**
 * The store's categories, as `category.queries.list()` gives them, without the ones that
 * have nothing to sell (see `pruneEmpty`). Until the checks answer, the list is whole.
 * Every games list (home, search, quick browse, the game page's tabs and parts) reads
 * the store's categories through this.
 */
export function useLiveCategories(options: { enabled?: boolean } = {}) {
  const query = useQuery({ ...categoryApi.queries.list(), enabled: options.enabled ?? true });
  const ids = useMemo(() => leafIds(query.data), [query.data]);
  const { empty } = useCategoryChecks(ids);
  const key = [...empty].sort().join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const data = useMemo(() => (query.data ? pruneEmpty(query.data, empty) : query.data), [query.data, key]);
  return { ...query, data };
}
