import { describe, expect, it } from 'vitest';
import { categoryArt, linkKey } from '../../app/lib/categoryArt';

describe('category art for block cards', () => {
  it('keys a link by its last segment, whatever the host or query', () => {
    expect(linkKey('https://fiktur6.com/category/yAalab?x=1')).toBe('yAalab');
    expect(linkKey('/ar/%D8%A8%D8%A8%D8%AC%D9%8A/c123/')).toBe('c123');
    expect(linkKey('')).toBeUndefined();
    expect(linkKey(undefined)).toBeUndefined();
  });

  it('maps every category, sub-categories included, to its own picture only', () => {
    const art = categoryArt([
      { url: 'https://s.test/pubg/c1', image: '/pubg.webp' },
      { url: 'https://s.test/none/c2', image: null },
      { url: 'https://s.test/ludo/c3', image: '/ludo.webp', sub_categories: [
        { url: 'https://s.test/ludo-self/c4', image: '/self.webp' },
        { url: 'https://s.test/ludo-def/c5', image: '/themes/default/placeholder.png' },
      ] },
    ]);
    expect([...art]).toEqual([['c1', '/pubg.webp'], ['c3', '/ludo.webp'], ['c4', '/self.webp']]);
  });

  it('finds a category by its hashed handle or by its numeric c-link', () => {
    const art = categoryArt([{ url: 'https://fiktur6.com/category/QlORXw', id_: 1262634693, image: '/pubg.png' }]);
    expect(art.get(linkKey('https://fiktur6.com/category/QlORXw')!)).toBe('/pubg.png');
    expect(art.get(linkKey('https://fiktur6.com/%D8%B4%D8%AF%D8%A7%D8%AA/c1262634693')!)).toBe('/pubg.png');
  });
});
