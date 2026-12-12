import { gameKey } from './quickBuyGroups';
import { localText } from './localText';

/** How many games the merchant can give their own "where is my ID" picture. */
export const ID_HELP_SLOTS = 4;

export const ID_HELP_TEXT = 'افتح اللعبة واضغط على صورتك، تلقى رقم الآيدي تحت اسمك. انسخه والصقه هنا.';

export interface IdHelp {
  text: string;
  image?: string;
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/**
 * What the "where do I find my ID?" tip says on a category's page: the merchant's
 * text, and the picture of the first game slot whose name appears in the category's
 * (`id_help_1_game` "ببجي" matches "شدات ببجي نشحنها لك").
 */
export function idHelpFor(
  settings: object | undefined,
  categoryName: string | undefined,
  locale?: string
): IdHelp {
  const s = (settings ?? {}) as Record<string, unknown>;
  const text = localText(s.id_help_text, locale) || ID_HELP_TEXT;
  const category = ` ${gameKey(categoryName ?? '')} `;
  for (let n = 1; n <= ID_HELP_SLOTS; n++) {
    const image = str(s[`id_help_${n}_image`]);
    const games = str(s[`id_help_${n}_game`])
      .split(/[,،]/)
      .map((g) => gameKey(g))
      .filter(Boolean);
    if (image && games.some((g) => category.includes(` ${g} `) || category.includes(g))) return { text, image };
  }
  return { text };
}
