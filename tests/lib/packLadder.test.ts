import { describe, it, expect } from 'vitest';
import { buildLadder, buildPackGrid, ladderPicker, packRarity, packAmount, packSaving, topDeals, upgradeFor } from '../../app/lib/packLadder';

const pack = (id: string, name: string, price: number, extra: { regular?: number; out?: boolean } = {}) => ({
  id,
  name,
  price,
  regular: extra.regular,
  out: !!extra.out,
});

const uc = [
  pack('a', '60 شدة', 4.99),
  pack('b', '325 شدة', 24.99),
  pack('c', '660 شدة', 37.99),
  pack('d', '1,800 شدة', 89.99),
  pack('e', '3850 شدة', 174.99),
];

describe('packAmount', () => {
  it('reads the one number of a name, with commas, K and Arabic digits', () => {
    expect(packAmount('660 شدة')).toEqual({ amount: 660, unit: 'شدة' });
    expect(packAmount('1,800 شدة')).toEqual({ amount: 1800, unit: 'شدة' });
    expect(packAmount('50K')).toEqual({ amount: 50000, unit: '' });
    expect(packAmount('٣٢٥ شدة')).toEqual({ amount: 325, unit: 'شدة' });
  });

  it('gives nothing for a name with no number or two numbers', () => {
    expect(packAmount('اشتراك أسبوعي')).toBeUndefined();
    expect(packAmount('1800 + 180 شدة')).toBeUndefined();
  });
});

describe('buildLadder', () => {
  it('sorts the packs by size', () => {
    const ladder = buildLadder([...uc].reverse())!;
    expect(ladder.map((p) => p.amount)).toEqual([60, 325, 660, 1800, 3850]);
  });

  it('takes the words every name shares as the unit (real store names)', () => {
    const ladder = buildLadder([
      pack('a', '60 شدات ببجي', 4.99),
      pack('b', '660 شحن شدات ببجي', 37.99),
      pack('c', '1800 شحن شدات', 89.99),
    ])!;
    expect(ladder.map((p) => p.unit)).toEqual(['شدات', 'شدات', 'شدات']);
  });

  it('keeps the grid for fewer than 3 packs, mixed units, a name without one size or a repeated size', () => {
    expect(buildLadder(uc.slice(0, 2))).toBeUndefined();
    expect(buildLadder([...uc, pack('f', '100 جوهرة', 9)])).toBeUndefined();
    expect(buildLadder([...uc, pack('f', 'تصريح النخبة', 40)])).toBeUndefined();
    expect(buildLadder([...uc, pack('f', '660 شدة', 30)])).toBeUndefined();
  });
});

describe('savings and upgrades', () => {
  const ladder = buildLadder(uc)!;

  it('counts the per-unit saving against the smallest pack, or the sale price', () => {
    expect(packSaving(ladder, ladder[0])).toBe(0);
    // 37.99/660 against 4.99/60: 31% cheaper per unit.
    expect(packSaving(ladder, ladder[2])).toBe(31);
    const sale = buildLadder([pack('x', '10 شدة', 1), pack('y', '20 شدة', 2.5, { regular: 5 }), pack('z', '30 شدة', 3)])!;
    expect(packSaving(sale, sale[1])).toBe(50);
  });

  it('puts the three best savings on top, by size', () => {
    expect(topDeals(ladder).map((p) => p.amount)).toEqual([660, 1800, 3850]);
  });

  it('offers the next bigger pack only when each unit costs less', () => {
    const up = upgradeFor(ladder, 'c')!;
    expect(up.pack.amount).toBe(1800);
    expect(up.extra).toBeCloseTo(52);
    expect(up.cheaper).toBe(13);
    expect(upgradeFor(ladder, 'e')).toBeUndefined();
    const flat = buildLadder([pack('x', '10 شدة', 1), pack('y', '20 شدة', 2), pack('z', '30 شدة', 3)])!;
    expect(upgradeFor(flat, 'x')).toBeUndefined();
  });

  it('gives the extra in whole halalas', () => {
    const l = buildLadder([pack('x', '325 شدة', 29.99), pack('y', '660 شدة', 49.99), pack('z', '1320 شدة', 99.99)])!;
    expect(upgradeFor(l, 'x')!.extra).toBe(20);
  });

  it('skips a sold-out bigger pack', () => {
    const l = buildLadder([pack('x', '10 شدة', 1), pack('y', '20 شدة', 1.5, { out: true }), pack('z', '40 شدة', 3)])!;
    expect(upgradeFor(l, 'x')!.pack.id).toBe('z');
  });
});

