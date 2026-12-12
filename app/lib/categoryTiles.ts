import { saleRole, type GroupableCategory } from './quickBuyGroups';

export interface CategoryTile {
  image?: string;
  name: string;
  /** The parent section's name: the grid's filter chips. */
  group?: string;
  badge?: string;
  url: string;
}

interface TileSource extends GroupableCategory {
  image?: string | null;
  products_count?: number;
}

const BADGES = { codes: 'أكواد', installment: 'تقسيط' } as const;

/**
 * The store's categories as grid tiles, so a games grid works with nothing set up:
 * every leaf category is a tile, its parent's name is its chip, and a codes or
 * installment section carries that as a badge. Empty sections are left out.
 */
export function categoryTiles(categories: TileSource[], toPath: (url: string) => string = (u) => u): CategoryTile[] {
  const tiles: CategoryTile[] = [];
  const seen = new Set<string>();
  const add = (c: TileSource, group?: string) => {
    const name = String(c.name ?? '').trim();
    if (!name || !c.url || c.products_count === 0) return;
    const url = toPath(c.url);
    if (seen.has(url)) return;
    seen.add(url);
    const role = saleRole(name);
    tiles.push({
      name,
      url,
      group,
      image: c.image || undefined,
      badge: role === 'codes' || role === 'installment' ? BADGES[role] : undefined,
    });
  };
  for (const top of categories ?? []) {
    const children = (top.sub_categories ?? []) as TileSource[];
    if (children.length) {
      const group = String(top.name ?? '').trim() || undefined;
      for (const child of children) add(child, group);
    } else {
      add(top);
    }
  }
  return tiles;
}
