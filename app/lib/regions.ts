/**
 * A category whose sub-categories are the countries a card is sold for (iTunes →
 * سعودي / أمريكي) is shown as one game with a «بلد الحساب» step, as the leading games
 * stores do. The sub-categories are the store's own data; the country is recognised
 * only to label the pill with its flag and to warn that the account's country must match.
 */

const REGIONS: [RegExp, string][] = [
  [/سعود|saudi|\bksa\b/i, '🇸🇦'],
  [/[اأ]مريك|[اأ]مري?كا|\busa?\b|america|united states/i, '🇺🇸'],
  [/[اإ]مارات|\buae\b|emirates/i, '🇦🇪'],
  [/كويت|kuwait/i, '🇰🇼'],
  [/قطر|qatar/i, '🇶🇦'],
  [/بحرين|bahrain/i, '🇧🇭'],
  [/عمان|عُمان|oman/i, '🇴🇲'],
  [/مصر|egypt/i, '🇪🇬'],
  [/[اأ]ردن|jordan/i, '🇯🇴'],
  [/عراق|iraq/i, '🇮🇶'],
  [/مغرب|morocco/i, '🇲🇦'],
  [/بريطان|\buk\b|britain|united kingdom/i, '🇬🇧'],
  [/[اأ]وروب|europe|\beu\b/i, '🇪🇺'],
  [/ترك|turk/i, '🇹🇷'],
  [/هند|india/i, '🇮🇳'],
  [/الشرق الأوسط|الشرق الاوسط|\bmena\b|middle east/i, '🌍'],
  [/عالمي|دولي|global|international|worldwide/i, '🌐'],
];

/** The flag of a country-named section («سعودي» → 🇸🇦), or nothing. */
export function regionFlag(name: unknown): string | undefined {
  const text = String(name ?? '');
  return REGIONS.find(([pattern]) => pattern.test(text))?.[1];
}

interface Section {
  name?: string | null;
  sub_categories?: unknown[] | null;
}

/**
 * True when a category's sections are the countries it is sold for: two or more, each
 * named for a country, with no sections of their own.
 */
export function isRegionSet(sections: readonly Section[] | null | undefined): boolean {
  const list = sections ?? [];
  return list.length >= 2 && list.every((s) => !s.sub_categories?.length && !!regionFlag(s.name));
}
