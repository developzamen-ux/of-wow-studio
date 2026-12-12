/**
 * Categories that sell the same game in different ways, so a quick-buy page can show
 * tabs between them ("نشحنها لك" / "أكواد") and a cash / installment switch.
 *
 * Nothing is configured: categories are grouped by the game their name is about, once
 * the words that only say *how* it is sold are dropped. "شدات ببجي نشحنها لك",
 * "أكواد ببجي" and "تقسيط شدات ببجي" are all "ببجي"; "سيارات ببجي" stays its own game.
 */
export interface QuickBuyTab {
  id: string;
  label: string;
  url: string;
}

export interface QuickBuyGroup {
  /** Ways to buy, shown as tabs. One tab or none: no tab bar. */
  tabs: QuickBuyTab[];
  /** The category that sells the same thing in installments. */
  installment?: QuickBuyTab;
}

export interface GroupableCategory {
  id?: unknown;
  id_?: unknown;
  name?: string | null;
  url?: string | null;
  sub_categories?: GroupableCategory[] | null;
}

export type Role = 'installment' | 'codes' | 'direct' | 'plain';

const norm = (s: string) =>
  s
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const INSTALLMENT = /(?:^| )(?:تقسيط|اقساط|قسط|قسطها)(?: |$)/;
const CODES = /(?:^| )(?:اكواد|كود|كودات|بطاقات|بطاقه|pins?|codes?)(?: |$)/;
const DIRECT = /(?:^| )(?:نشحنها|نشحن|شحن)(?: |$)/;
/** Words that say how a pack is sold or what unit it counts, not which game. */
const NOISE = new Set(
  'تقسيط اقساط قسط قسطها نشحنها نشحن لك شحن اشحنها بنفسك اكواد كود كودات بطاقات بطاقه pin pins code codes شدات شده شدة مع'.split(
    ' '
  )
);

export const gameKey = (name: string) =>
  norm(name)
    .split(' ')
    .filter((w) => w && !NOISE.has(w))
    .join(' ');

/** How a category sells: installments, codes, top-up by ID, or just a section. */
export const saleRole = (name: string): Role => {
  const n = norm(name);
  if (INSTALLMENT.test(n)) return 'installment';
  if (DIRECT.test(n)) return 'direct';
  if (CODES.test(n)) return 'codes';
  return 'plain';
};

const ORDER: Record<Role, number> = { direct: 0, codes: 1, plain: 2, installment: 3 };

/** The numeric id Salla puts in a category link (…/c123); the API's `id` may be hashed. */
export const categoryNumber = (c: GroupableCategory) =>
  c.id_ != null ? String(c.id_) : (/\/c(\d+)\/?(?:[?#]|$)/.exec(String(c.url ?? ''))?.[1] ?? '');

/** Every group of two or more categories about the same game. */
export function buildQuickBuyGroups(
  categories: GroupableCategory[],
  toPath: (url: string) => string = (u) => u
): QuickBuyGroup[] {
  const byGame = new Map<string, { role: Role; tab: QuickBuyTab }[]>();
  const walk = (list: GroupableCategory[] | null | undefined) => {
    for (const c of list ?? []) {
      const name = String(c.name ?? '').trim();
      const id = categoryNumber(c);
      const key = gameKey(name);
      if (name && id && c.url && key) {
        const role = saleRole(name);
        const label = role === 'direct' ? 'نشحنها لك' : role === 'codes' ? 'أكواد' : role === 'installment' ? 'تقسيط' : name;
        const entries = byGame.get(key) ?? [];
        // The same section listed twice (top level and under a parent): keep the first.
        if (!entries.some((e) => e.role === role && e.tab.label === label)) {
          entries.push({ role, tab: { id, label, url: toPath(c.url) } });
        }
        byGame.set(key, entries);
      }
      walk(c.sub_categories);
    }
  };
  walk(categories);

  const groups: QuickBuyGroup[] = [];
  for (const entries of byGame.values()) {
    if (entries.length < 2) continue;
    entries.sort((a, b) => ORDER[a.role] - ORDER[b.role]);
    const installment = entries.find((e) => e.role === 'installment')?.tab;
    const tabs = entries.filter((e) => e.role !== 'installment').map((e) => e.tab);
    if (!tabs.length) continue;
    groups.push({ tabs, installment });
  }
  return groups;
}

/** The group a category belongs to (as a tab or as its installment page), if any. */
export function quickBuyGroup(groups: QuickBuyGroup[], categoryId: unknown): QuickBuyGroup | undefined {
  const id = String(categoryId ?? '');
  if (!id) return undefined;
  return groups.find((g) => g.installment?.id === id || g.tabs.some((t) => t.id === id));
}
