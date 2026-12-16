import { categoryNumber, isCodesWay, searchKey, type GroupableCategory, type QuickBuyGroup, type QuickBuyTab } from './quickBuyGroups';
import { isRegionSet } from './regions';

/**
 * A store that lays its categories out as a three-level tree, as the merchant builds it
 * in Salla:
 *
 *   section (filter chip)  →  game (tile)  →  part · way («شدات - نشحنها لك», «شعبية»)
 *   ألعاب                    ببجي             شدات - نشحنها لك · شدات - أكواد · شعبية …
 *   تقسيط                    ببجي تقسيط       شدات · شعبية …
 *
 * The section named «تقسيط» holds each game's installment twin: «ببجي تقسيط» is ببجي's,
 * and its «شدات» is the installment of ببجي's «شدات». A part sold more than one way is
 * written «part - way» («شدات - نشحنها لك», «شدات - أكواد»), because Salla stops at three
 * levels.
 *
 * The way and the payment are two separate choices. A plain name is paid in full by card; a
 * name under «تقسيط», or carrying the word itself («شدات - أكواد - تقسيط»), is that same
 * way in installments: «شدات - أكواد» under «ببجي تقسيط» goes with the codes, «شدات» or
 * «شدات - نشحنها لك» with the top-up. A way with no such page offers no installment.
 *
 * Nothing here guesses from words beyond those two rules: the merchant's own tree
 * says what is a section, a game, a part and a way.
 */

export interface TreeWay {
  id: string;
  label: string;
  url: string;
  image?: string;
}

export interface TreePart {
  /** «شدات», «شعبية»: the part's tab on the game's page. */
  label: string;
  /** How the part is sold («نشحنها لك», «أكواد»); one way when the part is not split. */
  ways: TreeWay[];
  /** The part's page in the game's installment twin, if it has one. */
  installment?: TreeWay;
  /** Each way's own installment page, by the way's id, when more than the top-up has one. */
  installments?: Record<string, TreeWay>;
}

export interface TreeGame {
  id: string;
  name: string;
  url: string;
  image?: string;
  /** The section (chip) the game is under. */
  section: string;
  parts: TreePart[];
  /** The game's installment twin («ببجي تقسيط»), if it has one. */
  installment?: { id: string; name: string; url: string; image?: string; section: string };
  /** The game's sub-categories are the countries it is sold for (iTunes → سعودي / أمريكي). */
  byRegion: boolean;
  /** The countries it is sold for («سعودي · أمريكي»), when `byRegion`: words a search finds it by. */
  regions?: string[];
}

export interface StoreTree {
  /** The top-level sections, in the merchant's order: the grid's chips. */
  sections: string[];
  /** The section that holds the installment twins, if the store has one. */
  installmentSection?: string;
  games: TreeGame[];
}

const INSTALLMENT_WORD = /(?:^|[\s\-–—|/])(?:تقسيط|بالتقسيط|[اأ]قساط)(?=$|[\s\-–—|/])/;
const CATCH_ALL = new Set(['جميع المنتجات', 'كل المنتجات', 'كافة المنتجات', 'all products']);
const isCatchAll = (name: string) => CATCH_ALL.has(name.replace(/\s+/g, ' ').trim().toLowerCase());
const PART_WAY = /\s+[-–—|]\s+/;
/** The one part of a game the merchant did not split (iTunes, Sawa Play): sold as cards, as Abady labels it. */
export const DEFAULT_PART = 'بطاقات';

const nameOf = (c: GroupableCategory) => String(c.name ?? '').trim();
const kids = (c: GroupableCategory) => c.sub_categories ?? [];
const imageOf = (c: GroupableCategory) =>
  typeof c.image === 'string' && c.image.trim() && !/\/themes\/default\/|\/placeholder\./i.test(c.image) ? c.image : undefined;

/**
 * Whether the store is laid out as the tree: some section holds a game that holds
 * parts (three levels). A store of flat categories, or of cards split by country only
 * (two levels), is read the older way, from the category names.
 */
export function isStoreTree(categories: readonly GroupableCategory[] | null | undefined): boolean {
  return (categories ?? []).some((section) => kids(section).some((game) => kids(game).length > 0 && !isRegionSet(kids(game))));
}

/** «شدات - نشحنها لك» → part «شدات», way «نشحنها لك»; «شعبية» → part «شعبية», no way word. */
export function splitPartWay(name: string): { part: string; way?: string } {
  const [part, ...rest] = name.split(PART_WAY);
  const way = rest.join(' - ').trim();
  return way ? { part: part.trim(), way } : { part: name.trim() };
}

/** The game an installment twin is for: «ببجي تقسيط» → «ببجي». */
const twinKey = (name: string) => searchKey(name.replace(new RegExp(INSTALLMENT_WORD.source, 'g'), ' '));

