import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { buildQuickBuyGroups, categoryIndex, categoryNumber, quickBuyGroup } from '../lib/quickBuyGroups';

/** The category's number: the API hashes ids, the real one is in the link (…/c123). */
export const categoryNumberOf = (category: { id?: unknown; id_?: unknown; url?: unknown } | null | undefined) =>
  (category?.id_ != null ? String(category.id_) : undefined) ??
  /\/c(\d+)\/?(?:[?#]|$)/.exec(String(category?.url ?? ''))?.[1] ??
  (category?.id != null ? String(category.id) : '');

/**
 * Which game a category's saved player IDs belong to: its buy-way group's name (so the
 * top-up and codes pages of one game share them), else the category itself. The packs
 * page computes the same from its own groups.
 */
export function useIdGame(category: { id?: unknown; id_?: unknown; url?: unknown } | null | undefined): string {
  const { theme } = useTwilight();
  const categories = useQuery(categoryApi.queries.list());
  const raw = categoryNumberOf(category);
  return useMemo(() => {
    // A product's category may carry only the API id: find its number in the store's list.
    const known = categoryIndex(categories.data ?? []).get(raw);
    const id = (known && categoryNumber(known)) || raw;
    const groups = buildQuickBuyGroups(
      categories.data ?? [],
      (theme?.settings as { buy_ways?: unknown } | undefined)?.buy_ways
    );
    return quickBuyGroup(groups, id)?.name?.trim() || id;
  }, [categories.data, theme?.settings, raw]);
}
