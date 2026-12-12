import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { BottomSheet } from '../common';
import { categoryTiles } from '../../lib/categoryTiles';
import { searchKey } from '../../lib/quickBuyGroups';
import { useStorePath } from '../../hooks/useStorePath';
import { useCloseOnDesktop } from '../../hooks/useCloseOnDesktop';

interface QuickBrowseSheetProps {
  open: boolean;
  onClose: () => void;
}

const ALL = '__all';

/**
 * The dock's quick-browse sheet: every game and card section of the store as an
 * app-icon grid, filterable by parent section and by typing a name, from any page.
 * The categories load the first time it opens.
 */
export function QuickBrowseSheet({ open, onClose }: QuickBrowseSheetProps) {
  const { t } = useTranslation();
  const storePath = useStorePath();
  const [opened, setOpened] = useState(open);
  if (open && !opened) setOpened(true);
  const categories = useQuery({ ...categoryApi.queries.list(), enabled: opened });
  const tiles = useMemo(() => categoryTiles(categories.data ?? [], storePath), [categories.data, storePath]);
  const groups = useMemo(
    () => [...new Set(tiles.map((tile) => tile.group).filter((g): g is string => Boolean(g)))],
    [tiles]
  );
  const [group, setGroup] = useState(ALL);
  const [query, setQuery] = useState('');
  useCloseOnDesktop(open, onClose);

  const q = searchKey(query) || query.trim().toLowerCase();
  const shown = tiles.filter(
    (tile) =>
      (group === ALL || tile.group === group) &&
      (!q || searchKey(tile.name).includes(q) || tile.name.toLowerCase().includes(q))
  );

  return (
    <BottomSheet open={open} onClose={onClose} title={t('games.quick_browse', 'تصفّح سريع')} className="quick-browse">
      <input
        type="search"
        className="quick-browse__search"
        placeholder={t('games.quick_browse_search', 'اكتب اسم اللعبة أو البطاقة')}
        aria-label={t('games.quick_browse_search', 'اكتب اسم اللعبة أو البطاقة')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {groups.length > 1 && (
        <div className="quick-browse__chips" role="toolbar">
          {[ALL, ...groups].map((g) => (
            <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)}>
              {g === ALL ? t('games.all', 'الكل') : g}
            </button>
          ))}
        </div>
      )}
      {categories.isPending && opened ? (
        <ul className="quick-browse__grid" aria-busy="true">
          {Array.from({ length: 8 }, (_, i) => (
            <li key={i} className="quick-browse__skeleton" />
          ))}
        </ul>
      ) : shown.length ? (
        <ul className="quick-browse__grid">
          {shown.map((tile) => (
            <li key={tile.url}>
              <Link to={tile.url} className="quick-browse__tile" onClick={onClose}>
                <span className="quick-browse__icon">
                  {tile.image ? (
                    <Image src={tile.image} alt="" width={72} height={72} />
                  ) : (
                    <b aria-hidden="true">{tile.name.charAt(0)}</b>
                  )}
                  {tile.badge && <em>{tile.badge}</em>}
                </span>
                <span className="quick-browse__name">{tile.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="quick-browse__empty">{t('games.quick_browse_empty', 'ما لقينا شي بهالاسم.')}</p>
      )}
    </BottomSheet>
  );
}
