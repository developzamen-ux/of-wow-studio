import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { matchingTiles } from '../../lib/categoryTiles';
import { useGameTiles } from '../../hooks/useGameTiles';
import { buyWayFor, searchKey } from '../../lib/quickBuyGroups';

/** How many matching sections show before "show all": the products stay in view. */
export const SEARCH_CATEGORIES_SHOWN = 3;

/**
 * Search results page: the store's categories that match the words, above the products,
 * so a shopper who typed a game's name lands on its page in one tap. Renders nothing
 * when no category matches.
 */
export function SearchCategories({ query }: { query: string }) {
  const { t, locale } = useTranslation();
  const { theme } = useTwilight();
  const ways = (theme?.settings as Record<string, unknown> | undefined)?.buy_ways;
  const categories = useQuery(categoryApi.queries.list());
  const [all, setAll] = useState(false);
  // The home grid's tiles: a country («سعودي») finds its card's one tile, not a tile of its own.
  const gameTiles = useGameTiles(categories.data);
  const tiles = useMemo(() => matchingTiles(gameTiles, query, searchKey), [gameTiles, query]);
  if (!tiles.length) return null;
  return (
    <section className="search-categories" aria-labelledby="search-categories-title">
      <h2 id="search-categories-title" className="search-categories__title">
        {t('games.search_categories', 'أقسام تناسب بحثك')}
      </h2>
      <ul className="search-categories__list">
        {(all ? tiles : tiles.slice(0, SEARCH_CATEGORIES_SHOWN)).map((tile) => {
          // The merchant's own words for this section's way to buy, when they set one.
          const way = buyWayFor(categories.data ?? [], ways, [tile.id], locale);
          return (
          <li key={tile.url}>
            <Link to={tile.url} className="search-categories__item">
              <span className="search-categories__icon" aria-hidden="true">
                {tile.image ? (
                  <Image src={tile.image} alt="" width={48} height={48} />
                ) : (
                  <i className="sicon-folder" />
                )}
                {way.label && <em className="search-categories__badge">{way.label}</em>}
              </span>
              <span className="search-categories__text">
                <strong>{tile.name}</strong>
                {(way.note || tile.group) && <span>{way.note || tile.group}</span>}
              </span>
              <i className="sicon-keyboard_arrow_left search-categories__arrow rtl:block ltr:rotate-180" aria-hidden="true" />
            </Link>
          </li>
          );
        })}
      </ul>
      {!all && tiles.length > SEARCH_CATEGORIES_SHOWN && (
        <button type="button" className="search-categories__more" onClick={() => setAll(true)}>
          {t('games.search_categories_all', 'عرض كل الأقسام')} ({tiles.length})
        </button>
      )}
    </section>
  );
}
