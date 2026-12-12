import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { product as productApi } from '@salla.sa/twilight-theme-engine/api/product';
import { useLocation, useNavigate, useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import type { Category } from '@salla.sa/twilight-theme-engine/types';
import type { ProductListLoaderData } from '@salla.sa/twilight-theme-engine/routes/product-listing';
import { categoryTiles, matchingTiles } from '../../lib/categoryTiles';
import { categoryIndex, searchKey } from '../../lib/quickBuyGroups';
import { localText } from '../../lib/localText';
import { useStorePath } from '../../hooks/useStorePath';
import { QuickBuy, isQuickBuyListing } from './QuickBuy';

const ALL = '__all';
const numberOf = (url: string) => /\/c(\d+)\/?(?:[?#]|$)/.exec(url)?.[1] ?? '';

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
  const location = useLocation();
  const navigate = useNavigate();
  const settings = theme?.settings as Record<string, unknown> | undefined;

  const picked = new URLSearchParams(location.searchStr).get('c') ?? '';
  const pick = (id: string) => {
    navigate(`${location.pathname}${id ? `?c=${id}` : ''}`);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const categories = useQuery(categoryApi.queries.list());
  const tiles = useMemo(() => categoryTiles(categories.data ?? [], storePath), [categories.data, storePath]);
  const groups = useMemo(
    () => [...new Set(tiles.map((tile) => tile.group).filter((g): g is string => Boolean(g)))],
    [tiles]
  );
  const [group, setGroup] = useState(ALL);
  const [query, setQuery] = useState('');
  const inGroup = tiles.filter((tile) => group === ALL || tile.group === group);
  const shown = query.trim() ? matchingTiles(inGroup, query, searchKey, inGroup.length) : inGroup;

  const entity = useMemo(
    () => (picked ? (categoryIndex(categories.data).get(picked) as Category | undefined) : undefined),
    [categories.data, picked]
  );
  const list = useQuery({
    ...productApi.queries.list({ source: 'categories', sourceValue: picked } as never),
    enabled: !!picked,
  });
  const items = ((list.data as { items?: unknown[] } | undefined)?.items ?? []) as never[];
  const next = (list.data as { next?: string | null } | undefined)?.next ?? null;
  const source = { type: 'categories', value: picked, entity } as never;
  const quick = !!picked && list.isSuccess && isQuickBuyListing(settings, { source, products: items });

  const title = localText(settings?.quick_buy_page_title, locale) || t('games.qbp_title', 'الشراء السريع');
  const lead =
    localText(settings?.quick_buy_page_subtitle, locale) ||
    t('games.qbp_lead', 'اختر القسم والفئة، عبّ المطلوب، وكمّل الدفع.');

  return (
    <div className="qbp container">
      <header className="qbp__head">
        <h1 className="qbp__title">{title}</h1>
        <p className="qbp__lead">{lead}</p>
      </header>

      {picked ? (
        <>
          <p className="qbp__chosen">
            <span className="qbp__chosen-label">{t('games.qbp_section', 'القسم')}</span>
            <strong>{entity?.name ?? ''}</strong>
            <button type="button" className="qbp__change" onClick={() => pick('')}>
              {t('games.qb_change', 'تغيير')}
            </button>
          </p>
          {list.isPending ? (
            <div className="owq-loading" aria-busy="true" aria-live="polite">
              <span />
              <span />
              <span />
            </div>
          ) : quick ? (
            <QuickBuy
              key={picked}
              {...({
                page: { title: entity?.name ?? title },
                source,
                products: items,
                pagination: { next },
                query: { sort: '' },
              } as unknown as ProductListLoaderData)}
              embedded={{ onCategory: pick }}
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
          <input
            type="search"
            className="qbp__search"
            placeholder={t('games.quick_browse_search', 'اكتب اسم اللعبة أو البطاقة')}
            aria-label={t('games.quick_browse_search', 'اكتب اسم اللعبة أو البطاقة')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {groups.length > 1 && (
            <div className="qbp__chips" role="toolbar" aria-label={t('games.sections', 'الأقسام')}>
              {[ALL, ...groups].map((g) => (
                <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)}>
                  {g === ALL ? t('games.all', 'الكل') : g}
                </button>
              ))}
            </div>
          )}
          {categories.isPending ? (
            <ul className="qbp__grid" aria-busy="true">
              {Array.from({ length: 8 }, (_, i) => (
                <li key={i} className="qbp__skeleton" />
              ))}
            </ul>
          ) : shown.length ? (
            <ul className="qbp__grid">
              {shown.map((tile) => (
                <li key={tile.url}>
                  <button type="button" className="qbp__tile" onClick={() => pick(numberOf(tile.url))}>
                    <span className="qbp__icon">
                      {tile.image ? (
                        <Image src={tile.image} alt="" width={72} height={72} />
                      ) : (
                        <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M6 11h4M8 9v4M15 12h.01M18 10h.01M17.3 5H6.7a4 4 0 0 0-4 3.6l-.6 5.6A3 3 0 0 0 5 17.5c1 0 1.9-.5 2.4-1.3L8.5 15h7l1.1 1.2a3 3 0 0 0 5.3-2l-.6-5.6A4 4 0 0 0 17.3 5Z" />
                        </svg>
                      )}
                      {tile.badge && <em>{tile.badge}</em>}
                    </span>
                    <span className="qbp__name">{tile.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="qbp__other">{t('games.quick_browse_empty', 'ما لقينا شي بهالاسم.')}</p>
          )}
        </>
      )}
    </div>
  );
}
