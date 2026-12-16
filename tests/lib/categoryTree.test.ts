import { describe, expect, it } from 'vitest';
import { isStoreTree, readStoreTree, splitPartWay, treeGameSections, treeQuickBuyGroups } from '../../app/lib/categoryTree';
import { treeTiles } from '../../app/lib/categoryTiles';
import { buildQuickBuyGroups, gameSections, payPair, quickBuyGroup } from '../../app/lib/quickBuyGroups';

const c = (id: number, name: string, sub: unknown[] = [], image?: string) => ({
  id_: id,
  name,
  url: `/c${id}`,
  ...(image ? { image } : {}),
  sub_categories: sub,
});

// Victor's store, as built in Salla.
const STORE = [
  c(1, 'ألعاب', [
    c(10, 'ببجي', [
      c(101, 'شدات - نشحنها لك', [], '/shadat.webp'),
      c(102, 'شدات - أكواد'),
      c(103, 'شعبية'),
      c(104, 'سيارات'),
    ]),
    c(11, 'يلا لودو', [c(111, 'ماس'), c(112, 'ذهب')], '/ludo.png'),
    c(12, 'قنشن امباكت', [], '/genshin.png'),
    c(13, 'روبلكس'),
  ]),
  c(2, 'متاجر التطبيقات', [c(20, 'ايتونز', [c(201, 'سعودي'), c(202, 'أمريكي')], '/itunes.png')]),
  c(3, 'اتصالات'),
  c(5, 'تقسيط', [
    c(50, 'ببجي تقسيط', [c(501, 'شدات'), c(502, 'شعبية')], '/pubg-i.png'),
    c(51, 'يلا لودو تقسيط', [c(511, 'ماس'), c(512, 'ذهب')]),
    c(52, 'قنشن امباكت تقسيط', [], '/genshin-i.png'),
  ]),
  c(9, 'جميع المنتجات'),
];

