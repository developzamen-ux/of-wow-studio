import { isRegionSet } from './regions';

/**
 * The store's categories without the ones that have nothing to sell: a card, a tab, a
 * country or a section that opens on an empty page is left out everywhere.
 */

interface Node {
  id?: unknown;
  id_?: unknown;
  url?: unknown;
  sub_categories?: unknown[] | null;
  items?: unknown[] | null;
}

const kids = (c: Node): Node[] => ((c.sub_categories ?? c.items ?? []) as Node[]).filter(Boolean);

/** The numeric id: `id_`, or the one in the link (…/c123), or `id`. */
export function liveId(c: Node): string {
  if (c.id_ != null) return String(c.id_);
  const fromUrl = /\/c(\d+)\/?(?:[?#]|$)/.exec(String(c.url ?? ''))?.[1];
  return fromUrl ?? String(c.id ?? '');
}

/** The ids of the categories with no sections of their own: the ones whose products are checked. */
export function leafIds(categories: readonly Node[] | null | undefined): string[] {
  const ids: string[] = [];
  const walk = (list: readonly Node[]) =>
    list.forEach((c) => {
      const children = kids(c);
      if (children.length) walk(children);
      else if (liveId(c)) ids.push(liveId(c));
    });
  walk(categories ?? []);
  return [...new Set(ids)];
}

/**
 * The parents all of whose sections are empty: these are checked on their own too, since
 * a parent may hold products itself.
 */
export function bareParentIds(categories: readonly Node[] | null | undefined, empty: ReadonlySet<string>): string[] {
  const ids: string[] = [];
  const allEmpty = (c: Node): boolean => {
    const children = kids(c);
    if (!children.length) return empty.has(liveId(c));
    const results = children.map(allEmpty);
    const bare = results.every(Boolean);
    if (bare && liveId(c)) ids.push(liveId(c));
    return bare && empty.has(liveId(c));
  };
  (categories ?? []).forEach(allEmpty);
  return ids;
}

/**
 * The tree without the empty categories, and without a parent that is empty along with
 * all its sections. The rest keeps its order and every other field.
 */
export function pruneEmpty<T extends Node>(categories: readonly T[] | null | undefined, empty: ReadonlySet<string>): T[] {
  if (!categories) return [];
  if (!empty.size) return categories as T[];
  const prune = (list: readonly Node[]): Node[] =>
    list.flatMap((c) => {
      const children = kids(c);
      if (!children.length) return empty.has(liveId(c)) ? [] : [c];
      const left = prune(children);
      // Every section empty: the parent goes only if it has nothing of its own either
      // (أمازون keeps its cards while its «سعودي · أمريكي» are still empty), and then
      // shows as a category without sections.
      if (!left.length) return empty.has(liveId(c)) ? [] : [{ ...c, ...(c.sub_categories ? { sub_categories: [] } : {}), ...(c.items ? { items: [] } : {}) }];
      // A card sold per country keeps all its countries: the game page hides an empty
      // one itself. Pruned here, one country left would read as a part and the game page
      // would jump to «سعودي» alone, without the card's name.
      if (isRegionSet(children as never)) return [c];
      if (left.length === children.length && left.every((k, i) => k === children[i])) return [c];
      return [{ ...c, ...(c.sub_categories ? { sub_categories: left } : {}), ...(c.items ? { items: left } : {}) }];
    });
  return prune(categories) as T[];
}
