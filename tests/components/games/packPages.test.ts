import { describe, expect, it } from 'vitest';
import { pagePlaces } from '../../../app/components/games/PackGrid';

describe('pagePlaces', () => {
  it('keeps a list of up to twenty packs as one plain grid', () => {
    expect(pagePlaces(Array(20).fill(1))).toBeNull();
  });

  it('lays a long list in pages of four by five, read in rows, the next page beside it', () => {
    const places = pagePlaces(Array(44).fill(1))!;
    expect(places[0]).toEqual({ row: 1, column: 1, first: true });
    expect(places[3]).toEqual({ row: 1, column: 4, first: false });
    expect(places[4]).toEqual({ row: 2, column: 1, first: false });
    expect(places[19]).toEqual({ row: 5, column: 4, first: false });
    // The 21st pack opens the second page, in its first row.
    expect(places[20]).toEqual({ row: 1, column: 5, first: true });
    expect(Math.max(...places.map((p) => p.column))).toBe(12);
  });

  it('moves a two-cell pack to the next row when it does not fit at the end of one', () => {
    const places = pagePlaces([...Array(19).fill(1), 2, 2])!;
    // 19 single cells end at row 5, column 3: the wide one goes to the next page.
    expect(places[19]).toEqual({ row: 1, column: 5, first: true });
    expect(places[20]).toEqual({ row: 1, column: 7, first: false });
  });
});
