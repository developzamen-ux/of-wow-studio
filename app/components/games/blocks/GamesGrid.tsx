import { memo, useMemo, useState, type ReactNode } from 'react';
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
import { readStoreTree } from '../../../lib/categoryTree';

interface Tile {
  /** Shown only under its own chip, not under «الكل». */
  only?: boolean;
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
  all: 'M5.2 3h3.1a2.2 2.2 0 0 1 2.2 2.2v3.1a2.2 2.2 0 0 1-2.2 2.2h-3.1a2.2 2.2 0 0 1-2.2-2.2v-3.1a2.2 2.2 0 0 1 2.2-2.2ZM15.7 3h3.1a2.2 2.2 0 0 1 2.2 2.2v3.1a2.2 2.2 0 0 1-2.2 2.2h-3.1a2.2 2.2 0 0 1-2.2-2.2v-3.1a2.2 2.2 0 0 1 2.2-2.2ZM5.2 13.5h3.1a2.2 2.2 0 0 1 2.2 2.2v3.1a2.2 2.2 0 0 1-2.2 2.2h-3.1a2.2 2.2 0 0 1-2.2-2.2v-3.1a2.2 2.2 0 0 1 2.2-2.2ZM15.7 13.5h3.1a2.2 2.2 0 0 1 2.2 2.2v3.1a2.2 2.2 0 0 1-2.2 2.2h-3.1a2.2 2.2 0 0 1-2.2-2.2v-3.1a2.2 2.2 0 0 1 2.2-2.2Z',
  game: 'M8 6.5h8a5.5 5.5 0 0 1 0 11H8a5.5 5.5 0 0 1 0-11ZM6.5 12h4M8.5 10v4',
  card: 'M7.5 2.5h6.5L19 7.5v12a2 2 0 0 1-2 2H7.5a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2Z',
  phone: 'M8.5 2.5h7a2.5 2.5 0 0 1 2.5 2.5v14a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 6 19V5a2.5 2.5 0 0 1 2.5-2.5ZM10.5 18h3',
  bag: 'M5.5 8h13l-1 11.5a1.8 1.8 0 0 1-1.8 1.5H8.3a1.8 1.8 0 0 1-1.8-1.5ZM9 10V6.5a3 3 0 0 1 6 0V10',
  tag: 'M3 5v6l9 9 8-8-9-9H5a2 2 0 0 0-2 2Zm4 2h.01',
  apps: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 17h6m-3-3v6',
  pie: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18ZM12 3v18M3 12h18',
};

/* The chip icons: a 2px ink line, the identity's accent inside, one part deeper. */
const GOLD = 'var(--az-accent, #FFC72C)';
const ORANGE = 'var(--az-accent-lo, #ED8B00)';
const NAVY = 'var(--az-ink, #201747)';
const ICON_ART: Record<string, ReactNode> = {
  [ICONS.all]: (
    <>
      <rect x="3" y="3" width="7.5" height="7.5" rx="2.2" fill={GOLD} />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="2.2" fill={GOLD} />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="2.2" fill={GOLD} />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2.2" fill={ORANGE} />
    </>
  ),
  [ICONS.game]: (
    <>
      <rect x="2.5" y="6.5" width="19" height="11.5" rx="5.7" fill={GOLD} />
      <path d="M7 12.2h3.6M8.8 10.4V14" />
      <circle cx="15" cy="13.3" r="1.15" fill={NAVY} stroke="none" />
      <circle cx="17.4" cy="11.1" r="1.15" fill={NAVY} stroke="none" />
    </>
  ),
  [ICONS.phone]: (
    <>
      <rect x="6" y="2.5" width="12" height="19" rx="3" />
      <rect x="9" y="7" width="6" height="6" rx="1.5" fill={GOLD} />
      <path d="M10.5 17.5h3" />
    </>
  ),
  [ICONS.card]: (
    <>
      <path d="M7 3h6.5L19 8.5V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <rect x="8.5" y="11.5" width="7" height="6" rx="1.5" fill={GOLD} />
    </>
  ),
  [ICONS.bag]: (
    <>
      <path d="M5.5 8h13l-.9 11.2a2 2 0 0 1-2 1.8H8.4a2 2 0 0 1-2-1.8L5.5 8z" fill={GOLD} />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </>
  ),
  [ICONS.pie]: (
    <>
      <circle cx="12" cy="12" r="9" fill={GOLD} stroke="none" />
      <path d="M12 12V3A9 9 0 0 1 21 12z" fill={ORANGE} stroke="none" />
      <path d="M12 3v18M3 12h18" />
      <circle cx="12" cy="12" r="9" />
    </>
  ),
};

/** A section's one-word name for the phone's chip row («متاجر التطبيقات» → «تطبيقات»), as
    the games stores shorten it so every chip stays on one line. */
