import { describe, expect, it } from 'vitest';
import type { Category } from '@salla.sa/twilight-theme-engine/types';
import { stackFor, storeArt } from '../../../app/components/games/blocks/HeroBanner';

const cat = (image: string | null, subs: Category[] = []) => ({ image, sub_categories: subs }) as unknown as Category;

describe('hero art from the store', () => {
  it("takes each real category picture once, sections included, and skips Salla's placeholders", () => {
    const art = storeArt([
      cat('https://cdn.salla.sa/a.png', [cat('https://cdn.salla.sa/b.png'), cat('https://cdn.salla.sa/a.png')]),
      cat('https://cdn.salla.network/images/themes/default/placeholder.jpg'),
      cat(null),
      cat('https://cdn.salla.sa/c.png'),
    ]);
    expect(art).toEqual(['https://cdn.salla.sa/a.png', 'https://cdn.salla.sa/b.png', 'https://cdn.salla.sa/c.png']);
  });

  it('lays out up to nine, a different set on each slide', () => {
    const art = 'abcdefghijk'.split('');
    expect(stackFor(art, 0)).toEqual('abcdefghi'.split(''));
    expect(stackFor(art, 1)).toEqual('jkabcdefg'.split(''));
    expect(stackFor(['a'], 2)).toEqual(['a']);
    expect(stackFor([], 0)).toEqual([]);
  });
});
