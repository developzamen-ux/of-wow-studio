import { memo, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { blockLinkUrl } from '../../../lib/blockLink';
import { categoryArt, linkKey } from '../../../lib/categoryArt';

interface Card {
  image?: string;
  title?: string;
  url?: string;
  url__type?: string;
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
 * The merchant picks the cards: which sections sell in installments is theirs to
 * say, so nothing is guessed from category names, and with no cards it shows nothing.
 * A card linked to a category may leave its picture empty: the category's is used.
 */
export const InstallmentRail = memo(function InstallmentRail({ data }: InstallmentRailProps) {
  const { t } = useTranslation();
  /* A card with no picture of its own takes the picture of the category it links to. */
  const needsArt = (data.items ?? []).some((c) => !c.image && linkKey(blockLinkUrl(c)));
  const categories = useQuery({ ...categoryApi.queries.list(), enabled: needsArt });
  const cards: Card[] = useMemo(() => {
    const art = needsArt ? categoryArt(categories.data) : undefined;
    return (data.items ?? [])
      .map((c) => (c.image || !art ? c : { ...c, image: art.get(linkKey(blockLinkUrl(c)) ?? '') }))
      .filter((c) => c.image);
  }, [data.items, needsArt, categories.data]);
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
            {data.title && <h2 className="ow-heading ow-heading--dark">{data.title}</h2>}
            {data.subtitle && <p className="owi__sub">{data.subtitle}</p>}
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