const shortSection = (name: string): string =>
  /تقسيط|[اأ]قساط/.test(name) ? 'تقسيط'
    : /تطبيق/.test(name) ? 'تطبيقات'
    : /اتصال/.test(name) ? 'اتصالات'
    : /تسوق/.test(name) ? 'تسوق'
    : /^[اأ]لعاب/.test(name) ? 'ألعاب'
    : name;

/** A section's chip icon from its name, as the games stores draw them. */
const sectionIcon = (name: string): string =>
  /تقسيط|[اأ]قساط|installment/i.test(name) ? ICONS.pie
    : /تطبيق|متجر|متاجر|app|store/i.test(name) ? ICONS.phone
    : /اتصال|جوال|شريح|telecom|mobile/i.test(name) ? ICONS.card
    : /تسوق|خدمات|shop/i.test(name) ? ICONS.bag
    : ICONS.game;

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
  const { t } = useTranslation();
  const { theme } = useTwilight();
  const signature = storeLook(theme?.settings) === 'signature';
  const categories = useQuery({
    ...categoryApi.queries.list(),
    enabled: source !== 'curated' || picked.some((tile) => !tile.image),
  });
  /* A store laid out as the tree (section → game → part): its sections are the chips,
     in the merchant's order, each with the icon its name calls for. Such a store's own
     categories come before cards picked earlier, as on the quick-buy page: a layout saved
     with a few old cards would otherwise hide every other game. «curated» keeps the cards. */
  const treeSections = useMemo(
    () => (source === 'curated' ? undefined : readStoreTree(categories.data)?.sections),
    [source, categories.data]
  );
  const auto = source === 'automatic' || (source !== 'curated' && (!picked.length || !!treeSections));
  const needsArt = !auto && picked.some((tile) => !tile.image);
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
    if (auto && treeSections) return gameList;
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
  }, [auto, treeSections, needsArt, categories.data, picked, gameList, gamesLabel, installmentLabel]);
  const tabs = useMemo(() => {
    const groups = new Set(tiles.flatMap(tileGroups));
    const result: { key: string; label: string; short?: string; path: string; font?: string }[] = [];
    if (auto && treeSections) {
      for (const key of treeSections) result.push({ key, label: key, short: shortSection(key), path: sectionIcon(key) });
      return result;
    }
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
    for (const key of groups) result.push({ key, label: key, path: sectionIcon(key) });
    return result;
  }, [data.tabs, tiles, auto, autoChips, treeSections]);
  const [selected, setSelected] = useState<string | null>(null);
  const showFilters = data.show_filters !== false && (tabs.length > 1 || (tabs.length > 0 && (auto || !!data.tabs?.length)));
  const group = showFilters && tabs.some((t) => t.key === selected) ? selected : null;
  if (!tiles.length) return null;
  const firstScreen = (data.position ?? 99) <= 2;
  const heading = data.title?.trim() || (signature ? t('games.pick_game', 'اختر لعبتك') : '');
  const inView = (tile: Tile) => (group === null ? !tile.only : tileGroups(tile).includes(group));
  const shown = tiles.filter(inView).length;

  return (
    <div className={`owg container${data.crop_art === true ? ' owg--crop' : ''}`} id="ow-browse">
      {!signature && heading && <h2 className="ow-heading">{heading}</h2>}
      {showFilters && (
        <div className="owg__chips" role="toolbar" aria-label={t('games.filter_label', 'تصفية الأقسام')}>
          {[{ key: null, label: data.all_label?.trim() || t('games.all', 'الكل'), path: ICONS.all }, ...tabs].map(({ key, label, short, path, font }: { key: string | null; label: string; short?: string; path: string; font?: string }) => (
            <button key={key === null ? 'all' : `group:${key}`} type="button" aria-pressed={group === key} onClick={() => setSelected(key)}>
              <i aria-hidden="true">
                {font ? (
                  <span className={`owg__font-icon ${font}`} />
                ) : (
                  ICON_ART[path] ? (
                    <svg className="owg__ic-art" viewBox="0 0 24 24">
                      {ICON_ART[path]}
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24">
                      <path d={path} />
                    </svg>
                  )
                )}
              </i>
              {short && short !== label ? (
                <span>
                  <b className="owg__chip-full">{label}</b>
                  <b className="owg__chip-short">{short}</b>
                </span>
              ) : (
                <span>{label}</span>
              )}
            </button>
          ))}
        </div>
      )}
      {/* The signature look puts the heading under the filters. */}
      {signature && heading && (
        <div className="owg__head">
          <h2>{heading}</h2>
        </div>
      )}
      {shown === 0 && <p className="owg__soon">{t('games.chip_soon', 'قريباً')}</p>}
      <ul className="owg__grid">
        {tiles.map((t, i) => {
          const href = blockLinkUrl(t);
          const hidden = !inView(t);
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
