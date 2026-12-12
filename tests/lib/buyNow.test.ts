import { describe, expect, it } from 'vitest';
import { missingRequired, readFilledForm } from '../../app/lib/buyNow';

const product = {
  options: [
    { id: 2090731958, required: true },
    { id: 7, required: true },
    { id: 9, required: false },
  ],
};

describe('readFilledForm', () => {
  it("reads Salla's option fields and the quantity", () => {
    const filled = readFilledForm(
      [
        ['id', '987355813'],
        ['options[2090731958]', ' 5150 '],
        ['options[7]', '71'],
        ['options[8][]', '81'],
        ['options[8][]', '82'],
        ['options[9]', '  '],
      ],
      '2'
    );
    expect(filled).toEqual({ quantity: 2, options: { '2090731958': '5150', '7': '71', '8': ['81', '82'] } });
  });

  it('falls back to one item', () => {
    expect(readFilledForm([], undefined).quantity).toBe(1);
    expect(readFilledForm([['quantity', '0']]).quantity).toBe(1);
  });
});

describe('missingRequired', () => {
  it('holds buy now until every required option has a value, whatever its name', () => {
    expect(missingRequired(product, readFilledForm([]))).toEqual(['2090731958', '7']);
    expect(missingRequired(product, readFilledForm([['options[7]', '71']]))).toEqual(['2090731958']);
    expect(
      missingRequired(product, readFilledForm([['options[7]', '71'], ['options[2090731958]', '5150']]))
    ).toEqual([]);
  });

  it('asks nothing of a product without required options', () => {
    expect(missingRequired({}, readFilledForm([]))).toEqual([]);
  });
});