/** «شدات - أكواد - تقسيط» → part «شدات», way «أكواد»: an installment page without its payment word. */
const splitInstallment = (name: string) =>
  splitPartWay(name.replace(new RegExp(INSTALLMENT_WORD.source, 'g'), ' ').replace(/^[\s\-–—|]+|[\s\-–—|]+$/g, ''));

/** The way an installment page with no way in its name is for: the top-up, not the codes. */
const mainWay = (part: TreePart) => part.ways.find((w) => !isCodesWay(w)) ?? part.ways[0];

/**
 * Gives an installment page to the way of the part it names. False when the part is not
 * sold that way: codes in installments are never offered as the top-up's installment.
 */
function attachInstallment(part: TreePart, page: TreeWay, wayName?: string): boolean {
  const way = wayName
    ? part.ways.find((w) => searchKey(w.label) === searchKey(wayName)) ??
      part.ways.find((w) => isCodesWay(w) === isCodesWay({ ...page, label: wayName }))
    : mainWay(part);
  const main = mainWay(part);
  if (!way || !main) return false;
  const pages: Record<string, TreeWay> = part.installments ?? (part.installment ? { [main.id]: part.installment } : {});
  if (pages[way.id]) return false;
  pages[way.id] = page;
  part.installment = pages[main.id] ?? page;
  if (Object.keys(pages).some((id) => id !== main.id)) part.installments = pages;
  return true;
}

export function readStoreTree(
  categories: readonly GroupableCategory[] | null | undefined,
  toPath: (url: string) => string = (u) => u
): StoreTree | undefined {
  if (!isStoreTree(categories)) return undefined;
  const way = (c: GroupableCategory, label: string): TreeWay | undefined => {
    const id = categoryNumber(c);
    if (!id || !c.url) return undefined;
    const image = imageOf(c);
    return { id, label, url: toPath(c.url), ...(image ? { image } : {}) };
  };
  const sections: string[] = [];
  let installmentSection: string | undefined;
  const games: TreeGame[] = [];
  const twins: Array<{ key: string; c: GroupableCategory; section: string }> = [];

  for (const section of categories ?? []) {
    const sectionName = nameOf(section);
    if (!sectionName || isCatchAll(sectionName)) continue;
    sections.push(sectionName);
    const isInstallment = INSTALLMENT_WORD.test(sectionName);
    if (isInstallment) installmentSection ??= sectionName;
    for (const game of kids(section)) {
      const name = nameOf(game);
      const id = categoryNumber(game);
      if (!name || !id || !game.url) continue;
      if (isInstallment) {
        twins.push({ key: twinKey(name), c: game, section: sectionName });
        continue;
      }
      const children = kids(game);
      const byRegion = isRegionSet(children);
      const parts: TreePart[] = [];
      if (!byRegion) {
        const inParts = children.filter((child) => INSTALLMENT_WORD.test(nameOf(child)));
        for (const child of children) {
          if (inParts.includes(child)) continue;
          const { part, way: wayName } = splitPartWay(nameOf(child));
          const w = way(child, wayName ?? part);
          if (!w || !part) continue;
          const known = parts.find((p) => searchKey(p.label) === searchKey(part));
          if (known) known.ways.push(w);
          else parts.push({ label: part, ways: [w] });
        }
        // «شدات - أكواد - تقسيط» beside the cash pages, not under a «تقسيط» section.
        for (const child of inParts) {
          const { part, way: wayName } = splitInstallment(nameOf(child));
          const page = way(child, 'تقسيط');
          if (!page) continue;
          const mine = parts.find((p) => searchKey(p.label) === searchKey(part));
          if (mine ? attachInstallment(mine, page, wayName) : false) continue;
          // Sold in installments only: a part of its own, so it stays within reach.
          parts.push({ label: nameOf(child), ways: [{ ...page, label: nameOf(child) }] });
        }
      }
      // A game with no parts of its own (cards, or cards by country) is one part, «بطاقات»,
      // on the game's own page: its tab, and the «بطاقات | تقسيط» switch once it has a twin.
      if (!parts.length) parts.push({ label: DEFAULT_PART, ways: [{ id, label: DEFAULT_PART, url: toPath(game.url) }] });
      const image = imageOf(game) ?? parts.flatMap((p) => p.ways).find((w) => w.image)?.image;
      games.push({ id, name, url: toPath(game.url), ...(image ? { image } : {}), section: sectionName, parts, byRegion, ...(byRegion ? { regions: children.map(nameOf).filter(Boolean) } : {}) });
    }
  }

  // Each installment twin goes with the game of its name; its parts with the game's
  // parts of the same name, or the game itself when neither is split into parts.
  for (const { key, c, section } of twins) {
    const id = categoryNumber(c);
    if (!id || !c.url) continue;
    let game = games.find((g) => searchKey(g.name) === key);
    // Sold in installments only (its cash game has nothing to sell, so it is not in the
    // tree): a game of its own, so the installment pages stay within reach.
    if (!game) {
      const ownImage = imageOf(c);
      game = { id, name: nameOf(c), url: toPath(c.url), ...(ownImage ? { image: ownImage } : {}), section, parts: [], byRegion: isRegionSet(kids(c)), ...(isRegionSet(kids(c)) ? { regions: kids(c).map(nameOf).filter(Boolean) } : {}) };
      const own = kids(c);
      if (!own.length || game.byRegion) game.parts.push({ label: DEFAULT_PART, ways: [{ id, label: DEFAULT_PART, url: toPath(c.url) }] });
      else for (const child of own) {
        const w = way(child, nameOf(child));
        if (w) game.parts.push({ label: nameOf(child), ways: [{ ...w, label: nameOf(child) }] });
      }
      if (game.parts.length) games.push(game);
      continue;
    }
    const image = imageOf(c);
    game.installment = { id, name: nameOf(c), url: toPath(c.url), section, ...(image ? { image } : {}) };
    const twinParts = kids(c);
    // A card sold per country (ايتونز تقسيط → سعودي · أمريكي) is one installment page with
    // its own country step, as its cash page is.
    if (!twinParts.length || (game.byRegion && isRegionSet(twinParts))) {
      const part = game.parts.length === 1 ? game.parts[0] : undefined;
      if (part) attachInstallment(part, { id, label: 'تقسيط', url: toPath(c.url) });
      continue;
    }
    for (const child of twinParts) {
      const { part, way: wayName } = splitInstallment(nameOf(child));
      const mine = game.parts.find((p) => searchKey(p.label) === searchKey(part));
      const w = way(child, 'تقسيط');
      if (!w) continue;
      if (mine) attachInstallment(mine, w, wayName);
      // Its cash part has nothing to sell: sold in installments only, a part of its own.
      else game.parts.push({ label: part, ways: [{ ...w, label: part }] });
    }
  }
  return { sections, installmentSection, games };
}

