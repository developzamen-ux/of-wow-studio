import { categoryNumber, type GroupableCategory } from './quickBuyGroups';

/** Known default artwork is not a merchant category image. */
const categoryImage = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() && !/\/themes\/default\/|\/placeholder\.[^/?]+(?:[?#]|$)/i.test(value)
    ? value : undefined;

export interface CategoryTile {
  image?: string;
  name: string;
  /** Numeric category ID, where Salla supplies one. */
  id?: string;
  /** The parent section's name: the grid's filter chips. */
  group?: string;
  badge?: string;
  url: string;
}

interface TileSource extends GroupableCategory {
  image?: string | null;
  products_count?: number;
}

export interface CategoryTileOptions {
  /** Leave out a category that has no image of its own (the home grid shows no letter tiles). */
  withImageOnly?: boolean;
}

/**
 * The store's categories as tiles: every leaf category is a tile and its parent's
 * name is its chip. Nothing is guessed from a category's name: no badge, no kind;
 * a badge is the merchant's to write on a tile they pick. Empty sections (when the
 * API says so) are left out, and with `withImageOnly` so are those without a picture.
 */
export function categoryTiles(
  categories: TileSource[],
  toPath: (url: string) => string = (u) => u,
  options: CategoryTileOptions = {}
): CategoryTile[] {
  const tiles: CategoryTile[] = [];
  const seen = new Set<string>();
  const add = (c: TileSource, group?: string) => {
    const name = String(c.name ?? '').trim();
    if (!name || !c.url || c.products_count === 0) return;
    const id = categoryNumber(c) || undefined;
    const image = categoryImage(c.image);
    if (options.withImageOnly && !image) return;
    const url = toPath(c.url);
    if (seen.has(url)) return;
    seen.add(url);
    tiles.push({ name, url, group, image, ...(id ? { id } : {}) });
  };
  const visit = (category: TileSource, group?: string) => {
    const children = category.sub_categories ?? [];
    if (!children.length) {
      add(category, group);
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
    .map((tile) => ({ tile, name: fold(tile.name) }))
    .filter(({ name }) => words.every((w) => name.includes(w)))
    .sort((a, b) => Number(b.name.startsWith(q)) - Number(a.name.startsWith(q)) || a.name.length - b.name.length)
    .slice(0, limit)
    .map(({ tile }) => tile);
}
