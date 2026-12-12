import { describe, expect, it } from 'vitest';
import {
  fieldsComplete,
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
    expect(productProfile({ type: 'product' })).toEqual({ mode: 'other', fields: [] });
    expect(productProfile({ type: 'service', has_custom_form: true })).toEqual({ mode: 'service', fields: [] });
  });

  it("calls a Salla 'codes' product a code", () => {
    expect(productProfile({ type: 'codes' })).toMatchObject({ mode: 'code', fulfilment: 'code' });
  });

  it('calls a product with a text field to fill a direct top-up, with the field as the merchant wrote it', () => {
    const p = productProfile({ type: 'service', has_custom_form: true, options: [idField] });
    expect(p.mode).toBe('topup');
    expect(p.fulfilment).toBe('direct');
    expect(p.fields).toEqual([
      { id: '2090731958', label: 'آيدي اللاعب', hint: 'تلقاه تحت اسمك داخل اللعبة', required: true },
    ]);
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

describe('fieldsComplete', () => {
  it('waits for every required field', () => {
    const fields = inputFields([idField, { id: 2, name: 'ملاحظة', type: 'textarea', required: false }]);
    expect(fieldsComplete(fields, {})).toBe(false);
    expect(fieldsComplete(fields, { '2090731958': '   ' })).toBe(false);
    expect(fieldsComplete(fields, { '2090731958': '5150' })).toBe(true);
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

  it("reads the packs from the product's one required choice, priced by Salla", () => {
    expect(optionPacks({ price: 4, options: [amounts, idField] })).toEqual([
      { optionId: '7', valueId: '71', name: '60', price: 4, out: false },
      { optionId: '7', valueId: '72', name: '325', price: 24, out: false },
      { optionId: '7', valueId: '73', name: '660', price: 49, out: true },
    ]);
  });

  it('makes up nothing when there is no such choice', () => {
    expect(optionPacks({ price: 4 })).toEqual([]);
    expect(optionPacks({ price: 4, options: [idField] })).toEqual([]);
    expect(optionPacks({ price: 4, options: [{ ...amounts, details: amounts.details.slice(0, 1) }] })).toEqual([]);
    expect(optionPacks({ price: 4, options: [amounts, { ...amounts, id: 8 }] })).toEqual([]);
  });
});
