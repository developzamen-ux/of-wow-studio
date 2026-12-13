import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { categoryTiles, matchingTiles } from '../../lib/categoryTiles';
import { searchKey } from '../../lib/quickBuyGroups';
import { useStorePath } from '../../hooks/useStorePath';

/** Real category links, from matching results or as shortcuts for a fresh search. */
export function SearchCategories({ query, showBrowse = false }: { query: string; showBrowse?: boolean }) {
  const { t } = useTranslation();
  const storePath = useStorePath();
  const categories = useQuery(categoryApi.queries.list());
  const all = useMemo(() => categoryTiles(categories.data ?? [], storePath), [categories.data, storePath]);
  const matches = useMemo(() => matchingTiles(all, query, searchKey), [all, query]);
  const browse = !matches.length && showBrowse;
  const tiles = browse ? all.slice(0, 6) : matches;
  if (!tiles.length) return null;
  return (
    <section className="search-categories" aria-labelledby="search-categories-title">
      <h2 id="search-categories-title" className="search-categories__title">
        {browse ? t('games.search_browse', 'Browse categories') : t('games.search_categories', 'Categories matching your search')}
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
