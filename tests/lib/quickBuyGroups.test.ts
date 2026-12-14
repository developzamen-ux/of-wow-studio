import { describe, expect, it } from 'vitest';
import {
  buildQuickBuyGroups,
  buyWayFor,
  pickedCategoryIds,
  quickBuyGroup,
  searchKey,
} from '../../app/lib/quickBuyGroups';

// The store's real tree is flat by game: the same game sold three ways.
const tree = [
  { id: 'h1', id_: 1381114388, name: 'شدات ببجي نشحنها لك', url: 'https://s.test/x/c1381114388' },
  { id: 'h2', id_: 1044187667, name: 'أكواد ببجي', url: 'https://s.test/x/c1044187667' },
  { id: 'h3', id_: 1573714062, name: 'تقسيط شدات ببجي', url: 'https://s.test/x/c1573714062' },
  {
    id: 'h4',
    id_: 1758869226,
    name: 'بطاقات الألعاب',
    url: 'https://s.test/x/c1758869226',
    sub_categories: [{ id: 'h5', id_: 951781369, name: 'نشحنها لك يلا لودو', url: 'https://s.test/x/c951781369' }],
  },
];
const path = (u: string) => new URL(u).pathname;

const ways = [
  { group: 'ببجي', category: [{ value: 1381114388 }], label: { ar: 'نشحنها لك', en: 'We top up' }, fulfilment: 'direct' },
  { group: 'ببجي', category: '1044187667', label: 'أكواد', fulfilment: [{ value: 'code' }], note: 'يوصلك خلال دقائق' },
  { group: 'ببجي', category: { id_: 1573714062 }, installment: true },
  { group: 'لودو', category: 951781369 },
];

describe('buildQuickBuyGroups', () => {
  it("builds the merchant's groups in their order, with their labels", () => {
    const [pubg] = buildQuickBuyGroups(tree, ways, path, 'ar');
    expect(pubg.tabs).toEqual([
      { id: '1381114388', label: 'نشحنها لك', url: '/x/c1381114388' },
      { id: '1044187667', label: 'أكواد', url: '/x/c1044187667' },
    ]);
    expect(pubg.installment).toEqual({ id: '1573714062', label: 'تقسيط شدات ببجي', url: '/x/c1573714062' });
    expect(buildQuickBuyGroups(tree, ways, path, 'en')[0].tabs[0].label).toBe('We top up');
  });

  it('shows no tabs for a lone category, and reads the names without settings', () => {
    expect(buildQuickBuyGroups(tree, ways, path)).toHaveLength(1);
    // No buy_ways: «شدات ببجي نشحنها لك» pairs with «تقسيط شدات ببجي» by name.
    for (const none of [undefined, []]) {
      const auto = buildQuickBuyGroups(tree, none, path);
      expect(auto.map((g) => g.name)).toEqual(['شدات ببجي']);
      expect(auto[0].installment?.id).toBe('1573714062');
    }
  });

  it('reads the names when every row points at a category gone from the store', () => {
    const gone = [{ group: 'x', category: '1' }, { group: 'x', category: '2' }];
    expect(buildQuickBuyGroups(tree, gone, path).map((g) => g.name)).toEqual(['شدات ببجي']);
  });

  it('reads rows saved with their collection prefix', () => {
    const prefixed = ways.slice(0, 2).map((w) =>
      Object.fromEntries(Object.entries(w).map(([k, v]) => [`buy_ways.${k}`, v]))
    );
    expect(buildQuickBuyGroups(tree, prefixed, path)[0].tabs).toHaveLength(2);
  });
});

describe('quickBuyGroup', () => {
  it('finds the group of a tab or of its installment page', () => {
    const groups = buildQuickBuyGroups(tree, ways, path);
    expect(quickBuyGroup(groups, '1044187667')).toBe(groups[0]);
    expect(quickBuyGroup(groups, '1573714062')).toBe(groups[0]);
    expect(quickBuyGroup(groups, '951781369')).toBeUndefined();
  });
});

describe('buyWayFor', () => {
  it("gives the merchant's fulfilment and promise for a category, and nothing it did not set", () => {
    expect(buyWayFor(tree, ways, ['1044187667'])).toEqual({
      fulfilment: 'code',
      note: 'يوصلك خلال دقائق',
      label: 'أكواد',
    });
    expect(buyWayFor(tree, ways, [undefined, 'h1'])).toEqual({ fulfilment: 'direct', note: undefined, label: 'نشحنها لك' });
    expect(buyWayFor(tree, ways, ['951781369'])).toEqual({ fulfilment: undefined, note: undefined });
    expect(buyWayFor(tree, ways, ['42'])).toEqual({});
  });
});

describe('pickedCategoryIds and searchKey', () => {
  it('reads every shape a category picker saves', () => {
    expect(pickedCategoryIds(5)).toEqual(['5']);
    expect(pickedCategoryIds([{ value: 5 }, '6'])).toEqual(['5', '6']);
    expect(pickedCategoryIds({ url: 'https://s.test/a/c77' })).toEqual(['77']);
    expect(pickedCategoryIds(null)).toEqual([]);
  });

  it('folds the spellings shoppers mix up, without dropping any word', () => {
    expect(searchKey('أكواد ببجي')).toBe(searchKey('اكواد ببجي'));
    expect(searchKey('شدات ببجي نشحنها لك')).toBe('شدات ببجي نشحنها لك');
  });
});

describe('withoutEmptyWays', () => {
  const tab = (id: string, label = id) => ({ id, label, url: `/c${id}` });
  const pubg = { name: 'ببجي', tabs: [tab('1', 'نشحنها لك'), tab('2', 'أكواد')], installment: tab('3', 'تقسيط') };

  it('drops the tabs and the installment whose category is empty', async () => {
    const { withoutEmptyWays } = await import('../../app/lib/quickBuyGroups');
    expect(withoutEmptyWays(pubg, '1', new Set(['2', '3']))).toEqual({ name: 'ببجي', tabs: [tab('1', 'نشحنها لك')], installment: undefined });
  });

  it('keeps the page being shown, and everything when nothing is known empty', async () => {
    const { withoutEmptyWays } = await import('../../app/lib/quickBuyGroups');
    expect(withoutEmptyWays(pubg, '2', new Set(['2'])).tabs.map((t) => t.id)).toEqual(['1', '2']);
    expect(withoutEmptyWays(pubg, '1', new Set())).toBe(pubg);
    expect(withoutEmptyWays(undefined, '1', new Set(['2']))).toBeUndefined();
  });
});
