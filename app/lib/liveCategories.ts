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
 * The tree without the empty categories, and without a parent all of whose sections are
 * empty. The rest keeps its order and every other field.
 */
export function pruneEmpty<T extends Node>(categories: readonly T[] | null | undefined, empty: ReadonlySet<string>): T[] {
  if (!categories) return [];
  if (!empty.size) return categories as T[];
  const prune = (list: readonly Node[]): Node[] =>
    list.flatMap((c) => {
      const children = kids(c);
      if (!children.length) return empty.has(liveId(c)) ? [] : [c];
      const left = prune(children);
      if (!left.length) return [];
      if (left.length === children.length && left.every((k, i) => k === children[i])) return [c];
      return [{ ...c, ...(c.sub_categories ? { sub_categories: left } : {}), ...(c.items ? { items: left } : {}) }];
    });
  return prune(categories) as T[];
}
