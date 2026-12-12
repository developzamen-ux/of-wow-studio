import { memo, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { blockLinkUrl } from '../../../lib/blockLink';
import { categoryTiles } from '../../../lib/categoryTiles';
import { useStorePath } from '../../../hooks/useStorePath';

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
 * With no cards set up, it shows the store's own installment sections.
 */
export const InstallmentRail = memo(function InstallmentRail({ data }: InstallmentRailProps) {
  const manual = useMemo(() => (data.items ?? []).filter((c) => c.image), [data.items]);
  const auto = !manual.length;
  const storePath = useStorePath();
  const categories = useQuery({ ...categoryApi.queries.list(), enabled: auto });
  const cards: Card[] = useMemo(
    () =>
      auto
        ? categoryTiles(categories.data ?? [], storePath)
            .filter((t) => t.badge === 'تقسيط' && t.image)
            .map((t) => ({ image: t.image, title: t.name, url: t.url }))
        : manual,
    [auto, categories.data, storePath, manual]
  );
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
          {providers.length > 0 && (
            <ul className="owi__providers" aria-label="طرق التقسيط">
              {providers.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
        </div>
        <ul className="owi__track">
          {cards.map((c, i) => {
            const href = blockLinkUrl(c);
            const inner = (
              <>
                <Image src={c.image} alt="" aspectRatio="1/1" sizes="(min-width: 768px) 260px, 44vw" srcSetWidths={[320, 520]} />
                {c.title && (
                  <span className="owi__title">
                    {c.title}
                    <span aria-hidden="true">←</span>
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
