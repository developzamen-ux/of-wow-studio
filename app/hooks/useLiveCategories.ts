import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { bareParentIds, leafIds, pruneEmpty } from '../lib/liveCategories';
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
  const leaves = useCategoryChecks(ids);
  // A parent whose sections are all empty may still hold products of its own: checked too.
  const leafKey = [...leaves.empty].sort().join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const parentIds = useMemo(() => bareParentIds(query.data, leaves.empty), [query.data, leafKey]);
  const parents = useCategoryChecks(parentIds);
  const empty = new Set([...leaves.empty, ...parents.empty]);
  const key = [...empty].sort().join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const data = useMemo(() => (query.data ? pruneEmpty(query.data, empty) : query.data), [query.data, key]);
  return { ...query, data };
}
