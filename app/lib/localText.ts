/**
 * The text of a merchant setting in the shopper's language. A two-language field
 * (`multilanguage: true`) can arrive already resolved, as a string, or as an object
 * keyed by language ({ ar, en }); both are read here, falling back to Arabic and then
 * to any language the merchant did fill.
 */
export function localText(raw: unknown, locale: string | undefined): string {
  if (typeof raw === 'string') return raw.trim();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return '';
  const byLang = raw as Record<string, unknown>;
  const pick = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const lang = (locale ?? '').slice(0, 2);
  return pick(byLang[lang]) || pick(byLang.ar) || Object.values(byLang).map(pick).find(Boolean) || '';
}
