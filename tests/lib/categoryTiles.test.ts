import { describe, expect, it } from 'vitest';
import { categoryTiles, matchingTiles } from '../../app/lib/categoryTiles';
import { searchKey } from '../../app/lib/quickBuyGroups';

describe('category artwork', () => {
  it('finds leaves in nested catalogs while keeping their top section for filtering', () => {
    const tiles = categoryTiles([{ name: 'ألعاب', sub_categories: [
      { name: 'ببجي', url: '/c100', sub_categories: [{ name: 'أكواد', url: '/c101' }] },
      { name: 'شحن', url: '/c102' },
    ] }]);
    expect(tiles.map(({ id, group }) => [id, group])).toEqual([['101', 'ألعاب'], ['102', 'ألعاب']]);
  });

  it('keeps category IDs and real artwork, without repeating Salla placeholders', () => {
    const values = categoryTiles([
      { name: 'Same', url: '/changed/c12', image: '/themes/default/image.png' },
      { name: 'Same', url: '/c13', image: '/own.webp' },
      { name: 'Same', url: '/c14', image: '/theme/images/placeholder.png?test=true' },
      { name: 'Other', id_: 15, url: '/permalink', image: null },
    ]);
    expect(values.map(({ id, image }) => [id, image])).toEqual([
      ['12', undefined], ['13', '/own.webp'], ['14', undefined], ['15', undefined],
    ]);
  });
});

describe('catch-all category', () => {
  it('leaves out «جميع المنتجات» and its spellings, keeping the game tiles', () => {
    const tiles = categoryTiles([
      { name: 'جميع المنتجات', url: '/category/yAalab' },
      { name: ' كل  المنتجات ', url: '/c20' },
      { name: 'All Products', url: '/c21' },
      { name: 'شدات ببجي', url: '/c22' },
      { name: 'منتجات ببجي', url: '/c23' },
    ]);
    expect(tiles.map((t) => t.name)).toEqual(['شدات ببجي', 'منتجات ببجي']);
  });
});

describe('matchingTiles', () => {
  const tiles = [
    { name: 'تقسيط بطاقات ايتونز', url: '/c1' },
    { name: 'بطاقات ايتونز', url: '/c2', group: 'بطاقات' },
    { name: 'أكواد ببجي', url: '/c3' },
    { name: 'ستور بلايستيشن', url: '/c4' },
  ];

  it('finds the sections holding every word, the closest first', () => {
    expect(matchingTiles(tiles, 'ايتونز', searchKey).map((t) => t.url)).toEqual(['/c2', '/c1']);
    expect(matchingTiles(tiles, 'بطاقات ايتونز', searchKey).map((t) => t.url)).toEqual(['/c2', '/c1']);
  });

  it('folds the spellings shoppers mix up', () => {
    expect(matchingTiles(tiles, 'اكواد', searchKey).map((t) => t.url)).toEqual(['/c3']);
  });

  it('gives nothing for an empty or unknown search', () => {
    expect(matchingTiles(tiles, '  ', searchKey)).toEqual([]);
    expect(matchingTiles(tiles, 'نتفلكس', searchKey)).toEqual([]);
  });
});

describe('one tile per game', () => {
  it('turns a category sold per country into one tile, found by its countries', async () => {
    const { categoryTiles, matchingTiles } = await import('../../app/lib/categoryTiles');
    const tiles = categoryTiles(
      [{ id_: 1, name: 'بطاقات ايتونز', url: '/c1', sub_categories: [
        { id_: 2, name: 'سعودي', url: '/c2' },
        { id_: 3, name: 'أمريكي', url: '/c3' },
      ] }],
      (u) => u,
      { regionParents: true }
    );
    expect(tiles.map((t) => [t.id, t.name])).toEqual([['1', 'بطاقات ايتونز']]);
    expect(matchingTiles(tiles, 'ايتونز امريكي', (s) => s.replace(/[أ]/g, 'ا'))).toHaveLength(1);
  });

  it("folds a game's buy ways into one tile named for the merchant's group", async () => {
    const { gameTiles } = await import('../../app/lib/categoryTiles');
    const tiles = [
      { id: '10', name: 'نشحنها لك ببجي', url: '/c10', image: '/pubg.png' },
      { id: '11', name: 'اكواد ببجي', url: '/c11' },
      { id: '12', name: 'ببجي تقسيط', url: '/c12' },
      { id: '20', name: 'ايتونز', url: '/c20' },
    ];
    const groups = [{ name: 'ببجي', tabs: [{ id: '10', label: 'نشحنها لك', url: '/c10' }, { id: '11', label: 'أكواد', url: '/c11' }], installment: { id: '12', label: 'تقسيط', url: '/c12' } }];
    const out = gameTiles(tiles, groups);
    expect(out.map((t) => [t.id, t.name, t.image])).toEqual([['10', 'ببجي', '/pubg.png'], ['20', 'ايتونز', undefined]]);
    expect(out[0].keywords).toContain('اكواد ببجي');
    expect(gameTiles(tiles, [])).toEqual(tiles);
  });
});
