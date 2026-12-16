import { useQueries } from '@tanstack/react-query';
import { product as productApi } from '@salla.sa/twilight-theme-engine/api/product';
import type { QuickBuyGroup } from '../lib/quickBuyGroups';

/**
 * The ids of the group's other ways (tabs and installment) whose category has no
 * products: one small product request each, kept for five minutes.
 */
export function useEmptyWays(group: QuickBuyGroup | undefined, currentId: string): Set<string> {
  const ids = group
    ? [...group.tabs, ...(group.installment ? [group.installment] : []), ...Object.values(group.installments ?? {})]
        .map((tab) => tab.id)
        .filter((id, i, all) => id && id !== currentId && all.indexOf(id) === i)
    : [];
  return useEmptyCategories(ids);
}

/** The ids, out of these categories, that have no products right now. */
export function useEmptyCategories(ids: string[]): Set<string> {
  return useCategoryChecks(ids).empty;
}

/** Which of these categories are empty, and whether every one has been checked yet. */
export function useCategoryChecks(ids: string[]): { empty: Set<string>; done: boolean } {
  const checks = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['games', 'way-has-products', id],
      queryFn: async () => (await productApi.list({ source: 'categories', sourceValue: id, perPage: 1 })).items.length > 0,
      staleTime: 5 * 60_000,
    })),
  });
  return {
    empty: new Set(ids.filter((_, i) => checks[i]?.data === false)),
    done: checks.every((check) => check.data !== undefined),
  };
}