describe('ladderPicker', () => {
  it('reads the dropdown as a string or [{ value }]', () => {
    expect(ladderPicker({ pack_picker: 'ruler' })).toBe(true);
    expect(ladderPicker({ pack_picker: [{ value: 'ruler' }] })).toBe(true);
    // A value saved by versions that defaulted to the ladder shows the grid.
    expect(ladderPicker({ pack_picker: 'ladder' })).toBe(false);
    expect(ladderPicker({ pack_picker: [{ value: 'ladder' }] })).toBe(false);
    expect(ladderPicker({ pack_picker: 'grid' })).toBe(false);
    expect(ladderPicker(undefined)).toBe(false);
    expect(ladderPicker({})).toBe(false);
  });
});

describe('buildPackGrid', () => {
  const pack = (id: string, name: string, price: number) => ({ id, name, price, out: false });

  it('takes «شدة» and «شدات» as one unit and keeps named packs after the sizes', () => {
    const grid = buildPackGrid([
      pack('a', '60 شدات ببجي', 4.99),
      pack('b', '10 شدة ببجي', 1.49),
      pack('c', '1800 شحن شدات', 89.74),
      pack('d', 'رويال باس 1 - 720 شدة ببجي', 46.99),
    ]);
    expect(grid?.sized.map((p) => p.amount)).toEqual([10, 60, 1800]);
    expect(grid?.named.map((p) => p.id)).toEqual(['d']);
  });

  it('counts a bare size («325») in the unit of its neighbours', () => {
    const grid = buildPackGrid([pack('a', '70 شدة ببجي', 10), pack('b', '325', 29.99), pack('c', '180 شدة ببجي', 19.99)]);
    expect(grid?.sized.map((p) => [p.amount, p.unit])).toEqual([
      [70, 'شدة ببجي'],
      [180, 'شدة ببجي'],
      [325, 'شدة ببجي'],
    ]);
  });

  it('keeps every pack by name when the sizes are not one unit', () => {
    const grid = buildPackGrid([pack('a', '100 ماسة', 5), pack('b', '50 دولار', 9), pack('c', '20 بطاقة', 3)]);
    expect(grid.sized).toEqual([]);
    expect(grid.named.map((p) => p.name)).toEqual(['100 ماسة', '50 دولار', '20 بطاقة']);
  });

  it('takes the unit most packs share as the sizes and names the rest (شعبية)', () => {
    const grid = buildPackGrid([
      pack('a', '10,000', 5.96),
      pack('b', '60,000', 20.96),
      pack('c', 'هيلوكبتر فوري 125 K', 89.96),
      pack('d', '1,000,000', 284.96),
      pack('e', '10 كروت دعم شعبية فوري 500 الف', 239.96),
    ]);
    expect(grid.sized.map((p) => p.amount)).toEqual([10000, 60000, 1000000]);
    expect(grid.named.map((p) => p.id)).toEqual(['c', 'e']);
  });

  it('puts a few packs that name the unit among many bare sizes in their place', () => {
    const grid = buildPackGrid([
      pack('a', '325', 29.99), pack('b', '660', 59.99), pack('c', '1,800', 149.99), pack('d', '3,850', 299.99),
      pack('e', '70 شدة ببجي', 6.99), pack('f', '120 شدة ببجي', 9.98), pack('g', '180 شدة ببجي', 14.99),
    ]);
    expect(grid.sized.map((p) => p.amount)).toEqual([70, 120, 180, 325, 660, 1800, 3850]);
    expect(grid.named).toEqual([]);
  });

  it('keeps the names of two packs of one size that differ by more than the size', () => {
    const grid = buildPackGrid([
      pack('a', 'شعبية 10', 1), pack('b', 'شعبية 20', 2), pack('c', 'شعبية 30', 3),
      pack('d', 'شعبية فوري 50', 5), pack('e', 'شعبية جحفلة 50', 5),
    ]);
    expect(grid.sized.map((p) => p.amount)).toEqual([10, 20, 30]);
    expect(grid.named.map((p) => p.id)).toEqual(['d', 'e']);
  });
});

describe('packRarity', () => {
  it('makes the biggest legendary and splits the rest in thirds', () => {
    expect(Array.from({ length: 7 }, (_, i) => packRarity(i, 7))).toEqual(['common', 'common', 'rare', 'rare', 'epic', 'epic', 'legendary']);
    expect(Array.from({ length: 3 }, (_, i) => packRarity(i, 3))).toEqual(['common', 'rare', 'legendary']);
    expect(packRarity(0, 2)).toBeUndefined();
  });
});
