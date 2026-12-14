import { describe, expect, it } from 'vitest';
import { packUnits } from '../../app/lib/packUnits';

describe('pack units', () => {
  it('splits gems and gold, folding the spellings', () => {
    const units = packUnits(['830 ماسة', '2,320 ماسة', '1,687,020 ذهب', '292,200 ذهب', '5,150 الماس']);
    expect(units?.map((u) => [u.label, u.indexes])).toEqual([
      ['ماسة', [0, 1, 4]],
      ['ذهب', [2, 3]],
    ]);
  });

  it('leaves one unit, odd names and a lone pack alone', () => {
    expect(packUnits(['10 شدة', '60 شدة', '325 شدات', '660 شدة'])).toBeUndefined();
    expect(packUnits(['Monthly Epic Bundle', '7502 ماسة', '2976 ماسة', '1446 ماسة'])).toBeUndefined();
    expect(packUnits(['830 ماسة', '2,320 ماسة', '3,150 ماسة', '1,687,020 ذهب'])).toBeUndefined();
    expect(packUnits(['325', '660', '1320', '3850'])).toBeUndefined();
  });
});
