import { describe, it, expect } from 'vitest';
import { canShareFields, cartForms, missingShared, sharedFields } from '../../app/lib/multiPick';

const idField = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  name: 'آيدي اللاعب',
  type: 'text',
  required: true,
  placeholder: 'أرقام فقط',
  ...extra,
});

describe('multiPick', () => {
  it('merges the same field of every pack into one input, by label and type', () => {
    const fields = sharedFields([
      { id: 1, options: [idField(11)] },
      { id: 2, options: [idField(22, { name: ' آيدي  اللاعب ' })] },
      { id: 3, options: [idField(33, { name: 'ملاحظة', type: 'textarea', required: false })] },
    ]);
    expect(fields).toHaveLength(2);
    expect(fields[0]).toMatchObject({ label: 'آيدي اللاعب', hint: 'أرقام فقط', required: true, ids: { '1': '11', '2': '22' } });
    expect(fields[1]).toMatchObject({ type: 'textarea', required: false, ids: { '3': '33' } });
  });

  it('sends one answer to each pack under its own option id, with its quantity', () => {
    const fields = sharedFields([
      { id: 1, options: [idField(11)] },
      { id: 2, options: [idField(22)] },
      { id: 3, options: [] },
    ]);
    const values = { [fields[0].key]: ' 5123 ' };
    expect(cartForms([{ id: '1', quantity: 2 }, { id: '2', quantity: 0 }, { id: '3', quantity: 1 }], fields, values)).toEqual([
      { id: '1', quantity: 2, options: { '11': '5123' } },
      { id: '2', quantity: 1, options: { '22': '5123' } },
      { id: '3', quantity: 1, options: {} },
    ]);
  });

  it('holds the add while a required shared field is empty', () => {
    const fields = sharedFields([{ id: 1, options: [idField(11)] }]);
    expect(missingShared(fields, {})).toEqual([fields[0].key]);
    expect(missingShared(fields, { [fields[0].key]: '  ' })).toEqual([fields[0].key]);
    expect(missingShared(fields, { [fields[0].key]: '1' })).toEqual([]);
  });

  it('keeps a pack with a required list (a server, a variant) for its own page', () => {
    expect(canShareFields({ id: 1, options: [idField(11)] })).toBe(true);
    expect(canShareFields({ id: 1, options: [{ id: 5, type: 'radio', required: true }] })).toBe(false);
    expect(canShareFields({ id: 1, options: [{ id: 5, type: 'radio', required: false }] })).toBe(true);
    expect(canShareFields({ id: 1, options: [{ id: 5, type: 'image', required: true }] })).toBe(false);
  });
});
