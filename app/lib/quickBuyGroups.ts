import { localText } from './localText';

/**
 * Categories that sell the same thing in different ways, so a quick-buy page can show
 * tabs between them ("نشحنها لك" / "أكواد") and a cash / installment switch.
 *
 * The merchant sets them in the theme setting `buy_ways`: each row is one category of
 * their store, a group name shared by the rows of the same game, an optional tab label,
 * and whether the row is the group's installment category. With nothing set, the
 * store's own category names group them (`autoQuickBuyGroups`): «ببجي نشحنها لك»,
 * «اكواد ببجي» and «ببجي - تقسيط» are one game, as stores of this kind name them.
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
  /**
   * Installments per way, by the way's tab id, when each way has its own
   * («يلا لودو - نشحنها لك - تقسيط» beside «يلا لودو - اشحنها بنفسك - تقسيط»).
   * Unset: `installment` pairs with the first tab, as the merchant's groups do.
   */
  installments?: Record<string, QuickBuyTab>;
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
  const index = categoryIndex(categories);
  const byName = () => {
    const own = categoryIds.map((id) => (id ? index.get(id) : undefined)).find(Boolean);
    return own && !hasWayRows(ways, index) ? autoBuyWay(String(own.name ?? '')) : {};
  };
  if (!Array.isArray(ways)) return byName();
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
  return byName();
}

/** The groups the merchant set in `buy_ways`, resolved against the store's categories. */
export function buildQuickBuyGroups(
  categories: GroupableCategory[],
  ways: unknown,
  toPath: (url: string) => string = (u) => u,
  locale?: string
): QuickBuyGroup[] {
  const index = categoryIndex(categories);
  if (!Array.isArray(ways) || !hasWayRows(ways, index)) return autoQuickBuyGroups(categories, toPath);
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
  return groups.find(
    (g) =>
      g.installment?.id === id ||
      g.tabs.some((t) => t.id === id) ||
      Object.values(g.installments ?? {}).some((t) => t.id === id)
  );
}

/** The installment page paired with a way (tab) of the group, if it has one. */
export function installmentFor(group: QuickBuyGroup | undefined, tabId: string | undefined): QuickBuyTab | undefined {
  if (!group || !tabId) return undefined;
  if (group.installments) return group.installments[tabId];
  return tabId === group.tabs[0]?.id ? group.installment : undefined;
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
  const installments = group.installments
    ? Object.fromEntries(Object.entries(group.installments).filter(([, tab]) => keep(tab)))
    : undefined;
  return {
    ...group,
    tabs: group.tabs.filter(keep),
    installment: group.installment && keep(group.installment) ? group.installment : undefined,
    ...(installments ? { installments } : {}),
  };
}

/**
 * Whether the merchant's `buy_ways` speak for this store: one row whose category is
 * here and the names are not read. Rows pointing only at categories that are gone (or
 * copied from another store) count as none.
 */
const hasWayRows = (ways: unknown, index: Map<string, GroupableCategory>) =>
  Array.isArray(ways) &&
  ways.some(
    (row) =>
      !!row &&
      typeof row === 'object' &&
      pickedCategoryIds(field(row as Record<string, unknown>, 'category')).some((id) => index.has(id))
  );

type WayKind = 'direct' | 'code' | 'plain';

const INSTALLMENT = /(?:^|[\s\-–—|/])(?:تقسيط|بالتقسيط)(?=$|[\s\-–—|/])/;
const DIRECT = /نشحنها\s*لك|نشحن\s*لك|شحن\s*مباشر/;
const SELF = /اشحنها\s*بنفسك/;
const CODES = /(?:^|\s)(?:ا|أ)كواد(?=$|\s)|(?:^|\s)pins?(?=$|\s)/i;

/**
 * What a category's own name says about how it sells: the way (top-up by ID, codes,
 * or plain), whether it is the installment page, and the game it is for, with those
 * words, Latin aliases («Sawa Play», «Pubg Pins») and a leading «شحن» or «لعبة» left out.
 */
