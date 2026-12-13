import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { menu } from '@salla.sa/twilight-theme-engine/api/menu';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import type { MenuItem } from '@salla.sa/twilight-theme-engine/types';
import { pruneUntitled } from '../../lib/menuOverflow';
import { useStorePath } from '../../hooks/useStorePath';
import { useOpenSearch } from '../../hooks/useOpenSearch';

const SHOWN = 6;
const NO_ITEMS: MenuItem[] = [];

/**
 * A 404 should not be a dead end: the store's own main sections (its header menu)
 * one tap away, and the search the customer probably wanted. Rendered at the
 * `notfound:content` slot.
 */
export function NotFoundShortcuts() {
  const { t } = useTranslation();
  const storePath = useStorePath();
  const { data: raw = NO_ITEMS } = useQuery(menu.queries.header());
  const links = useMemo(
    () =>
      pruneUntitled(raw)
        .filter((item) => item.url && item.url !== '#')
        .slice(0, SHOWN),
    [raw]
  );
  const openSearch = useOpenSearch();

  return (
    <div className="ow-404">
      {links.length > 0 && (
        <>
          <p className="ow-404__lead">{t('games.notfound_lead', 'يمكن تبحث عن واحد من هذول؟')}</p>
          <ul className="ow-404__list">
            {links.map((item) => (
              <li key={item.id ?? item.url}>
                <Link to={storePath(item.url)} className="ow-404__chip">
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <button type="button" className="ow-404__search" onClick={openSearch}>
        <i className="sicon-search" aria-hidden="true" /> {t('games.search_store', 'ابحث في المتجر')}
      </button>
    </div>
  );
}
