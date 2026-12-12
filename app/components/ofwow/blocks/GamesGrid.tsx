import { memo, useMemo, useState } from 'react';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { blockLinkUrl } from '../../../lib/blockLink';

interface Tile {
  image?: string;
  name?: string;
  /** The filter chip this tile sits under; the chips are the distinct groups, in order. */
  group?: string;
  badge?: string;
  url?: string;
  url__type?: string;
}

export interface OfwowGamesProps {
  data: { title?: string; show_filters?: boolean; items?: Tile[]; position?: number; [key: string]: unknown };
}

const ALL = '__all';

/**
 * App-icon grid of games and cards with filter chips. Every tile is in the server
 * HTML; a chip only hides tiles, so nothing loads when filtering.
 */
export const GamesGrid = memo(function GamesGrid({ data }: OfwowGamesProps) {
  const tiles = useMemo(() => (data.items ?? []).filter((t) => t.image && t.name), [data.items]);
  const groups = useMemo(
    () => [...new Set(tiles.map((t) => t.group?.trim()).filter((g): g is string => Boolean(g)))],
    [tiles]
  );
  const [group, setGroup] = useState(ALL);
  if (!tiles.length) return null;
  const firstScreen = (data.position ?? 99) <= 2;

  return (
    <div className="owg container">
      {data.title && <h2 className="ow-heading">{data.title}</h2>}
      {data.show_filters !== false && groups.length > 1 && (
        <div className="owg__chips" role="toolbar" aria-label="تصفية الأقسام">
          {[ALL, ...groups].map((g) => (
            <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)}>
              {g === ALL ? 'الكل' : g}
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
                <Image
                  src={t.image}
                  alt=""
                  width={128}
                  height={128}
                  sizes="(min-width: 768px) 128px, 84px"
                  srcSetWidths={[160, 256]}
                  priority={firstScreen && i < 6}
                />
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
