import { beforeEach, describe, expect, it } from 'vitest';
import {
  RECENT_SEARCHES_KEY,
  RECENT_SEARCHES_MAX,
  addRecentSearch,
  clearRecentSearches,
  readRecentSearches,
  removeRecentSearch,
} from '../../app/lib/recentSearches';

beforeEach(() => localStorage.clear());

describe('recent searches', () => {
  it('keeps the newest first, once, spacing and case ignored', () => {
    addRecentSearch('ايتونز');
    addRecentSearch('  ببجي   موبايل ');
    addRecentSearch('ايتونز');
    addRecentSearch('PUBG');
    addRecentSearch('pubg');
    expect(readRecentSearches()).toEqual(['pubg', 'ايتونز', 'ببجي موبايل']);
  });

  it('keeps only the last few, and nothing for an empty search', () => {
    for (let i = 0; i < RECENT_SEARCHES_MAX + 3; i++) addRecentSearch(`بحث ${i}`);
    addRecentSearch('   ');
    expect(readRecentSearches()).toHaveLength(RECENT_SEARCHES_MAX);
    expect(readRecentSearches()[0]).toBe(`بحث ${RECENT_SEARCHES_MAX + 2}`);
  });

  it('removes one, clears all, and reads junk as nothing', () => {
    addRecentSearch('أ');
    addRecentSearch('ب');
    expect(removeRecentSearch('ب')).toEqual(['أ']);
    expect(clearRecentSearches()).toEqual([]);
    expect(localStorage.getItem(RECENT_SEARCHES_KEY)).toBeNull();
    localStorage.setItem(RECENT_SEARCHES_KEY, '{oops');
    expect(readRecentSearches()).toEqual([]);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(['ok', 3, '']));
    expect(readRecentSearches()).toEqual(['ok']);
  });
});
