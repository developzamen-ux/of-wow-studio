import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { brandName } from '../lib/brandName';

/** The store's name as the theme shows it (see lib/brandName.ts). */
export function useBrandName(): string {
  const { store, theme } = useTwilight();
  const { locale } = useTranslation();
  return brandName(store, theme?.settings, locale);
}
