import { localText } from './localText';
import { pickedCategoryIds } from './quickBuyGroups';

/** How many pictures the merchant can give, each for the categories they pick. */
export const ID_HELP_SLOTS = 4;

export const ID_HELP_TEXT = 'افتح اللعبة واضغط على صورتك، تلقى رقم الآيدي تحت اسمك. انسخه والصقه هنا.';

export interface IdHelp {
  text: string;
  image?: string;
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/**
 * What the "where do I find my ID?" tip says on a category's page: the merchant's
 * text in the shopper's language, and the picture of the first slot whose categories
 * (`id_help_1_categories`, picked from the store) include this one. Category ids are
 * compared, never names.
 */
export function idHelpFor(
  settings: object | undefined,
  categoryIds: (string | undefined)[],
  locale?: string
): IdHelp {
  const s = (settings ?? {}) as Record<string, unknown>;
  const text = localText(s.id_help_text, locale) || ID_HELP_TEXT;
  const mine = new Set(categoryIds.filter((id): id is string => !!id));
  for (let n = 1; n <= ID_HELP_SLOTS; n++) {
    const image = str(s[`id_help_${n}_image`]);
    if (image && pickedCategoryIds(s[`id_help_${n}_categories`]).some((id) => mine.has(id))) return { text, image };
  }
  return { text };
}
