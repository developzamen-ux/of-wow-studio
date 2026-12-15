import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { product as productApi } from '@salla.sa/twilight-theme-engine/api/product';
import { useNavigate, useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useRouterState } from '@tanstack/react-router';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import type { Category } from '@salla.sa/twilight-theme-engine/types';
import type { ProductListLoaderData } from '@salla.sa/twilight-theme-engine/routes/product-listing';
import { matchingTiles } from '../../lib/categoryTiles';
import { useGameTiles } from '../../hooks/useGameTiles';
import { useTileImage } from '../../hooks/useTileImage';
import { categoryIndex, categoryNumber, searchKey, type GroupableCategory } from '../../lib/quickBuyGroups';
import { isRegionSet } from '../../lib/regions';
import { isStoreTree } from '../../lib/categoryTree';
import { localText } from '../../lib/localText';
import { useStorePath } from '../../hooks/useStorePath';
import { QuickBuy, isQuickBuyListing } from './QuickBuy';
import { EdgeStrip } from './EdgeStrip';

const ALL = '__all';

/** A tile's picture (see useTileImage); a letter while it loads or when there is none. */
function TileIcon({ tile }: { tile: { image?: string; id?: string; name: string } }) {
  const image = useTileImage(tile);
  return (
    <span className={`qbp__icon${image ? '' : ' qbp__icon--fallback'}`} aria-hidden="true">
      {image
        ? <Image src={image} alt="" width={112} height={112} />
        : tile.name.match(/[\p{L}\p{N}]/u)?.[0] ?? '•'}
    </span>
  );
}

/**
 * The quick-buy page (`/quick-buy`): the store's sections as a grid with search and the
 * parent sections as chips; picking one opens its quick buy in place (tabs, packs, the
 * fields Salla asks for, a pinned summary with "add and pay"). The section in the URL
 * (`?c=123`) is the one open, so back and shared links work. A section that is not sold
 * by quick buy (regular products, or one the merchant excluded) links to its own page.
 */
