import { describe, expect, it } from 'vitest';
import { matchingTiles } from '../../app/lib/categoryTiles';
import { searchKey } from '../../app/lib/quickBuyGroups';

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
