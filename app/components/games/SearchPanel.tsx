import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { useNavigate } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { type CategoryTile } from '../../lib/categoryTiles';
import { useGameTiles } from '../../hooks/useGameTiles';
import {
  addRecentSearch,
  clearRecentSearches,
  readRecentSearches,
  removeRecentSearch,
} from '../../lib/recentSearches';
import { useTileImage } from '../../hooks/useTileImage';

/** How long the shopper pauses before the results follow what they typed. */
export const SEARCH_DEBOUNCE_MS = 400;

const searchPath = (term: string) => (term ? `/search?q=${encodeURIComponent(term)}` : '/search');

/** The tiles under their parent section, in the store's order; loose tiles last. */
export function groupTiles(tiles: CategoryTile[]): { name?: string; tiles: CategoryTile[] }[] {
  const groups = new Map<string | undefined, CategoryTile[]>();
  for (const tile of tiles) {
    const list = groups.get(tile.group) ?? [];
    list.push(tile);
    groups.set(tile.group, list);
  }
  const loose = groups.get(undefined);
  groups.delete(undefined);
  return [...[...groups].map(([name, list]) => ({ name, tiles: list })), ...(loose ? [{ tiles: loose }] : [])];
}

/**
 * The top of the search page: one large field whose words drive `?q=` as the shopper
 * types, and, before any words, their recent searches (kept on their device) and the
 * store's sections grouped under their parent section. The matching sections and the
 * products below come from the listing page itself.
 */
export function SearchPanel({ term }: { term: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [value, setValue] = useState(term);
  const [recent, setRecent] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const typed = useRef(false);

  // After hydration only: the server has no storage, and focus is a browser thing.
  useEffect(() => {
    setRecent(readRecentSearches());
    if (!term) input.current?.focus();
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A new term from outside (a recent chip, back button) shows in the field.
  useEffect(() => {
    if (!typed.current) setValue(term);
    typed.current = false;
  }, [term]);

  // A search is remembered when the shopper acts on it (Enter, or leaving the page for a
  // result), not at every pause while typing, so half-typed words never pile up.
  const lastTerm = useRef(term);
  lastTerm.current = term;
  useEffect(() => () => void addRecentSearch(lastTerm.current), []);

  // The URL follows the typing once the shopper pauses.
  useEffect(() => {
    const next = value.trim();
    if (next === term) return;
    const timer = setTimeout(() => {
      typed.current = true;
      navigate(searchPath(next), { replace: true });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value, term, navigate]);

  const categories = useQuery({ ...categoryApi.queries.list(), enabled: !term });
  // The same tiles as the home grid: a card sold per country (iTunes → سعودي / أمريكي)
  // is one tile, its countries a step inside it, not tiles of their own; under the
  // installment section, one tile per game sold in installments.
  const tiles = useGameTiles(categories.data);
  const groups = useMemo(() => groupTiles(tiles), [tiles]);
  const placeholder = t('games.search_placeholder', 'ابحث عن أي لعبة أو بطاقة تبيها');

  return (
    <div className="ow-search">
      <form
        className="ow-search__field"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          typed.current = true;
          setRecent(addRecentSearch(value));
          input.current?.blur();
          navigate(searchPath(value.trim()), { replace: true });
        }}
      >
        <i className="sicon-search" aria-hidden="true" />
        <input
          ref={input}
          type="search"
          name="q"
          enterKeyHint="search"
          autoComplete="off"
          placeholder={placeholder}
          aria-label={placeholder}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        {value && (
          <button
            type="button"
            className="ow-search__clear"
            aria-label={t('games.search_clear', 'امسح البحث')}
            onClick={() => {
              setValue('');
              input.current?.focus();
            }}
          >
            <i className="sicon-cancel" aria-hidden="true" />
          </button>
        )}
      </form>

      {!term && recent.length > 0 && (
        <section className="ow-search__recent" aria-labelledby="ow-search-recent">
          <header>
            <h2 id="ow-search-recent">{t('games.search_recent', 'آخر ما بحثت عنه')}</h2>
            <button type="button" onClick={() => setRecent(clearRecentSearches())}>
              {t('games.search_recent_clear', 'مسح الكل')}
            </button>
          </header>
          <ul>
            {recent.map((item) => (
              <li key={item}>
                <button type="button" className="ow-search__chip" onClick={() => setValue(item)}>
                  {item}
                </button>
                <button
                  type="button"
                  className="ow-search__chip-x"
                  aria-label={`${t('games.search_recent_remove', 'احذف')} ${item}`}
                  onClick={() => setRecent(removeRecentSearch(item))}
                >
                  <i className="sicon-cancel" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!term && groups.length > 0 && (
        <section className="ow-search__browse" aria-labelledby="ow-search-browse">
          <h2 id="ow-search-browse">{t('games.search_browse', 'تصفّح الأقسام')}</h2>
          <div className="ow-search__groups">
            {groups.map((group) => (
              <div key={group.name ?? '__loose'} className="ow-search__group">
                {/* Sections with no parent get a heading too when others have one, so every
                    row starts the same way. */}
                {(group.name || groups.length > 1) && (
                  <h3>{group.name ?? t('games.search_more_sections', 'أقسام أخرى')}</h3>
                )}
                <ul>
                  {group.tiles.map((tile) => (
                    <li key={tile.url}>
                      <Link to={tile.url} className="ow-search__tile">
                        <SearchTileIcon tile={tile} />
                        <span className="ow-search__name">{tile.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** A browse tile's picture (see useTileImage), or a folder while it loads or when there is none. */
function SearchTileIcon({ tile }: { tile: CategoryTile }) {
  const image = useTileImage(tile);
  return (
    <span className="ow-search__icon">
      {image ? <Image src={image} alt="" width={72} height={72} /> : <i className="sicon-folder" aria-hidden="true" />}
    </span>
  );
}