/**
 * The tree's quick-buy groups: one per part of a game, its ways as tabs and its
 * installment page as the cash / installment switch. A part sold one way with no
 * installment needs no group (no tabs to show). The group's name is the game's, so a
 * game's parts share the player IDs the shopper saved.
 */
export function treeQuickBuyGroups(tree: StoreTree): QuickBuyGroup[] {
  const groups: QuickBuyGroup[] = [];
  for (const game of tree.games) {
    for (const part of game.parts) {
      if (part.ways.length < 2 && !part.installment) continue;
      const tabs: QuickBuyTab[] = part.ways.map(({ id, label, url }) => ({ id, label, url }));
      const asTab = (page: TreeWay): QuickBuyTab => ({ id: page.id, label: 'تقسيط', url: page.url });
      groups.push({
        name: game.name,
        tabs,
        ...(part.installment ? { installment: asTab(part.installment) } : {}),
        ...(part.installments
          ? { installments: Object.fromEntries(Object.entries(part.installments).map(([id, page]) => [id, asTab(page)])) }
          : {}),
      });
    }
  }
  return groups;
}

/**
 * The parts of the game a category is in («شدات · شعبية · براين روت»), each linking to
 * its first way, or to its installment page when the shopper is on the installment side.
 * Fewer than two parts: none (no bar for one tab).
 */
export function treeGameSections(tree: StoreTree, currentId: string): { current?: string; sections: { label: string; id: string; url: string }[] } {
  const paidInParts = (p: TreePart) => [p.installment, ...Object.values(p.installments ?? {})].some((page) => page?.id === currentId);
  for (const game of tree.games) {
    const here = game.parts.find((p) => p.ways.some((w) => w.id === currentId) || paidInParts(p));
    if (!here) continue;
    if (game.parts.length < 2) return { sections: [] };
    const onInstallment = paidInParts(here);
    const sections = game.parts.map((p) => {
      const target = onInstallment && p.installment ? p.installment : p.ways[0];
      return { label: p.label, id: target.id, url: target.url };
    });
    const current = (onInstallment && here.installment ? here.installment : here.ways[0]).id;
    return { current, sections };
  }
  return { sections: [] };
}

/** The tile a game opens: its first part's first way, the game's own page when it has no parts. */
export const treeGameLink = (game: TreeGame) => directLink(game.parts[0]?.ways[0]) ?? game.url;
/** The installment tile's link: the first part's installment page, else the twin's own page. */
export const treeInstallmentLink = (game: TreeGame) =>
  directLink(game.parts.find((p) => p.installment)?.installment ?? game.installment) ?? game.url;
/**
 * A category's page by its number (`/-/c123`, the form the engine itself opens), not
 * its short link (`/category/XWdlnD`), which answers with a redirect before the page.
 */
function directLink(page: { id: string; url: string } | undefined): string | undefined {
  if (!page) return undefined;
  return /^\d+$/.test(page.id) ? `/-/c${page.id}` : page.url;
}