describe('store tree', () => {
  it('is the tree only with a section → game → part level', () => {
    expect(isStoreTree(STORE)).toBe(true);
    // Cards split by country alone are two levels: the older reading stays.
    expect(isStoreTree([c(20, 'بطاقات ايتونز', [c(201, 'سعودي'), c(202, 'أمريكي')])])).toBe(false);
    expect(isStoreTree([c(1, 'ببجي نشحنها لك'), c(2, 'اكواد ببجي')])).toBe(false);
  });

  it('splits «part - way»', () => {
    expect(splitPartWay('شدات - نشحنها لك')).toEqual({ part: 'شدات', way: 'نشحنها لك' });
    expect(splitPartWay('شعبية')).toEqual({ part: 'شعبية' });
  });

  it('reads sections, games, parts, ways and installment twins', () => {
    const tree = readStoreTree(STORE)!;
    expect(tree.sections).toEqual(['ألعاب', 'متاجر التطبيقات', 'اتصالات', 'تقسيط']);
    expect(tree.installmentSection).toBe('تقسيط');
    const pubg = tree.games.find((g) => g.name === 'ببجي')!;
    expect(pubg.image).toBe('/shadat.webp');
    expect(pubg.installment?.id).toBe('50');
    expect(pubg.parts.map((p) => [p.label, p.ways.map((w) => w.label), p.installment?.id])).toEqual([
      ['شدات', ['نشحنها لك', 'أكواد'], '501'],
      ['شعبية', ['شعبية'], '502'],
      ['سيارات', ['سيارات'], undefined],
    ]);
    const ludo = tree.games.find((g) => g.name === 'يلا لودو')!;
    expect(ludo.parts.map((p) => [p.label, p.installment?.id])).toEqual([['ماس', '511'], ['ذهب', '512']]);
    // A game with no parts is one part, «بطاقات», on its own page, paired with its twin.
    const genshin = tree.games.find((g) => g.name === 'قنشن امباكت')!;
    expect(genshin.parts).toEqual([{ label: 'بطاقات', ways: [{ id: '12', label: 'بطاقات', url: '/c12' }], installment: { id: '52', label: 'تقسيط', url: '/c52' } }]);
    // Cards by country and games with nothing under them are «بطاقات» too.
    const itunes = tree.games.find((g) => g.name === 'ايتونز')!;
    expect(itunes.byRegion).toBe(true);
    expect(itunes.parts).toEqual([{ label: 'بطاقات', ways: [{ id: '20', label: 'بطاقات', url: '/c20' }] }]);
    expect(tree.games.find((g) => g.name === 'روبلكس')?.parts.map((p) => p.label)).toEqual(['بطاقات']);
  });

  it('pairs a card sold per country with its installment twin, countries and all', () => {
    const store = STORE.map((s) =>
      s.name === 'تقسيط' ? { ...s, sub_categories: [...s.sub_categories, c(53, 'ايتونز تقسيط', [c(531, 'سعودي'), c(532, 'أمريكي')])] } : s
    );
    const itunes = readStoreTree(store)!.games.find((g) => g.name === 'ايتونز')!;
    expect(itunes.installment?.id).toBe('53');
    expect(itunes.parts).toEqual([
      { label: 'بطاقات', ways: [{ id: '20', label: 'بطاقات', url: '/c20' }], installment: { id: '53', label: 'تقسيط', url: '/c53' } },
    ]);
  });

  it('keeps a part, or a game, sold in installments only once its cash side is gone', () => {
    // As the store reads with its empty categories left out: PUBG has no «شعبية» to sell
    // in full, and Genshin nothing at all, but both sell in installments.
    const store = STORE.map((s) => {
      if (s.name === 'ألعاب') return { ...s, sub_categories: s.sub_categories.filter((g) => g.name !== 'قنشن امباكت').map((g) => g.name === 'ببجي' ? { ...g, sub_categories: g.sub_categories.filter((p) => p.name !== 'شعبية') } : g) };
      return s;
    });
    const tree = readStoreTree(store)!;
    const pubg = tree.games.find((g) => g.name === 'ببجي')!;
    expect(pubg.parts.map((p) => [p.label, p.ways.map((w) => w.id)])).toEqual([
      ['شدات', ['101', '102']],
      ['سيارات', ['104']],
      ['شعبية', ['502']],
    ]);
    const genshin = tree.games.find((g) => g.name === 'قنشن امباكت تقسيط')!;
    expect(genshin.section).toBe('تقسيط');
    expect(genshin.parts).toEqual([{ label: 'بطاقات', ways: [{ id: '52', label: 'بطاقات', url: '/c52' }] }]);
    const tile = treeTiles(tree, 'تقسيط').find((t) => t.id === '52')!;
    expect([tile.name, tile.badge, tile.group]).toEqual(['قنشن امباكت', 'تقسيط', 'تقسيط']);
  });

  it('gives quick-buy groups per part, with the ways as tabs and the installment switch', () => {
    const groups = treeQuickBuyGroups(readStoreTree(STORE)!);
    expect(groups.map((g) => [g.name, g.tabs.map((t) => t.label), g.installment?.id])).toEqual([
      ['ببجي', ['نشحنها لك', 'أكواد'], '501'],
      ['ببجي', ['شعبية'], '502'],
      ['يلا لودو', ['ماس'], '511'],
      ['يلا لودو', ['ذهب'], '512'],
      ['قنشن امباكت', ['بطاقات'], '52'],
    ]);
    // The tree speaks over stale `buy_ways` rows.
    expect(buildQuickBuyGroups(STORE, [{ group: 'x', category: ['101'] }, { group: 'x', category: ['104'] }])).toEqual(groups);
  });

  it('pairs each way with its own installment page, read from the names', () => {
    const store = (twin: unknown[], own: unknown[] = []) => [
      c(1, 'ألعاب', [c(10, 'ببجي', [c(101, 'شدات - نشحنها لك'), c(102, 'شدات - أكواد'), ...own])]),
      c(5, 'تقسيط', [c(50, 'ببجي تقسيط', twin)]),
    ];
    const pays = (cats: unknown[], id: string) => {
      const group = quickBuyGroup(buildQuickBuyGroups(cats as never, undefined), id);
      const { cash, installment, onInstallment } = payPair(group, id);
      return [cash?.id, installment?.id, onInstallment];
    };
    // Codes first in the list: the order does not decide, the name does.
    const both = store([c(502, 'شدات - أكواد'), c(501, 'شدات - نشحنها لك')]);
    expect(pays(both, '101')).toEqual(['101', '501', false]);
    expect(pays(both, '102')).toEqual(['102', '502', false]);
    expect(pays(both, '502')).toEqual(['102', '502', true]);
    expect(pays(both, '501')).toEqual(['101', '501', true]);
    expect(treeGameSections(readStoreTree(store([c(502, 'شدات - أكواد')], [c(103, 'شعبية')]))!, '502').current).toBe('502');
    // A plain name is the top-up's; the codes then offer none, and the other way round.
    expect(pays(store([c(501, 'شدات')]), '102')).toEqual(['102', undefined, false]);
    const codesOnly = store([c(502, 'شدات - أكواد تقسيط')]);
    expect(pays(codesOnly, '101')).toEqual(['101', undefined, false]);
    expect(pays(codesOnly, '102')).toEqual(['102', '502', false]);
    // The word in the name is enough, beside the cash pages.
    const beside = store([], [c(104, 'شدات - أكواد - تقسيط'), c(105, 'سيارات تقسيط')]);
    expect(pays(beside, '104')).toEqual(['102', '104', true]);
    expect(readStoreTree(beside as never)!.games[0].parts.map((p) => p.label)).toEqual(['شدات', 'سيارات تقسيط']);
  });

  it('gives the game’s parts bar, on the cash side and on the installment side', () => {
    const tree = readStoreTree(STORE)!;
    expect(treeGameSections(tree, '102')).toEqual({
      current: '101',
      sections: [
        { label: 'شدات', id: '101', url: '/c101' },
        { label: 'شعبية', id: '103', url: '/c103' },
        { label: 'سيارات', id: '104', url: '/c104' },
      ],
    });
    expect(treeGameSections(tree, '502')).toEqual({
      current: '502',
      sections: [
        { label: 'شدات', id: '501', url: '/c501' },
        { label: 'شعبية', id: '502', url: '/c502' },
        { label: 'سيارات', id: '104', url: '/c104' },
      ],
    });
    expect(gameSections(STORE, '103').current).toBe('103');
  });

  it('gives one tile per game under its section, and installment tiles under «تقسيط» only', () => {
    const tiles = treeTiles(readStoreTree(STORE)!);
    expect(tiles.map((t) => [t.name, t.group, t.url, t.only ?? false])).toEqual([
      ['ببجي', 'ألعاب', '/-/c101', false],
      ['يلا لودو', 'ألعاب', '/-/c111', false],
      ['قنشن امباكت', 'ألعاب', '/-/c12', false],
      ['روبلكس', 'ألعاب', '/-/c13', false],
      ['ايتونز', 'متاجر التطبيقات', '/-/c20', false],
      ['ببجي', 'تقسيط', '/-/c501', true],
      ['يلا لودو', 'تقسيط', '/-/c511', true],
      ['قنشن امباكت', 'تقسيط', '/-/c52', true],
    ]);
    expect(tiles.find((t) => t.only && t.name === 'ببجي')?.badge).toBe('تقسيط');
  });
});
