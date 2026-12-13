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
