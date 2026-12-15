import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { useNavigate, useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import {
  QUICK_TYPES,
  buildQuickBuyGroups,
  categoryNumber,
  pickedCategoryIds,
  quickBuyGroup,
} from '../lib/quickBuyGroups';
import { useStorePath } from './useStorePath';

type PackPage = 'checking' | 'stay' | 'leaving';

/**
 * A pack sold in one of the merchant's buy ways (the «نشحنها لك · أكواد» tabs and the
 * cash / installment step) opens on its game page with that pack picked: the shopper
 * gets the ways, the amounts and the payment step at once, as on a store that sells the
 * packs as one product's choices. Decided from Salla's product type and the merchant's
 * `buy_ways`, never from a name; any other product keeps Salla's product page.
 */
export function usePackPage(product: Pick<Product, 'id' | 'type'> & { category?: unknown }): PackPage {
  const { theme } = useTwilight();
  const { locale } = useTranslation();
  const storePath = useStorePath();
  const navigate = useNavigate();
  const settings = theme?.settings as
    | { quick_buy?: unknown; buy_ways?: unknown; quick_buy_exclude?: unknown }
    | undefined;
  const category = product.category as { id_?: unknown; id?: unknown; url?: string } | undefined;
  // The product page's category carries its plain number and a short link; a listing's
  // carries a hashed id and the long link (…/c123). Either gives the number.
  const categoryId = !category
    ? ''
    : /^\d+$/.test(String(category.id ?? ''))
      ? String(category.id)
      : categoryNumber(category as never);
  const candidate =
    settings?.quick_buy !== false &&
    QUICK_TYPES.has(String(product.type)) &&
    !!categoryId &&
    !pickedCategoryIds(settings?.quick_buy_exclude).includes(categoryId);
  const categories = useQuery({ ...categoryApi.queries.list(), enabled: candidate });
  const group =
    candidate && categories.data
      ? quickBuyGroup(buildQuickBuyGroups(categories.data, settings?.buy_ways, storePath, locale), categoryId)
      : undefined;
  // The way's own tab gives the game page's link (already a store path).
  const tab = group && [...group.tabs, ...(group.installment ? [group.installment] : []), ...Object.values(group.installments ?? {})].find((t) => t.id === categoryId);
  const sold = !!tab?.url;
  const target = sold ? `${tab!.url}${tab!.url.includes('?') ? '&' : '?'}pack=${product.id}` : '';

  useEffect(() => {
    if (target) navigate(target, { replace: true });
  }, [target, navigate]);

  if (!candidate || categories.isError || (categories.data && !sold)) return 'stay';
  return target ? 'leaving' : 'checking';
}
