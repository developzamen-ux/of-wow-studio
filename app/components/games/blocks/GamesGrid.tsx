import { memo, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { blockLinkUrl } from '../../../lib/blockLink';
import { categoryArt, linkKey } from '../../../lib/categoryArt';
import { pickerValue } from '../../../lib/pickerValue';
import { sallaIcon } from '../../../lib/sallaIcon';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useGameTiles } from '../../../hooks/useGameTiles';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { storeLook } from '../../../lib/storeLook';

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


/**
 * The filter keys a card belongs to. A card may name several, separated by commas
 * («games, installment»): a game sold both outright and in installments shows once
 * under «الكل» and also under each of its tabs.
 */
export const tileGroups = (tile: { group?: string }): string[] =>
  (tile.group ?? '')
    .split(/[,،]/)
    .map((g) => g.trim())
    .filter(Boolean);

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

/**
 * App-icon grid of games and cards with filter chips. Every tile is in the server
 * HTML; a chip only hides tiles, so nothing loads when filtering.
 */
export const GamesGrid = memo(function GamesGrid({ data }: GamesGridProps) {
  /* A picked card needs a name and a picture, or a link to a category whose own
     picture stands in (the gallery is not always reachable from the editor). */
  const picked = useMemo(
    () => (data.items ?? []).filter((t) => t.name?.trim() && (t.image || linkKey(blockLinkUrl(t)))),
    [data.items]
  );
  const source = pickerValue(data.grid_source);
  const auto = source === 'automatic' || (source !== 'curated' && !picked.length);
  const { t } = useTranslation();
  const { theme } = useTwilight();
  const signature = storeLook(theme?.settings) === 'signature';
  const needsArt = !auto && picked.some((tile) => !tile.image);
  const categories = useQuery({ ...categoryApi.queries.list(), enabled: auto || needsArt });
  /* Automatic: one tile per game, under Abady's chips «ألعاب · تطبيقات · اتصالات · تسوق ·
     تقسيط». A game is under «ألعاب», and «تقسيط» when sold in installments; a category
     outside any game keeps its parent's chip. A chip with nothing under it yet says so. */
  const gameList = useGameTiles(auto ? categories.data : undefined, { withImageOnly: true });
  const installmentLabel = t('games.chip_installment', 'تقسيط');
  const gamesLabel = t('games.chip_games', 'ألعاب');
  const autoChips = useMemo(
    () => [
      { key: gamesLabel, path: ICONS.game },
      { key: t('games.chip_apps', 'تطبيقات'), path: ICONS.phone },
      { key: t('games.chip_telecom', 'اتصالات'), path: ICONS.card },
      { key: t('games.chip_shopping', 'تسوق'), path: ICONS.bag },
      { key: installmentLabel, path: ICONS.pie },
    ],
    [t, gamesLabel, installmentLabel]
  );
  const tiles: Tile[] = useMemo(() => {
    if (auto)
      return gameList.map((tile) =>
        tile.sells
          ? { ...tile, group: [gamesLabel, tile.sells.installment && installmentLabel].filter(Boolean).join(',') }
          : tile
      );
    if (!needsArt) return picked;
    const art = categoryArt(categories.data);
    return picked
      .map((tile) => (tile.image ? tile : { ...tile, image: art.get(linkKey(blockLinkUrl(tile)) ?? '') }))
      .filter((tile) => tile.image);
  }, [auto, needsArt, categories.data, picked, gameList, gamesLabel, installmentLabel]);
  const tabs = useMemo(() => {
    const groups = new Set(tiles.flatMap(tileGroups));
    const result: { key: string; label: string; path: string; font?: string }[] = [];
    if (auto) {
      for (const chip of autoChips) {
        groups.delete(chip.key);
        result.push({ key: chip.key, label: chip.key, path: chip.path });
      }
      const installment = result.pop();
      for (const key of groups) result.push({ key, label: key, path: ICONS.game });
      if (installment) result.push(installment);
      return result;
    }
    for (const tab of data.tabs ?? []) {
      const key = tab.group?.trim();
      if (!key || !groups.delete(key)) continue;
      const label = tab.label?.trim() || key;
      const icon = pickerValue(tab.icon);
      const path = icon && Object.hasOwn(ICONS, icon) ? ICONS[icon] : ICONS.game;
      result.push({ key, label, path, font: sallaIcon(tab.icon) });
    }
    for (const key of groups) result.push({ key, label: key, path: ICONS.game });
    return result;
  }, [data.tabs, tiles, auto, autoChips]);
  const [selected, setSelected] = useState<string | null>(null);
  const showFilters = data.show_filters !== false && (tabs.length > 1 || (tabs.length > 0 && (auto || !!data.tabs?.length)));
  const group = showFilters && tabs.some((t) => t.key === selected) ? selected : null;
  if (!tiles.length) return null;
  const firstScreen = (data.position ?? 99) <= 2;
  const heading = data.title?.trim() || (signature ? t('games.pick_game', 'اختر لعبتك') : '');
  const shown = group === null ? tiles.length : tiles.filter((tile) => tileGroups(tile).includes(group)).length;

  return (
    <div className={`owg container${data.crop_art === true ? ' owg--crop' : ''}`} id="ow-browse">
      {!signature && heading && <h2 className="ow-heading">{heading}</h2>}
      {showFilters && (
        <div className="owg__chips" role="toolbar" aria-label={t('games.filter_label', 'تصفية الأقسام')}>
          {[{ key: null, label: data.all_label?.trim() || t('games.all', 'الكل'), path: ICONS.all }, ...tabs].map(({ key, label, path, font }: { key: string | null; label: string; path: string; font?: string }) => (
            <button key={key === null ? 'all' : `group:${key}`} type="button" aria-pressed={group === key} onClick={() => setSelected(key)}>
              <i aria-hidden="true">
                {font ? (
                  <span className={`owg__font-icon ${font}`} />
                ) : (
                  <svg viewBox="0 0 24 24">
                    <path d={path} />
                  </svg>
                )}
              </i>
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}
      {/* The signature look puts the heading under the filters, with how many sections show. */}
      {signature && heading && (
        <div className="owg__head">
          <h2>{heading}</h2>
          <span>{t('games.sections_count', ':count قسم').replace(':count', String(shown))}</span>
        </div>
      )}
      {shown === 0 && <p className="owg__soon">{t('games.chip_soon', 'قريباً')}</p>}
      <ul className="owg__grid">
        {tiles.map((t, i) => {
          const href = blockLinkUrl(t);
          const hidden = group !== null && !tileGroups(t).includes(group);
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
      {signature && (
        <ul className="owg__trust">
          <li>
            <i aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg></i>
            <b>{t('games.trust_pay', 'دفع آمن')}</b>
            <span>{t('games.trust_pay_sub', 'عبر سلة')}</span>
          </li>
          <li>
            <i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M13 3 5 14h6l-1 7 8-11h-6Z" /></svg></i>
            <b>{t('games.trust_auto', 'تنفيذ تلقائي')}</b>
            <span>{t('games.trust_auto_sub', 'بعد الدفع')}</span>
          </li>
          <li>
            <i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 13v-1a8 8 0 0 1 16 0v1" /><rect x="3" y="13" width="4" height="6" rx="1.5" /><rect x="17" y="13" width="4" height="6" rx="1.5" /></svg></i>
            <b>{t('games.trust_support', 'دعم واتساب')}</b>
            <span>{t('games.trust_support_sub', 'نرد عليك')}</span>
          </li>
        </ul>
      )}
    </div>
  );
});
