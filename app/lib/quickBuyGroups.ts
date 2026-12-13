import { localText } from './localText';

/**
 * Categories that sell the same thing in different ways, so a quick-buy page can show
 * tabs between them ("نشحنها لك" / "أكواد") and a cash / installment switch.
 *
 * The merchant sets them in the theme setting `buy_ways`: each row is one category of
 * their store, a group name shared by the rows of the same game, an optional tab label,
 * and whether the row is the group's installment category. Nothing is read from names.
 */
export interface QuickBuyTab {
  id: string;
  label: string;
  url: string;
}

/** What the merchant says about one category of `buy_ways`, beyond its tab. */
export interface BuyWay {
  /** "code" or "direct"; "auto" or unset leaves it to Salla's data. */
  fulfilment?: 'code' | 'direct';
  /** The merchant's own delivery promise, in the shopper's language. Never made up. */
  note?: string;
  /** The merchant's name for this way to buy (its tab), in the shopper's language. */
  label?: string;
}

export interface QuickBuyGroup {
  /** The merchant's group name (the game): the quick-browse tile's name. */
  name?: string;
  /** Ways to buy, shown as tabs, in the merchant's order. One tab or none: no tab bar. */
  tabs: QuickBuyTab[];
  /** The category that sells the same thing in installments. */
  installment?: QuickBuyTab;
}

export interface GroupableCategory {
  id?: unknown;
  id_?: unknown;
  name?: string | null;
  url?: string | null;
  image?: string | null;
  sub_categories?: GroupableCategory[] | null;
}

/** Folds the spellings shoppers mix up (أ/ا, ة/ه, ى/ي) so a search finds either. */
export const searchKey = (s: string) =>
  s
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/** The numeric id Salla puts in a category link (…/c123); the API's `id` may be hashed. */
export const categoryNumber = (c: GroupableCategory) =>
  c.id_ != null ? String(c.id_) : (/\/c(\d+)\/?(?:[?#]|$)/.exec(String(c.url ?? ''))?.[1] ?? '');

/**
 * The ids a category picker saved: a single id, a list, `{ value }`, `{ id }`, or a
 * whole category object (the dashboard and the local editor differ).
 */
export function pickedCategoryIds(raw: unknown): string[] {
  const list = Array.isArray(raw) ? raw : raw == null || raw === '' ? [] : [raw];
  const ids: string[] = [];
  for (const v of list) {
    if (typeof v === 'string' || typeof v === 'number') {
      if (String(v).trim()) ids.push(String(v).trim());
    } else if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>;
      for (const key of ['id_', 'value', 'id'] as const) {
        if (o[key] != null && o[key] !== '') ids.push(String(o[key]));
      }
      const fromUrl = /\/c(\d+)\/?(?:[?#]|$)/.exec(String(o.url ?? ''))?.[1];
      if (fromUrl) ids.push(fromUrl);
    }
  }
  return ids;
}

/** Every category of the store (sub-categories too), findable by its numeric or API id. */
export function categoryIndex(categories: GroupableCategory[] | null | undefined) {
  const byId = new Map<string, GroupableCategory>();
  const walk = (list: GroupableCategory[] | null | undefined) => {
    for (const c of list ?? []) {
      const n = categoryNumber(c);
      if (n && !byId.has(n)) byId.set(n, c);
      if (c.id != null && !byId.has(String(c.id))) byId.set(String(c.id), c);
      walk(c.sub_categories);
    }
  };
  walk(categories);
  return byId;
}

/** A collection row's field, saved as `group` or with its collection prefix (`buy_ways.group`). */
const field = (row: Record<string, unknown>, name: string) => row[name] ?? row[`buy_ways.${name}`];

const fulfilmentValue = (raw: unknown): BuyWay['fulfilment'] => {
  const v = Array.isArray(raw) ? raw[0] : raw;
  const value = typeof v === 'string' ? v : (v as { value?: unknown } | null)?.value;
  return value === 'code' || value === 'direct' ? value : undefined;
};

/**
 * The merchant's settings for one category (its first `buy_ways` row), whether or not
 * the row is part of a group with tabs.
 */
export function buyWayFor(
  categories: GroupableCategory[],
  ways: unknown,
  categoryIds: (string | undefined)[],
  locale?: string
): BuyWay {
  if (!Array.isArray(ways)) return {};
  const index = categoryIndex(categories);
  const mine = new Set(categoryIds.filter((id): id is string => !!id));
  for (const row of ways) {
    if (!row || typeof row !== 'object') continue;
    const r = row as Record<string, unknown>;
    const picked = pickedCategoryIds(field(r, 'category'));
    const category = picked.map((id) => index.get(id)).find(Boolean);
    const ids = [...picked, ...(category ? [categoryNumber(category), String(category.id ?? '')] : [])];
    if (!ids.some((id) => mine.has(id))) continue;
    return {
      fulfilment: fulfilmentValue(field(r, 'fulfilment')),
      note: localText(field(r, 'note'), locale) || undefined,
      label: localText(field(r, 'label'), locale) || undefined,
    };
  }
  return {};
}

/** The groups the merchant set in `buy_ways`, resolved against the store's categories. */
export function buildQuickBuyGroups(
  categories: GroupableCategory[],
  ways: unknown,
  toPath: (url: string) => string = (u) => u,
  locale?: string
): QuickBuyGroup[] {
  if (!Array.isArray(ways) || !ways.length) return [];
  const index = categoryIndex(categories);
  const byGroup = new Map<string, QuickBuyGroup>();
  for (const row of ways) {
    if (!row || typeof row !== 'object') continue;
    const r = row as Record<string, unknown>;
    const key = String(field(r, 'group') ?? '').trim();
    const category = pickedCategoryIds(field(r, 'category'))
      .map((id) => index.get(id))
      .find(Boolean);
    if (!key || !category?.url) continue;
    const id = categoryNumber(category);
    if (!id) continue;
    const tab: QuickBuyTab = {
      id,
      label: localText(field(r, 'label'), locale) || String(category.name ?? '').trim(),
      url: toPath(category.url),
    };
    const group = byGroup.get(key) ?? { name: key, tabs: [] };
    const isInstallment = field(r, 'installment') === true;
    if (isInstallment) group.installment ??= tab;
    else if (!group.tabs.some((t) => t.id === id)) group.tabs.push(tab);
    byGroup.set(key, group);
  }
  return [...byGroup.values()].filter((g) => g.tabs.length > 0 && (g.tabs.length > 1 || g.installment));
}

/** The group a category belongs to (as a tab or as its installment page), if any. */
export function quickBuyGroup(groups: QuickBuyGroup[], categoryId: unknown): QuickBuyGroup | undefined {
  const id = String(categoryId ?? '');
  if (!id) return undefined;
  return groups.find((g) => g.installment?.id === id || g.tabs.some((t) => t.id === id));
}

/**
 * The group without the ways whose category has no products right now, so the shopper
 * never opens an empty page. The page being shown always stays; a way not checked yet
 * stays too (it is there in nearly every store, and hiding it first would make the bar jump).
 */
export function withoutEmptyWays(
  group: QuickBuyGroup | undefined,
  currentId: string,
  empty: ReadonlySet<string>
): QuickBuyGroup | undefined {
  if (!group || !empty.size) return group;
  const keep = (tab: QuickBuyTab) => tab.id === currentId || !empty.has(tab.id);
  return {
    ...group,
    tabs: group.tabs.filter(keep),
    installment: group.installment && keep(group.installment) ? group.installment : undefined,
  };
}
