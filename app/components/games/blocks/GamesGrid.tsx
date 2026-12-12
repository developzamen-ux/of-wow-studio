import { memo, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { blockLinkUrl } from '../../../lib/blockLink';
import { categoryTiles } from '../../../lib/categoryTiles';
import { useStorePath } from '../../../hooks/useStorePath';

interface Tile {
  image?: string;
  name?: string;
  /** The filter chip this tile sits under; the chips are the distinct groups, in order. */
  group?: string;
  badge?: string;
  url?: string;
  url__type?: string;
}

export interface GamesGridProps {
  data: {
    title?: string;
    show_filters?: boolean;
    /** Show only the artwork of the store's framed category images (grey frame + name band). */
    crop_art?: boolean;
    items?: Tile[];
    position?: number;
    [key: string]: unknown;
  };
}

const ALL = '__all';

/* 24px line icons for the filter boxes, picked from the group name. */
const ICONS: Record<string, string> = {
  all: 'M3 4.5A1.5 1.5 0 0 1 4.5 3h4A1.5 1.5 0 0 1 10 4.5v4A1.5 1.5 0 0 1 8.5 10h-4A1.5 1.5 0 0 1 3 8.5zM14 4.5A1.5 1.5 0 0 1 15.5 3h4A1.5 1.5 0 0 1 21 4.5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 14 8.5zM3 15.5A1.5 1.5 0 0 1 4.5 14h4a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 8.5 21h-4A1.5 1.5 0 0 1 3 19.5zM14 15.5a1.5 1.5 0 0 1 1.5-1.5h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5z',
  game: 'M6 8h12a4 4 0 0 1 4 4l-1 4a2 2 0 0 1-3 1l-4-3h-4l-4 3a2 2 0 0 1-3-1l-1-4a4 4 0 0 1 4-4ZM7 10v4m-2-2h4m7 0h.1m3 1h.1',
  card: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18M7 15h4',
  phone: 'M9 2h6a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm2 16h2',
  bag: 'M7 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Zm2 1V6a3 3 0 0 1 6 0v3',
  pie: 'M12 3a9 9 0 1 0 9 9h-9zm3-0.5V9h6.5A9 9 0 0 0 15 2.5Z',
};
export function groupIcon(group: string): string {
  if (group === ALL) return ICONS.all;
  if (/قسط|تقسيط/.test(group)) return ICONS.pie;
  if (/بطاق|كود|أكواد/.test(group)) return ICONS.card;
  if (/اتصال|جوال|شحن رصيد/.test(group)) return ICONS.phone;
  if (/تسوق|تسوّق|متجر|خدمات/.test(group)) return ICONS.bag;
  return ICONS.game;
}

/**
 * App-icon grid of games and cards with filter chips. Every tile is in the server
 * HTML; a chip only hides tiles, so nothing loads when filtering.
 */
export const GamesGrid = memo(function GamesGrid({ data }: GamesGridProps) {
  const manual = useMemo(() => (data.items ?? []).filter((t) => t.image && t.name), [data.items]);
  // No tiles set up: the store's own categories fill the grid.
  const auto = !manual.length;
  const storePath = useStorePath();
  const categories = useQuery({ ...categoryApi.queries.list(), enabled: auto });
  const tiles: Tile[] = useMemo(
    () => (auto ? categoryTiles(categories.data ?? [], storePath) : manual),
    [auto, categories.data, storePath, manual]
  );
  const groups = useMemo(
    () => [...new Set(tiles.map((t) => t.group?.trim()).filter((g): g is string => Boolean(g)))],
    [tiles]
  );
  const [group, setGroup] = useState(ALL);
  if (!tiles.length) return null;
  const firstScreen = (data.position ?? 99) <= 2;

  return (
    <div className={`owg container${data.crop_art === true ? ' owg--crop' : ''}`} id="ow-browse">
      {data.title && <h2 className="ow-heading">{data.title}</h2>}
      {data.show_filters !== false && groups.length > 1 && (
        <div className="owg__chips" role="toolbar" aria-label="تصفية الأقسام">
          {[ALL, ...groups].map((g) => (
            <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)}>
              <i aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d={groupIcon(g)} />
                </svg>
              </i>
              <span>{g === ALL ? 'الكل' : g}</span>
            </button>
          ))}
        </div>
      )}
      <ul className="owg__grid">
        {tiles.map((t, i) => {
          const href = blockLinkUrl(t);
          const hidden = group !== ALL && t.group?.trim() !== group;
          const inner = (
            <>
              <span className="owg__icon">
                {t.image ? (
                  <Image
                    src={t.image}
                    alt=""
                    width={128}
                    height={128}
                    sizes="(min-width: 768px) 128px, 84px"
                    srcSetWidths={[160, 256]}
                    priority={firstScreen && i < 6}
                  />
                ) : (
                  <b className="owg__letter" aria-hidden="true">
                    {t.name?.trim().charAt(0)}
                  </b>
                )}
                {t.badge && <em className="owg__badge">{t.badge}</em>}
              </span>
              <span className="owg__name">{t.name}</span>
            </>
          );
          return (
            <li key={i} hidden={hidden}>
              {href ? (
                <Link to={href} className="owg__tile" preload="intent">
                  {inner}
                </Link>
              ) : (
                <span className="owg__tile">{inner}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
});
