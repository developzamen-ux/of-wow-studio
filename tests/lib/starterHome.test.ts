import { describe, expect, it } from 'vitest';
import { isStarterHome } from '../../app/lib/starterHome';

describe('isStarterHome', () => {
  it('is the engine fallback on a store with no blocks', () => {
    expect(isStarterHome({ path: 'latest-products' })).toBe(true);
    expect(isStarterHome({ path: 'latest-products', priority: true })).toBe(true);
  });

  it('is not a block the merchant placed and set', () => {
    expect(isStarterHome({ path: 'latest-products', title: 'جديدنا' })).toBe(false);
    expect(isStarterHome({ path: 'latest-products', id: 'abc' })).toBe(false);
  });
});
