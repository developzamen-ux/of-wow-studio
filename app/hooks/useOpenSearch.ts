import { useCallback } from 'react';
import { useNavigate, useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { pickerValue } from '../lib/pickerValue';

/**
 * Whether search is the theme's own page (`/search`, the default) or Salla's popup,
 * as the merchant picked in `search_mode`.
 */
export function searchIsPage(settings: Record<string, unknown> | undefined): boolean {
  return (pickerValue(settings?.search_mode) ?? 'page') !== 'modal';
}

/** Open search the merchant's way: the search page, or Salla's search popup. */
export function useOpenSearch() {
  const { theme } = useTwilight();
  const navigate = useNavigate();
  const page = searchIsPage(theme?.settings as Record<string, unknown> | undefined);
  return useCallback(() => {
    if (page) navigate('/search');
    else window.salla?.event?.dispatch('search::open');
  }, [page, navigate]);
}
