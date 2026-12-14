import { categoryNumber, type GroupableCategory, type QuickBuyGroup } from './quickBuyGroups';
import { isRegionSet } from './regions';

/** Known default artwork is not a merchant category image. */
export const categoryImage = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() && !/\/themes\/default\/|\/placeholder\.[^/?]+(?:[?#]|$)/i.test(value)
    ? value : undefined;

/**
 * A catch-all category («جميع المنتجات») holds every product: as a tile it is a blank
 * letter that leads nowhere a game tile doesn't. Left out of the tiles; the store's
 * all-products page stays reachable from its menu.
 */
const CATCH_ALL = new Set(['جميع المنتجات', 'كل المنتجات', 'كافة المنتجات', 'all products']);
export const isCatchAll = (name: string) => CATCH_ALL.has(name.replace(/\s+/g, ' ').toLowerCase());

export interface CategoryTile {
  image?: string;
  name: string;
  /** Numeric category ID, where Salla supplies one. */
  id?: string;
  /** The parent section's name: the grid's filter chips. */
  group?: string;
  badge?: string;
  url: string;
  /** More words a search finds the tile by: its country sections, its other ways to buy. */
  keywords?: string;
}

interface TileSource extends GroupableCategory {
  image?: string | null;
  products_count?: number;
}

export interface CategoryTileOptions {
  /** Leave out a category that has no image of its own (the home grid shows no letter tiles). */
  withImageOnly?: boolean;
  /** A category whose sections are countries (iTunes → سعودي / أمريكي) is one tile. */
  regionParents?: boolean;
}

/**
 * The store's categories as tiles: every leaf category is a tile and its parent's
 * name is its chip. Nothing is guessed from a category's name: no badge, no kind;
 * a badge is the merchant's to write on a tile they pick. Empty sections (when the
 * API says so) and a catch-all «جميع المنتجات» are left out, and with `withImageOnly` so are those without a picture.
 */
export function categoryTiles(
  categories: TileSource[],
  toPath: (url: string) => string = (u) => u,
  options: CategoryTileOptions = {}
): CategoryTile[] {
  const tiles: CategoryTile[] = [];
  const seen = new Set<string>();
  const add = (c: TileSource, group?: string, keywords?: string) => {
    const name = String(c.name ?? '').trim();
    if (!name || !c.url || c.products_count === 0 || isCatchAll(name)) return;
    const id = categoryNumber(c) || undefined;
    const image = categoryImage(c.image);
    if (options.withImageOnly && !image) return;
    const url = toPath(c.url);
    if (seen.has(url)) return;
    seen.add(url);
    tiles.push({ name, url, group, image, ...(id ? { id } : {}), ...(keywords ? { keywords } : {}) });
  };
  const visit = (category: TileSource, group?: string) => {
    const children = category.sub_categories ?? [];
    if (!children.length) {
      add(category, group);
      return;
    }
    if (options.regionParents && isRegionSet(children)) {
      add(category, group, children.map((c) => String(c.name ?? '')).join(' '));
      return;
    }
    const branch = group ?? (String(category.name ?? '').trim() || undefined);
    for (const child of children) visit(child, branch);
  };
  for (const category of categories ?? []) visit(category);
  return tiles;
}

/**
 * The store's categories whose name holds every word the shopper searched for (spelling
 * folded the same way as the quick-browse search), the closest first: a name that
 * starts with the words, then the shorter name. Only the store's own names are read.
 */
export function matchingTiles(
  tiles: CategoryTile[],
  query: string,
  fold: (text: string) => string,
  limit = 6
): CategoryTile[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const q = words.join(' ');
  return tiles
    .map((tile) => ({ tile, name: fold(tile.name), all: fold(`${tile.name} ${tile.keywords ?? ''}`) }))
    .filter(({ all }) => words.every((w) => all.includes(w)))
    .sort((a, b) => Number(b.name.startsWith(q)) - Number(a.name.startsWith(q)) || a.name.length - b.name.length)
    .slice(0, limit)
    .map(({ tile }) => tile);
}

/**
 * One tile per game, as the leading games stores show quick buy: the merchant's buy ways
 * (`buy_ways`) put a game's categories in one group (نشحنها لك / أكواد / تقسيط). The group's
 * first way keeps its tile under the group's name; its other ways and its installment
 * category are its tabs, not tiles of their own. Without buy ways nothing changes.
 */
export function gameTiles(tiles: CategoryTile[], groups: readonly QuickBuyGroup[]): CategoryTile[] {
  const lead = new Map<string, QuickBuyGroup>();
  const folded = new Set<string>();
  for (const group of groups) {
    const [first, ...others] = group.tabs;
    if (!first) continue;
    lead.set(first.id, group);
    for (const tab of others) folded.add(tab.id);
    if (group.installment && group.installment.id !== first.id) folded.add(group.installment.id);
  }
  const byId = new Map(tiles.filter((t) => t.id).map((t) => [t.id as string, t]));
  return tiles.flatMap((tile) => {
    if (tile.id && folded.has(tile.id) && !lead.has(tile.id)) return [];
    const group = tile.id ? lead.get(tile.id) : undefined;
    if (!group) return [tile];
    const ways = [...group.tabs.slice(1), ...(group.installment ? [group.installment] : [])];
    const image = tile.image ?? ways.map((w) => byId.get(w.id)?.image).find(Boolean);
    const keywords = [tile.name, tile.keywords, ...ways.map((w) => byId.get(w.id)?.name ?? w.label)]
      .filter(Boolean)
      .join(' ');
    return [{ ...tile, name: group.name?.trim() || tile.name, image, keywords }];
  });
}
