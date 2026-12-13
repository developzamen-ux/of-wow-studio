import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { categoryTiles, matchingTiles } from '../../lib/categoryTiles';
import { searchKey } from '../../lib/quickBuyGroups';
import { useStorePath } from '../../hooks/useStorePath';

/**
 * Search results page: the store's categories that match the words, above the products,
 * so a shopper who typed a game's name lands on its page in one tap. Renders nothing
 * when no category matches.
 */
export function SearchCategories({ query }: { query: string }) {
  const { t } = useTranslation();
  const storePath = useStorePath();
  const categories = useQuery(categoryApi.queries.list());
  const tiles = useMemo(
    () => matchingTiles(categoryTiles(categories.data ?? [], storePath), query, searchKey),
    [categories.data, storePath, query]
  );
  if (!tiles.length) return null;
  return (
    <section className="search-categories" aria-labelledby="search-categories-title">
      <h2 id="search-categories-title" className="search-categories__title">
        {t('games.search_categories', 'أقسام تناسب بحثك')}
      </h2>
      <ul className="search-categories__list">
        {tiles.map((tile) => (
          <li key={tile.url}>
            <Link to={tile.url} className="search-categories__item">
              <span className="search-categories__icon" aria-hidden="true">
                {tile.image ? (
                  <Image src={tile.image} alt="" width={48} height={48} />
                ) : (
                  <i className="sicon-folder" />
                )}
              </span>
              <span className="search-categories__text">
                <strong>{tile.name}</strong>
                {tile.group && <span>{tile.group}</span>}
              </span>
              <i className="sicon-keyboard_arrow_left search-categories__arrow rtl:block ltr:rotate-180" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
