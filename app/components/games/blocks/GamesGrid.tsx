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
  /** Filter key or legacy group label. */
  group?: string;
  badge?: string;
  badge_style?: unknown;
  url?: string;
  url__type?: string;
}

interface GridTab {
  group?: string;
  label?: string;
  icon?: unknown;
}

export interface GamesGridProps {
  data: {
    title?: string;
    show_filters?: boolean;
    /** Show only the artwork of the store's framed category images (grey frame + name band). */
    crop_art?: boolean;
    items?: Tile[];
    grid_source?: unknown;
    all_label?: string;
    tabs?: GridTab[];
    position?: number;
    [key: string]: unknown;
  };
}

function pickerValue(raw: unknown): string | undefined {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (typeof first === 'string') return first;
  if (!first || typeof first !== 'object') return undefined;
  const option = first as { value?: unknown; key?: unknown };
  return typeof option.value === 'string' ? option.value : typeof option.key === 'string' ? option.key : undefined;
}

/* 24px line icons for the filter boxes. */
const ICONS: Record<string, string> = {
  all: 'M3 4.5A1.5 1.5 0 0 1 4.5 3h4A1.5 1.5 0 0 1 10 4.5v4A1.5 1.5 0 0 1 8.5 10h-4A1.5 1.5 0 0 1 3 8.5zM14 4.5A1.5 1.5 0 0 1 15.5 3h4A1.5 1.5 0 0 1 21 4.5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 14 8.5zM3 15.5A1.5 1.5 0 0 1 4.5 14h4a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 8.5 21h-4A1.5 1.5 0 0 1 3 19.5zM14 15.5a1.5 1.5 0 0 1 1.5-1.5h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5z',
  game: 'M6 8h12a4 4 0 0 1 4 4l-1 4a2 2 0 0 1-3 1l-4-3h-4l-4 3a2 2 0 0 1-3-1l-1-4a4 4 0 0 1 4-4ZM7 10v4m-2-2h4m7 0h.1m3 1h.1',
  card: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18M7 15h4',
  phone: 'M9 2h6a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm2 16h2',
  bag: 'M7 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Zm2 1V6a3 3 0 0 1 6 0v3',
  tag: 'M3 5v6l9 9 8-8-9-9H5a2 2 0 0 0-2 2Zm4 2h.01',
  apps: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 17h6m-3-3v6',
  pie: 'M12 3a9 9 0 1 0 9 9h-9zm3-0.5V9h6.5A9 9 0 0 0 15 2.5Z',
};
export function groupIcon(group: string): string {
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
  const source = pickerValue(data.grid_source);
  const auto = source === 'automatic' || (source !== 'curated' && !manual.length);
  const storePath = useStorePath();
  const categories = useQuery({ ...categoryApi.queries.list(), enabled: auto });
  const tiles: Tile[] = useMemo(
    () => (auto ? categoryTiles(categories.data ?? [], storePath, { withImageOnly: true }) : manual),
    [auto, categories.data, storePath, manual]
  );
  const tabs = useMemo(() => {
    const groups = new Set(tiles.map((t) => t.group?.trim()).filter((g): g is string => Boolean(g)));
    const result: { key: string; label: string; path: string }[] = [];
    for (const tab of data.tabs ?? []) {
      const key = tab.group?.trim();
      if (!key || !groups.delete(key)) continue;
      const label = tab.label?.trim() || key;
      const icon = pickerValue(tab.icon);
      const path = icon && Object.hasOwn(ICONS, icon) ? ICONS[icon] : groupIcon(label);
      result.push({ key, label, path });
    }
    for (const key of groups) result.push({ key, label: key, path: groupIcon(key) });
    return result;
  }, [data.tabs, tiles]);
  const [selected, setSelected] = useState<string | null>(null);
  const showFilters = data.show_filters !== false && (tabs.length > 1 || (tabs.length > 0 && !!data.tabs?.length));
  const group = showFilters && tabs.some((t) => t.key === selected) ? selected : null;
  if (!tiles.length) return null;
  const firstScreen = (data.position ?? 99) <= 2;

  return (
    <div className={`owg container${data.crop_art === true ? ' owg--crop' : ''}`} id="ow-browse">
      {data.title && <h2 className="ow-heading">{data.title}</h2>}
      {showFilters && (
        <div className="owg__chips" role="toolbar" aria-label="تصفية الأقسام">
          {[{ key: null, label: data.all_label?.trim() || 'الكل', path: ICONS.all }, ...tabs].map(({ key, label, path }) => (
            <button key={key === null ? 'all' : `group:${key}`} type="button" aria-pressed={group === key} onClick={() => setSelected(key)}>
              <i aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d={path} />
                </svg>
              </i>
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}
      <ul className="owg__grid">
        {tiles.map((t, i) => {
          const href = blockLinkUrl(t);
          const hidden = group !== null && t.group?.trim() !== group;
          const badgeStyle = pickerValue(t.badge_style);
          const badgeClass = badgeStyle === 'ink' || badgeStyle === 'light' ? ` owg__badge--${badgeStyle}` : '';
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
                {t.badge && <em className={`owg__badge${badgeClass}`}>{t.badge}</em>}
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
