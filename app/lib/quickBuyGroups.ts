import { localText } from './localText';
import { readStoreTree, treeGameSections, treeQuickBuyGroups } from './categoryTree';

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
/** Product types sold as a top-up / code / service: the ones the quick-buy view is for. */
export const QUICK_TYPES = new Set(['digital', 'codes', 'service']);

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

/**
 * The store's quick-buy groups: from its category tree when the store is laid out as
 * one (`readStoreTree`), else the groups the merchant set in `buy_ways`, else the
 * category names (`autoQuickBuyGroups`).
 */
export function buildQuickBuyGroups(
  categories: GroupableCategory[],
  ways: unknown,
  toPath: (url: string) => string = (u) => u,
  locale?: string
): QuickBuyGroup[] {
  // A store laid out as the tree (section → game → part) says it all itself.
  const tree = readStoreTree(categories, toPath);
  if (tree) return treeQuickBuyGroups(tree);
  const index = categoryIndex(categories);
  if (!Array.isArray(ways) || !hasWayRows(ways, index)) return autoQuickBuyGroups(categories, toPath);
  const byGroup = new Map<string, QuickBuyGroup>();
  // Every installment row of a group, with its category's name, to pair with its way.
  const installmentRows = new Map<string, Array<{ tab: QuickBuyTab; name: string }>>();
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
    if (isInstallment) {
      group.installment ??= tab;
      const rows = installmentRows.get(key) ?? [];
      if (!rows.some((r) => r.tab.id === id)) rows.push({ tab, name: String(category.name ?? '') });
      installmentRows.set(key, rows);
    } else if (!group.tabs.some((t) => t.id === id)) group.tabs.push(tab);
    byGroup.set(key, group);
  }
  // A game with an installment per way («ماس - تقسيط», «ذهب - تقسيط»): each goes with the
  // way whose label or category name it carries. One installment keeps the single pairing.
  for (const [key, rows] of installmentRows) {
    const group = byGroup.get(key);
    if (!group || rows.length < 2) continue;
    const names = new Map(group.tabs.map((t) => [t.id, String(index.get(t.id)?.name ?? '')]));
    const installments: Record<string, QuickBuyTab> = {};
    for (const { tab, name } of rows) {
      const way = group.tabs.find((t) => {
        const label = t.label.trim();
        const wayName = (names.get(t.id) ?? '').trim();
        return (!!label && (tab.label.includes(label) || name.includes(label))) || (!!wayName && name.includes(wayName));
      });
      if (way && !installments[way.id]) installments[way.id] = tab;
    }
    if (Object.keys(installments).length > 1) {
      group.installments = installments;
      group.installment = installments[group.tabs[0].id] ?? group.installment;
    }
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

/** Whether a way hands over a code to redeem, read from its tab («أكواد»); any other charges the account. */
export const isCodesWay = (tab: QuickBuyTab) => /كود|اكواد|أكواد|code/i.test(tab.label);

/** The way a group's single installment page sells: the top-up, not its codes. */
const splitWay = (group: QuickBuyGroup | undefined) => group?.tabs.find((tab) => !isCodesWay(tab)) ?? group?.tabs[0];

/**
 * The cash page and the installment page of the way a page sells in, and whether the
 * page is the installment one. The way is the tab the page is, or the one whose
 * installment page it is. A top-up's installment is not offered on its codes page:
 * paying in parts there would quietly turn a code into a top-up.
 */
export function payPair(group: QuickBuyGroup | undefined, currentId: string) {
  const wayTab =
    group?.tabs.find((tab) => tab.id === currentId) ??
    group?.tabs.find((tab) => group.installments?.[tab.id]?.id === currentId) ??
    splitWay(group);
  const codesOnly = !!wayTab && isCodesWay(wayTab) && wayTab.id !== splitWay(group)?.id;
  const installment = group?.installments ? installmentFor(group, wayTab?.id) : codesOnly ? undefined : group?.installment;
  return { cash: wayTab, installment, onInstallment: !!installment && installment.id === currentId };
}

/** The installment page paired with a way (tab) of the group, if it has one. */
export function installmentFor(group: QuickBuyGroup | undefined, tabId: string | undefined): QuickBuyTab | undefined {
  if (!group || !tabId) return undefined;
  if (group.installments) return group.installments[tabId];
  return tabId === splitWay(group)?.id ? group.installment : undefined;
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

const INSTALLMENT = /(?:^|[\s\-–—|/])(?:تقسيط|بالتقسيط|[اأ]قساط)(?=$|[\s\-–—|/])/;
const DIRECT = /نشحنها\s*لك|نشحن\s*لك|شحن\s*مباشر/;
const SELF = /اشحنها\s*بنفسك/;
const CODES = /(?:^|\s)(?:ا|أ)كواد(?=$|\s)|(?:^|\s)pins?(?=$|\s)/i;
/** «كاش»: the full-price twin of an installment page; it says nothing else. */
const CASH = /(?:^|[\s\-–—|/])(?:كاش|نقدا|نقدًا)(?=$|[\s\-–—|/])/;
/** Units a game sells in, when the store splits them into categories («يلا لودو - ذهب»). */
const UNITS: Array<[RegExp, string]> = [
  [/(?:^|[\s\-–—|/])(?:ال)?[اأإ]?ل?ماس(?:ه|ة|ات)?(?=$|[\s\-–—|/])/, 'ماس'],
  [/(?:^|[\s\-–—|/])(?:ال)?ذهب(?=$|[\s\-–—|/])/, 'ذهب'],
];
/** Short names stores use for a game, folded to the name the others use. */
const GAME_ALIASES: Record<string, string> = { لودو: 'يلا لودو' };

export interface CategoryNameReading {
  game: string;
  kind: WayKind;
  installment: boolean;
  /** «ماس» or «ذهب» when the category holds one unit of the game. */
  unit?: string;
}

/**
 * What a category's own name says about how it sells: the way (top-up by ID, codes,
 * or plain), whether it is the installment page, the unit it holds, and the game it is
 * for, with those words, «كاش», Latin aliases («Sawa Play», «Pubg Pins») and a
 * leading «شحن» or «لعبة» left out.
 */
export function readCategoryName(name: string): CategoryNameReading {
  const installment = INSTALLMENT.test(name);
  const kind: WayKind = DIRECT.test(name) ? 'direct' : SELF.test(name) || CODES.test(name) ? 'code' : 'plain';
  let rest = name
    .replace(new RegExp(INSTALLMENT.source, 'g'), ' ')
    .replace(new RegExp(DIRECT.source, 'g'), ' ')
    .replace(new RegExp(SELF.source, 'g'), ' ')
    .replace(new RegExp(CODES.source, 'gi'), ' ')
    .replace(new RegExp(CASH.source, 'g'), ' ')
    .replace(/[A-Za-z][A-Za-z0-9 .'&+]*/g, ' ');
  let unit: string | undefined;
  for (const [re, label] of UNITS) {
    const without = rest.replace(new RegExp(re.source, 'g'), ' ');
    if (without !== rest && searchKey(without)) {
      unit = label;
      rest = without;
      break;
    }
  }
  let game = searchKey(rest).replace(/^(?:شحن|لعبه)\s+/, '').trim();
  game = GAME_ALIASES[game] ?? game;
  return unit ? { game, kind, installment, unit } : { game, kind, installment };
}

/** The tab label a way gets when the merchant named none. */
const KIND_LABEL: Record<WayKind, string> = { direct: 'نشحنها لك', code: 'أكواد', plain: 'شحن' };
const KIND_ORDER: Record<WayKind, number> = { direct: 0, code: 1, plain: 2 };
const UNIT_ORDER = ['ماس', 'ذهب'];

/** A way's tab label and delivery line read from its category name (no `buy_ways`). */
export function autoBuyWay(name: string): BuyWay {
  const { kind, installment, unit } = readCategoryName(name);
  if (installment) return { note: 'ادفعها على دفعات.', label: 'تقسيط' };
  if (kind === 'direct') return { fulfilment: 'direct', note: 'عطنا الآيدي ونشحنها لحسابك.', label: KIND_LABEL.direct };
  if (kind === 'code') {
    return { fulfilment: 'code', note: 'كود تشحنه بنفسك أو تهديه.', label: SELF.test(name) ? 'اشحنها بنفسك' : KIND_LABEL.code };
  }
  return unit ? { label: unit } : {};
}

/** «شدات ببجي» → «ببجي»: the currency word a store may or may not put in a game's name. */
const CURRENCY = /^(?:شدات|شده)\s+/;

/**
 * The store's categories grouped by game from their names alone, for a store that set
 * no `buy_ways`. Only categories without sub-categories count (a parent lists its
 * sections). A game gets a group when it sells in two ways or more, or has an
 * installment page. Ways differ by how they deliver («نشحنها لك | أكواد») or by the
 * unit they hold («ماس | ذهب»); the tab says whichever differs. Each installment page
 * pairs with the way of its unit and kind («يلا لودو - ذهب - تقسيط» with «يلا لودو -
 * ذهب»), or with the first way. An installment page whose cash twin drops the currency
 * word («تقسيط شدات ببجي» beside «نشحنها لك ببجي») joins it.
 */
export function autoQuickBuyGroups(
  categories: GroupableCategory[],
  toPath: (url: string) => string = (u) => u
): QuickBuyGroup[] {
  type Entry = { tab: QuickBuyTab; kind: WayKind; installment: boolean; unit?: string; order: number };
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
      entries.push({ tab: { id, label, url: toPath(c.url) }, kind: read.kind, installment: read.installment, unit: read.unit, order: order++ });
      games.set(read.game, entries);
    }
  };
  walk(categories);

  // Installment pages alone under a name with the currency word join the game without it.
  for (const [game, entries] of [...games]) {
    if (entries.some((e) => !e.installment) || !CURRENCY.test(game)) continue;
    const bare = games.get(game.replace(CURRENCY, ''));
    if (!bare?.some((e) => !e.installment)) continue;
    bare.push(...entries);
    games.delete(game);
  }

  const groups: QuickBuyGroup[] = [];
  for (const [game, entries] of games) {
    const ways = entries
      .filter((e) => !e.installment)
      .sort(
        (a, b) =>
          KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
          UNIT_ORDER.indexOf(a.unit ?? '') - UNIT_ORDER.indexOf(b.unit ?? '') ||
          a.order - b.order
      );
    if (!ways.length) continue;
    // One way without a unit beside one with: it holds the other unit («يلا لودو» of
    // gold beside «لودو ألماس»).
    const known = new Set(ways.map((w) => w.unit).filter(Boolean));
    const unitless = ways.filter((w) => !w.unit);
    if (known.size === 1 && unitless.length === 1) {
      const other = UNIT_ORDER.find((u) => !known.has(u));
      if (other) unitless[0].unit = other;
      ways.sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || UNIT_ORDER.indexOf(a.unit ?? '') - UNIT_ORDER.indexOf(b.unit ?? ''));
    }
    // The same for installment pages: one without a unit beside one with.
    const plans = entries.filter((e) => e.installment);
    const planUnits = new Set(plans.map((e) => e.unit).filter(Boolean));
    const planless = plans.filter((e) => !e.unit);
    if (planUnits.size === 1 && planless.length === 1) planless[0].unit = UNIT_ORDER.find((u) => !planUnits.has(u));
    // Each way its own unit: the unit is the tab («ماس | ذهب»). Else the way, and the
    // unit beside it where units differ too.
    const units = ways.map((w) => w.unit);
    const unitTabs = units.every(Boolean) && new Set(units).size === ways.length && ways.length > 1;
    const byUnit = new Set(units.map((u) => u ?? '')).size > 1;
    for (const w of ways) {
      const label = unitTabs ? w.unit! : byUnit && w.unit && w.tab.label !== w.unit ? `${w.tab.label} · ${w.unit}` : w.tab.label;
      w.tab = { ...w.tab, label };
    }
    // Two pages of the same way would be two tabs with one name: not a game we can read.
    if (new Set(ways.map((w) => w.tab.label)).size !== ways.length) continue;
    const installments: Record<string, QuickBuyTab> = {};
    for (const e of entries.filter((x) => x.installment)) {
      const way =
        ways.find((w) => w.unit && w.unit === e.unit && w.kind === e.kind) ??
        ways.find((w) => w.unit && w.unit === e.unit) ??
        ways.find((w) => w.kind === e.kind && !e.unit) ??
        ways[0];
      if (!installments[way.tab.id]) installments[way.tab.id] = e.tab;
    }
    if (ways.length < 2 && !Object.keys(installments).length) continue;
    const tabs = ways.map((w) => w.tab);
    groups.push({ name: game, tabs, installment: installments[tabs[0].id] ?? Object.values(installments)[0], installments });
  }
  return groups;
}

/** Words that name a part of a game's shop, not the game («شعبية ببجي», «سيارات ببجي»). */
const SECTION = /^(شدات|شده|شعبيه|سيارات|بدلات|خدمات|بطاقات|براين روت|عملات|مجوهرات|جواهر)\s+/;
/** Parts that stores sell under their own name, by the game they belong to. */
const SECTION_GAMES: Record<string, [string, string]> = { 'براين روت': ['ببجي', 'براين روت'], 'بدلات اكس': ['ببجي', 'بدلات'] };

export interface GameSection {
  label: string;
  id: string;
  url: string;
}

/**
 * The parts of the game a category belongs to («شدات · شعبية · براين روت · سيارات»),
 * from the store's category names: each part is the first way of its group, its label
 * the part's word as the store wrote it (the game's own top-up: «شدات»). Fewer than two
 * parts: none.
 */
export function gameSections(
  categories: GroupableCategory[],
  currentId: string,
  toPath: (url: string) => string = (u) => u
): { current?: string; sections: GameSection[] } {
  const tree = readStoreTree(categories, toPath);
  if (tree) return treeGameSections(tree, currentId);
  const groups = autoQuickBuyGroups(categories, toPath);
  const families = new Map<string, Array<GameSection & { key: string; ids: string[] }>>();
  const seen = new Set<string>();
  const add = (key: string, tab: QuickBuyTab, ids: string[]) => {
    if (seen.has(key)) return;
    seen.add(key);
    const alias = SECTION_GAMES[key];
    const m = SECTION.exec(key);
    const family = alias ? alias[0] : m ? key.slice(m[0].length) : key;
    const word = alias ? alias[1] : m ? m[1] : '';
    // The game's own top-up is named by what it sells: «شدات» for PUBG, «شحن» otherwise.
    const topUp = word === 'شدات' || word === 'شده' || (!word && /ببجي|pubg/i.test(family)) ? 'شدات' : 'شحن';
    const label = !word || word === 'شدات' || word === 'شده' ? topUp : word === 'شعبيه' ? 'شعبية' : word;
    const list = families.get(family) ?? [];
    if (list.some((s) => s.label === label)) return;
    list.push({ key, label, id: tab.id, url: tab.url, ids });
    families.set(family, list);
  };
  for (const g of groups) {
    const ids = [...g.tabs, ...Object.values(g.installments ?? {}), ...(g.installment ? [g.installment] : [])].map((t) => t.id);
    if (g.name && g.tabs[0]) add(g.name, g.tabs[0], ids);
  }
  // Single categories (one way, no installment) are parts too.
  const walk = (list: GroupableCategory[] | null | undefined) => {
    for (const c of list ?? []) {
      if (c.sub_categories?.length) {
        walk(c.sub_categories);
        continue;
      }
      const id = categoryNumber(c);
      if (!id || !c.url) continue;
      const read = readCategoryName(String(c.name ?? ''));
      if (read.game && !read.installment) add(read.game, { id, label: '', url: toPath(c.url) }, [id]);
    }
  };
  walk(categories);
  for (const list of families.values()) {
    const here = list.find((s) => s.ids.includes(currentId));
    if (here && list.length > 1) {
      // The game's own top-up first, then the parts as the store lists them.
      const own = (s: { label: string }) => s.label === 'شدات' || s.label === 'شحن';
      const sections = [...list.filter(own), ...list.filter((s) => !own(s))];
      return { current: here.id, sections: sections.map(({ label, id, url }) => ({ label, id, url })) };
    }
  }
  return { sections: [] };
}
