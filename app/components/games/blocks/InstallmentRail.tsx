import { memo, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { blockLinkUrl } from '../../../lib/blockLink';
import { categoryArt, linkKey } from '../../../lib/categoryArt';
import { categoryImage } from '../../../lib/categoryTiles';
import { readCategoryName, type GroupableCategory } from '../../../lib/quickBuyGroups';
import { useGameTiles } from '../../../hooks/useGameTiles';
import { useStorePath } from '../../../hooks/useStorePath';

interface Card {
  image?: string;
  title?: string;
  url?: string;
  url__type?: string;
}

interface StoreCategory {
  id_?: number | string | null;
  name?: string | null;
  url?: string | null;
  image?: string | null;
  sub_categories?: StoreCategory[] | null;
}

/** A section that only gathers the installment games: «تقسيط», «قسم التقسيط». */
const BARE_SECTION = /^(?:قسم\s+)?(?:ال)?(?:تقسيط|[اأ]قساط)$/;

/**
 * The store's installment categories («ببجي - تقسيط», «تقسيط يلا لودو»), as cards: a
 * category named so is one card, and its own sections are not listed again under it. A
 * section that only gathers them («تقسيط» → «ببجي تقسيط», «يلا لودو تقسيط») is not a
 * card itself: the games under it are.
 */
export function installmentCards(
  categories: StoreCategory[] | null | undefined,
  max = 8,
  toPath: (url: string) => string = (u) => u
): Card[] {
  const cards: Card[] = [];
  const visit = (c: StoreCategory) => {
    if (cards.length >= max) return;
    const name = c.name?.trim() ?? '';
    const gathers = BARE_SECTION.test(name) && (c.sub_categories ?? []).length > 0;
    if (name && c.url && !gathers && readCategoryName(name).installment) {
      // A category with no picture still makes a card: its name's letter stands in.
      const image = categoryImage(c.image);
      cards.push({ ...(image ? { image } : {}), title: name, url: toPath(c.url) });
      return;
    }
    for (const child of c.sub_categories ?? []) visit(child);
  };
  for (const c of categories ?? []) visit(c);
  return cards;
}

/** The first letter of a card's game, past «تقسيط» / «اقساط» in its name. */
function initialOf(title: string | undefined): string {
  const name = (title ?? '').replace(/(?:^|\s)(?:ال)?(?:تقسيط|[اأ]قساط)(?=\s|$)/g, ' ').replace(/[-–|]/g, ' ').trim();
  return (name || title || '').trim().charAt(0);
}

const HASHED = /\/category\/[^/?#]+\/?(?:[?#]|$)/;

/**
 * Whether a card links to a category the store no longer has. A category link is
 * `…/c123` or `/category/<handle>`; the second can be told only where the store's own
 * categories are linked that way too. Any other link is left alone.
 */
function isDeadCard(card: Card, categories: StoreCategory[]): boolean {
  const url = blockLinkUrl(card) ?? '';
  const key = linkKey(url);
  if (!key) return false;
  const all: StoreCategory[] = [];
  const visit = (list: StoreCategory[]) => list.forEach((c) => (all.push(c), visit(c.sub_categories ?? [])));
  visit(categories);
  if (!/^c\d+$/.test(key) && !(HASHED.test(url) && all.some((c) => HASHED.test(c.url ?? '')))) return false;
  return !all.some((c) => linkKey(c.url) === key || `c${c.id_}` === key);
}

export interface InstallmentRailProps {
  data: {
    title?: string;
    subtitle?: string;
    /** Comma-separated payment names shown as chips under the heading (tamara, tabby…). */
    providers?: string;
    items?: Card[];
    [key: string]: unknown;
  };
}

/**
 * A gold band of installment categories, each a card that links to its category.
 * The merchant picks the cards; with none picked (a theme just installed, or a block
 * added and left as is), or none of them usable any more (their categories deleted, no
 * picture), the store's categories named for installments are shown, so the band is
 * never an empty slot. A category with no picture shows its first letter instead. A card linked to a category may leave its picture
 * empty: the category's is used.
 */
export const InstallmentRail = memo(function InstallmentRail({ data }: InstallmentRailProps) {
  const { t } = useTranslation();
  /* A card with no picture of its own takes the picture of the category it links to. */
  const categories = useQuery(categoryApi.queries.list());
  const storePath = useStorePath();
  const tiles = useGameTiles(categories.data as GroupableCategory[] | undefined);
  const { cards, picked } = useMemo(() => {
    const store = (categories.data ?? []) as StoreCategory[];
    const art = categoryArt(categories.data);
    const chosen = (data.items ?? [])
      .map((c) => (c.image ? c : { ...c, image: art.get(linkKey(blockLinkUrl(c)) ?? '') }))
      .filter((c) => (c.image || c.title) && !(store.length && isDeadCard(c, store)));
    if (chosen.length) return { cards: chosen, picked: true };
    // A store laid out as a tree: the games under its «تقسيط» chip, opening the same pages.
    const twins = tiles
      .filter((tile) => tile.only)
      .map((tile): Card => ({ image: tile.image, title: `${t('games.chip_installment', 'تقسيط')} ${tile.name}`, url: tile.url }));
    return { cards: twins.length ? twins : installmentCards(store, 8, storePath), picked: false };
  }, [data.items, categories.data, tiles, storePath, t]);
  if (!cards.length) return null;
  const providers = (data.providers ?? '')
    .split(/[,،]/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="owi container">
      <div className="owi__band">
        <div className="owi__head">
          <div>
            {(data.title || !picked) && (
              <h2 className="ow-heading ow-heading--dark">{data.title || t('games.installment_title', 'قسم التقسيط')}</h2>
            )}
            {(data.subtitle || !picked) && (
              <p className="owi__sub">{data.subtitle || t('games.installment_sub', 'اشحن الحين وقسّطها براحتك')}</p>
            )}
          </div>
        </div>
        <ul className="owi__track">
          {cards.map((c, i) => {
            const href = blockLinkUrl(c);
            const inner = (
              <>
                <span className="owi__media">
                  {c.image ? (
                    <Image src={c.image} alt="" aspectRatio="1/1" sizes="(min-width: 768px) 260px, 44vw" srcSetWidths={[320, 520]} />
                  ) : (
                    // A category the merchant left without a picture (Salla's preview
                    // store has none): its first letter on the store's colour.
                    <b className="owi__letter" aria-hidden="true">
                      {initialOf(c.title)}
                    </b>
                  )}
                  {/* Like a shelf tag: the ways to pay in parts, on every card. */}
                  {providers.length > 0 && (
                    <span className="owi__providers" aria-label={t('games.installment_providers', 'طرق التقسيط')}>
                      {providers.map((p) => (
                        <em key={p}>{p}</em>
                      ))}
                    </span>
                  )}
                </span>
                {c.title && (
                  <span className="owi__title">
                    {c.title}
                    <span className="ow-arrow" aria-hidden="true">
                      ←
                    </span>
                  </span>
                )}
              </>
            );
            return (
              <li key={i}>
                {href ? (
                  <Link to={href} className="owi__card" preload="intent">
                    {inner}
                  </Link>
                ) : (
                  <span className="owi__card">{inner}</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
});
