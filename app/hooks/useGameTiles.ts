import { useMemo } from 'react';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { categoryTiles, foldGameSections, gameTiles, treeTiles, type CategoryTile, type CategoryTileOptions } from '../lib/categoryTiles';
import { readStoreTree } from '../lib/categoryTree';
import { buildQuickBuyGroups, type GroupableCategory } from '../lib/quickBuyGroups';
import { useStorePath } from './useStorePath';
import { useCategoryChecks } from './useEmptyWays';

/**
 * The store's categories as quick-browse tiles, as the leading games stores show them:
 * a category sold per country is one tile (setting `region_step`), and a game's ways to
 * buy from the merchant's `buy_ways` are one tile (setting `quick_browse_by_game`).
 * Both are on unless the merchant turns them off. By game, a game's parts («بدلات ·
 * سيارات») are sections inside its one tile.
 */
export function useGameTiles(
  categories: GroupableCategory[] | undefined,
  options: Pick<CategoryTileOptions, 'withImageOnly'> = {}
): CategoryTile[] {
  const { theme } = useTwilight();
  const { locale, t } = useTranslation();
  const installmentBadge = t('games.chip_installment', 'تقسيط');
  const storePath = useStorePath();
  const settings = theme?.settings as Record<string, unknown> | undefined;
  const byRegion = settings?.region_step !== false;
  const byGame = settings?.quick_browse_by_game !== false;
  const ways = settings?.buy_ways;
  const withImageOnly = options.withImageOnly === true;
  const tiles = useMemo(() => {
    const list = categories ?? [];
    // A store laid out as the tree: its games are the tiles, its sections the chips.
    const tree = readStoreTree(list, storePath);
    if (tree) {
      const tiles = treeTiles(tree, installmentBadge);
      return withImageOnly ? tiles.filter((t) => t.image) : tiles;
    }
    const tiles = categoryTiles(list, storePath, { regionParents: byRegion });
    if (!byGame) return withImageOnly ? tiles.filter((t) => t.image) : tiles;
    const games = foldGameSections(gameTiles(tiles, buildQuickBuyGroups(list, ways, storePath, locale)), list);
    return withImageOnly ? games.filter((t) => t.image) : games;
  }, [categories, storePath, byRegion, byGame, ways, locale, withImageOnly, installmentBadge]);
  // A game's installment tile («ايتونز تقسيط») leads nowhere while its category has no
  // products: left out once the check says so (the game page hides that switch too).
  const installmentIds = useMemo(() => tiles.filter((t) => t.only && t.id).map((t) => t.id as string), [tiles]);
  const { empty } = useCategoryChecks(installmentIds);
  return useMemo(
    () => (empty.size ? tiles.filter((t) => !(t.only && t.id && empty.has(t.id))) : tiles),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tiles, [...empty].join()]
  );
}