export function QuickBuyPage() {
  const { t, locale } = useTranslation();
  const { theme } = useTwilight();
  const storePath = useStorePath();
  const location = useRouterState({ select: (state) => state.location });
  const navigate = useNavigate();
  const settings = theme?.settings as Record<string, unknown> | undefined;

  const picked = new URLSearchParams(location.searchStr).get('c') ?? '';
  const pickedPack = new URLSearchParams(location.searchStr).get('pack') ?? '';
  // A game opens on its first part («شدات - نشحنها لك»), as its own page does, with the
  // parts and ways as buttons over the packs: not on a list of its sections' raw names.
  // Countries stay one page: the quick buy asks «بلد الحساب» there itself.
  const firstPart = (id: string) => {
    const parts = ((categoryIndex(categories.data).get(id) as Category | undefined)?.sub_categories ?? [])
      .filter((c) => c?.url) as Category[];
    if (!parts.length || isRegionSet(parts)) return id;
    return categoryNumber(parts[0] as GroupableCategory) || id;
  };
  // Opening a game from the grid is a step back can undo; moving inside it (its parts,
  // ways, card / installment) or putting it away replaces that step, so back from a
  // game is one tap to the grid, never a walk back through every switch.
  const pick = (id: string, pack?: string) => {
    const target = id ? firstPart(id) : '';
    navigate(`${location.pathname}${target ? `?c=${target}${pack ? `&pack=${pack}` : ''}` : ''}`, {
      replace: !!picked,
    });
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  // Clearing the section returns to browsing; hand keyboard users the search field
  // instead of dropping focus onto whatever Salla widget follows in the DOM.
  const clearPick = () => {
    pick('');
    requestAnimationFrame(() =>
      document.querySelector<HTMLInputElement>('.qbp .qbp__search')?.focus({ preventScroll: true })
    );
  };

  const categories = useQuery(categoryApi.queries.list());
  const tiles = useGameTiles(categories.data);
  // With the merchant's buy ways the tiles are games, so the store's parent categories
  // («جميع المنتجات», «يلا لودو - تقسيط») are not chips over them.
  // A store laid out as the tree keeps its sections as chips («ألعاب · تقسيط»).
  const byGames = !isStoreTree(categories.data) && Array.isArray(settings?.buy_ways) && (settings?.buy_ways as unknown[]).length > 0;
  const groups = useMemo(
    () => (byGames ? [] : [...new Set(tiles.map((tile) => tile.group).filter((g): g is string => Boolean(g)))]),
    [tiles, byGames]
  );
  const [group, setGroup] = useState(ALL);
  const [query, setQuery] = useState('');
  const activeGroup = groups.includes(group) ? group : ALL;
  const inGroup = tiles.filter((tile) => (activeGroup === ALL ? !tile.only : tile.group === activeGroup));
  const shown = query.trim() ? matchingTiles(inGroup, query, searchKey, inGroup.length) : inGroup;

  const duplicateNames = useMemo(() => {
    const seen = new Set<string>();
    const duplicates = new Set<string>();
    for (const tile of tiles) {
      if (tile.only) continue;
      const key = searchKey(tile.name);
      if (seen.has(key)) duplicates.add(key);
      seen.add(key);
    }
    return duplicates;
  }, [tiles]);
  const renderTile = (tile: (typeof shown)[number]) => {
    const content = (
      <>
        <TileIcon tile={tile} />
        <span className="qbp__name">{tile.name}</span>
        {tile.group && duplicateNames.has(searchKey(tile.name)) && <small className="qbp__group-label">{tile.group}</small>}
      </>
    );
    const className = 'qbp__tile';
    const id = tile.id;
    return (
      <li key={tile.url}>
        {id
          ? <button type="button" className={className} onClick={() => pick(id)}>{content}</button>
          : <Link to={tile.url} className={className}>{content}</Link>}
      </li>
    );
  };

  const entity = useMemo(
    () => (picked ? (categoryIndex(categories.data).get(picked) as Category | undefined) : undefined),
    [categories.data, picked]
  );
  const list = useQuery({
    ...productApi.queries.list({ source: 'categories', sourceValue: picked }),
    enabled: !!picked,
  });
  const items = list.data?.items ?? [];
  const next = list.data?.next ?? null;
  const source: ProductListLoaderData['source'] = { type: 'categories', value: picked, entity };
  const quick = !!picked && list.isSuccess && isQuickBuyListing(settings, { source, products: items });

  const title = localText(settings?.quick_buy_page_title, locale) || t('games.qbp_title', 'الشراء السريع');
  const lead =
    localText(settings?.quick_buy_page_subtitle, locale) ||
    t('games.qbp_lead', 'اختر القسم والفئة، عبّ المطلوب، وكمّل الدفع.');

  return (
    <div className={`qbp container${picked ? '' : ' qbp--browse'}`}>
      <header className="qbp__head">
        <h1 className="qbp__title">{title}</h1>
        <p className="qbp__lead">{lead}</p>
      </header>

      {picked ? (
        <>
          {!quick && (
            <p className="qbp__chosen">
              <span className="qbp__chosen-label">{t('games.qbp_section', 'القسم')}</span>
              <strong>{entity?.name ?? ''}</strong>
              <button type="button" className="qbp__change" onClick={clearPick}>
                {t('games.qb_change', 'تغيير')}
              </button>
            </p>
          )}
          {list.isPending ? (
            <div className="owq-loading" aria-busy="true" aria-live="polite">
              <span />
              <span />
              <span />
            </div>
          ) : quick ? (
            <QuickBuy
              key={picked}
              page={{ title: entity?.name ?? title, slug: 'quick-buy' }}
              source={source}
              products={items}
              pagination={{ next }}
              query={{ sort: '' }}
              initialPack={pickedPack}
              embedded={{ onCategory: pick, onClearCategory: clearPick }}
            />
          ) : (
            <p className="qbp__other">
              {list.isError || !items.length
                ? t('games.qbp_empty_section', 'ما فيه منتجات متاحة في هذا القسم حاليًا.')
                : t('games.qbp_regular_section', 'هذا القسم يُطلب من صفحته.')}{' '}
              {entity?.url && (
                <Link to={storePath(String(entity.url))} className="qbp__open">
                  {t('games.qbp_open_section', 'افتح القسم')}
                </Link>
              )}
            </p>
          )}
        </>
      ) : (
        <>
          <div className="qbp__search-wrap">
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m15.5 15.5 4 4" />
            </svg>
            <input
              type="search"
              className="qbp__search"
              placeholder={t('games.quick_browse_search', 'اكتب اسم اللعبة أو البطاقة')}
              aria-label={t('games.quick_browse_search', 'اكتب اسم اللعبة أو البطاقة')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {groups.length > 1 && (
            <EdgeStrip className="qbp__chips" frame="qbp__chips-wrap" role="toolbar" label={t('games.sections', 'الأقسام')}>
              {[ALL, ...groups].map((g) => (
                <button key={g} type="button" aria-pressed={activeGroup === g} onClick={() => setGroup(g)}>
                  {g === ALL ? t('games.all', 'الكل') : g}
                </button>
              ))}
            </EdgeStrip>
          )}
          {categories.isPending ? (
            <ul className="qbp__grid" aria-busy="true">
              {Array.from({ length: 8 }, (_, i) => (
                <li key={i} className="qbp__skeleton" />
              ))}
            </ul>
          ) : shown.length ? (
            <ul className="qbp__grid" aria-label={t('games.sections', 'الأقسام')}>
              {shown.map(renderTile)}
            </ul>
          ) : (
            <p className="qbp__other">{t('games.quick_browse_empty', 'ما لقينا شي بهالاسم.')}</p>
          )}
        </>
      )}
      {!picked && !!shown.length && (
        <aside className="qbp__guide" aria-labelledby="qbp-guide-title">
          <div className="qbp__guide-copy">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
              <path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z" />
            </svg>
            <div>
              <strong id="qbp-guide-title">{t('games.qbp_no_selection', 'ما اخترت قسم بعد')}</strong>
              <p>{t('games.qbp_choose_section', 'اختر القسم عشان تكمل.')}</p>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
