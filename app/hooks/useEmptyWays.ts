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
  const checks = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['games', 'way-has-products', id],
      queryFn: async () => (await productApi.list({ source: 'categories', sourceValue: id })).items.length > 0,
      staleTime: 5 * 60_000,
    })),
  });
  return new Set(ids.filter((_, i) => checks[i]?.data === false));
}
