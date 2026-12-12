import { describe, expect, it } from 'vitest';
import {
  missingFieldIds,
  fulfilmentOf,
  inputFields,
  optionPacks,
  productProfile,
} from '../../app/lib/productProfile';

// Shapes copied from real store responses (details?with[]=options).
const idField = {
  id: 2090731958,
  name: 'آيدي اللاعب',
  required: true,
  type: 'text',
  placeholder: 'تلقاه تحت اسمك داخل اللعبة',
};

describe('productProfile', () => {
  it('never reads the name: the same name gives nothing without data', () => {
    expect(productProfile({ type: 'product' })).toEqual({ mode: 'product', fields: [] });
    expect(productProfile({})).toEqual({ mode: 'other', fields: [] });
    expect(productProfile({ type: 'service', has_custom_form: true })).toEqual({ mode: 'service', fields: [] });
  });

  it("calls a Salla 'codes' product a code", () => {
    expect(productProfile({ type: 'codes' })).toMatchObject({ mode: 'code', fulfilment: 'code' });
  });

  it('shows the fields Salla sends, and does not call them a direct top-up', () => {
    const p = productProfile({ type: 'service', has_custom_form: true, options: [idField] });
    expect(p.mode).toBe('service');
    expect(p.fulfilment).toBeUndefined();
    expect(p.fields).toEqual([
      { id: '2090731958', label: 'آيدي اللاعب', hint: 'تلقاه تحت اسمك داخل اللعبة', required: true },
    ]);
  });

  it('reads a required date the same way as a text field', () => {
    const date = { id: 5, name: 'تاريخ الحجز', type: 'date', required: true };
    expect(productProfile({ type: 'service', options: [date] }).fields).toEqual([
      { id: '5', label: 'تاريخ الحجز', required: true },
    ]);
  });

  it('decides nothing from the name: renaming changes no answer', () => {
    const data = { type: 'codes', price: 10, options: [idField] };
    const a = productProfile({ ...data, name: '325 شدة ببجي' });
    const b = productProfile({ ...data, name: 'بطاقة هدايا' });
    expect(a).toEqual(b);
  });

  it('does not take a one-value dropdown warning for an ID field', () => {
    const warning = { id: 1, name: 'ضع هنا ID حسابك', type: 'single-option', required: true };
    expect(productProfile({ type: 'service', options: [warning] }).fields).toEqual([]);
  });

  it('keeps wallet, bundle and digital from their own flags', () => {
    expect(productProfile({ is_wallet_gift_card: true }).mode).toBe('wallet');
    expect(productProfile({ type: 'group_products' }).mode).toBe('bundle');
    expect(productProfile({ type: 'digital' }).mode).toBe('digital');
  });
});

describe('fulfilmentOf', () => {
  it("lets the merchant's choice win, and keeps Salla's data on auto", () => {
    const code = productProfile({ type: 'codes' });
    expect(fulfilmentOf(code, 'direct')).toBe('direct');
    expect(fulfilmentOf(code, 'auto')).toBe('code');
    expect(fulfilmentOf(productProfile({ type: 'service' }), undefined)).toBeUndefined();
  });
});

describe('missingFieldIds', () => {
  it('finds the required field without an answer and ignores the optional one', () => {
    const fields = inputFields([idField, { id: 2, name: 'ملاحظة', type: 'textarea', required: false }]);
    expect(missingFieldIds(fields, {})).toEqual(['2090731958']);
    expect(missingFieldIds(fields, { '2090731958': '   ' })).toEqual(['2090731958']);
    expect(missingFieldIds(fields, { '2090731958': '5150' })).toEqual([]);
  });
});

describe('optionPacks', () => {
  const amounts = {
    id: 7,
    name: 'الكمية',
    type: 'single-option',
    required: true,
    details: [
      { id: 71, name: '60', additional_price: 0, is_out: false },
      { id: 72, name: '325', additional_price: 20, is_out: false },
      { id: 73, name: '660', additional_price: 45, is_out: true },
    ],
  };

  it("prices each pack from its Salla SKU when the product has them", () => {
    const skus = [
      { price: { amount: 115 }, related_option_values: [71] },
      { price: { amount: 230 }, related_option_values: [72] },
      { price: { amount: 300 }, stock_quantity: 0, unlimited_quantity: false, related_option_values: [73] },
    ];
    const zero = { ...amounts, details: amounts.details.map((d) => ({ ...d, additional_price: 0, is_out: false })) };
    expect(optionPacks({ price: 115, options: [zero], skus }).map((p) => [p.price, p.out])).toEqual([
      [115, false],
      [230, false],
      [300, true],
    ]);
  });

  it("reads the packs from the product's one required choice, priced by Salla", () => {
    expect(optionPacks({ price: 4, options: [amounts, idField] })).toEqual([
      { optionId: '7', valueId: '71', name: '60', price: 4, out: false },
      { optionId: '7', valueId: '72', name: '325', price: 24, out: false },
      { optionId: '7', valueId: '73', name: '660', price: 49, out: true },
    ]);
  });

  it('does not quote a product price for a missing SKU, or replace an explicit zero SKU price', () => {
    const values = { ...amounts, details: amounts.details.slice(0, 2) };
    const first = { price: { amount: 0 }, stock_quantity: -1, related_option_values: [71] };
    const second = { price: { amount: 18 }, stock_quantity: 0, related_option_values: [72] };
    expect(optionPacks({ price: 4, options: [values], skus: [first] })).toEqual([]);
    expect(optionPacks({ price: 4, options: [values], skus: [first, second] }).map((p) => [p.price, p.out])).toEqual([[0, false], [18, true]]);
  });

  it('makes up nothing when there is no such choice', () => {
    expect(optionPacks({ price: 4 })).toEqual([]);
    expect(optionPacks({ price: 4, options: [idField] })).toEqual([]);
    expect(optionPacks({ price: 4, options: [{ ...amounts, details: amounts.details.slice(0, 1) }] })).toEqual([]);
    expect(optionPacks({ price: 4, options: [amounts, { ...amounts, id: 8 }] })).toEqual([]);
  });
});
