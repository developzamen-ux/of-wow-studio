import { memo, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { blockLinkUrl } from '../../../lib/blockLink';
import { categoryArt, linkKey } from '../../../lib/categoryArt';
import { categoryImage } from '../../../lib/categoryTiles';
import { readCategoryName } from '../../../lib/quickBuyGroups';

interface Card {
  image?: string;
  title?: string;
  url?: string;
  url__type?: string;
}

interface StoreCategory {
  name?: string | null;
  url?: string | null;
  image?: string | null;
  sub_categories?: StoreCategory[] | null;
}

/**
 * The store's installment categories («ببجي - تقسيط», «تقسيط يلا لودو»), as cards: a
 * category named so is one card, and its own sections are not listed again under it.
 */
export function installmentCards(categories: StoreCategory[] | null | undefined, max = 8): Card[] {
  const cards: Card[] = [];
  const visit = (c: StoreCategory) => {
    if (cards.length >= max) return;
    const name = c.name?.trim() ?? '';
    if (name && c.url && readCategoryName(name).installment) {
      const image = categoryImage(c.image);
      if (image) cards.push({ image, title: name, url: c.url });
      return;
    }
    for (const child of c.sub_categories ?? []) visit(child);
  };
  for (const c of categories ?? []) visit(c);
  return cards;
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
 * added and left as is) the store's categories named for installments are shown, so
 * the band is never an empty slot. A card linked to a category may leave its picture
 * empty: the category's is used.
 */
export const InstallmentRail = memo(function InstallmentRail({ data }: InstallmentRailProps) {
  const { t } = useTranslation();
  /* A card with no picture of its own takes the picture of the category it links to. */
  const picked = (data.items ?? []).length > 0;
  const needsArt = (data.items ?? []).some((c) => !c.image && linkKey(blockLinkUrl(c)));
  const categories = useQuery({ ...categoryApi.queries.list(), enabled: needsArt || !picked });
  const cards: Card[] = useMemo(() => {
    if (!picked) return installmentCards(categories.data as StoreCategory[] | undefined);
    const art = needsArt ? categoryArt(categories.data) : undefined;
    return (data.items ?? [])
      .map((c) => (c.image || !art ? c : { ...c, image: art.get(linkKey(blockLinkUrl(c)) ?? '') }))
      .filter((c) => c.image);
  }, [data.items, picked, needsArt, categories.data]);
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
                  <Image src={c.image} alt="" aspectRatio="1/1" sizes="(min-width: 768px) 260px, 44vw" srcSetWidths={[320, 520]} />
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