export function readCategoryName(name: string): { game: string; kind: WayKind; installment: boolean } {
  const installment = INSTALLMENT.test(name);
  const kind: WayKind = DIRECT.test(name) ? 'direct' : SELF.test(name) || CODES.test(name) ? 'code' : 'plain';
  const game = searchKey(
    name
      .replace(new RegExp(INSTALLMENT.source, 'g'), ' ')
      .replace(new RegExp(DIRECT.source, 'g'), ' ')
      .replace(new RegExp(SELF.source, 'g'), ' ')
      .replace(new RegExp(CODES.source, 'gi'), ' ')
      .replace(/[A-Za-z][A-Za-z0-9 .'&+]*/g, ' ')
  )
    .replace(/^(?:شحن|لعبه)\s+/, '')
    .trim();
  return { game, kind, installment };
}

/** The tab label a way gets when the merchant named none. */
const KIND_LABEL: Record<WayKind, string> = { direct: 'نشحنها لك', code: 'أكواد', plain: 'شحن' };
const KIND_ORDER: Record<WayKind, number> = { direct: 0, code: 1, plain: 2 };

/** A way's tab label and delivery line read from its category name (no `buy_ways`). */
export function autoBuyWay(name: string): BuyWay {
  const { kind, installment } = readCategoryName(name);
  if (installment) return { note: 'ادفعها على دفعات.', label: 'تقسيط' };
  if (kind === 'direct') return { fulfilment: 'direct', note: 'عطنا الآيدي ونشحنها لحسابك.', label: KIND_LABEL.direct };
  if (kind === 'code') {
    return { fulfilment: 'code', note: 'كود تشحنه بنفسك أو تهديه.', label: SELF.test(name) ? 'اشحنها بنفسك' : KIND_LABEL.code };
  }
  return {};
}

/**
 * The store's categories grouped by game from their names alone, for a store that set
 * no `buy_ways`. Only categories without sub-categories count (a parent lists its
 * sections). A game gets a group when it sells in two ways or more, or has an
 * installment page: each way is a tab, and each installment page pairs with the way
 * it names («يلا لودو - اشحنها بنفسك - تقسيط» with «يلا لودو - اشحنها بنفسك»), or with
 * the first way when it names none.
 */
export function autoQuickBuyGroups(
  categories: GroupableCategory[],
  toPath: (url: string) => string = (u) => u
): QuickBuyGroup[] {
  type Entry = { tab: QuickBuyTab; kind: WayKind; installment: boolean; order: number };
  const games = new Map<string, Entry[]>();
  let order = 0;
  const walk = (list: GroupableCategory[] | null | undefined) => {
    for (const c of list ?? []) {
      if (c.sub_categories?.length) {
        walk(c.sub_categories);
        continue;
      }
      const name = String(c.name ?? '').trim();
      const id = categoryNumber(c);
      if (!name || !id || !c.url) continue;
      const read = readCategoryName(name);
      if (!read.game) continue;
      const entries = games.get(read.game) ?? [];
      const label = read.installment ? 'تقسيط' : autoBuyWay(name).label ?? KIND_LABEL[read.kind];
      entries.push({ tab: { id, label, url: toPath(c.url) }, kind: read.kind, installment: read.installment, order: order++ });
      games.set(read.game, entries);
    }
  };
  walk(categories);

  const groups: QuickBuyGroup[] = [];
  for (const [game, entries] of games) {
    const ways = entries
      .filter((e) => !e.installment)
      .sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.order - b.order);
    // Two pages of the same way would be two tabs with one name: not a game we can read.
    if (!ways.length || new Set(ways.map((w) => w.tab.label)).size !== ways.length) continue;
    const installments: Record<string, QuickBuyTab> = {};
    for (const e of entries.filter((x) => x.installment)) {
      const way = ways.find((w) => w.kind === e.kind) ?? ways[0];
      if (!installments[way.tab.id]) installments[way.tab.id] = e.tab;
    }
    if (ways.length < 2 && !Object.keys(installments).length) continue;
    const tabs = ways.map((w) => w.tab);
    groups.push({ name: game, tabs, installment: installments[tabs[0].id] ?? Object.values(installments)[0], installments });
  }
  return groups;
}
