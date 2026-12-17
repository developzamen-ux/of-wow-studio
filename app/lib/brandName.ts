import { localText } from './localText';

/**
 * The name the theme shows for the store: the merchant's own wording from the theme
 * settings (`brand_name`, e.g. «أف واو»), else the store's name in Salla. The store's
 * record itself is never changed.
 */
export function brandName(store: { name?: unknown } | null | undefined, themeSettings: unknown, locale?: string): string {
  const own = localText((themeSettings as { brand_name?: unknown } | null | undefined)?.brand_name, locale);
  if (own) return own;
  return typeof store?.name === 'string' ? store.name.trim() : '';
}
