import { describe, it, expect } from 'vitest';
import { quickBuyGroup } from '../../app/lib/quickBuyGroups';

describe('quickBuyGroup', () => {
  it('finds the PUBG group from either tab or its installment page', () => {
    const fromTab = quickBuyGroup('809743094');
    expect(fromTab?.tabs.map((t) => t.label)).toEqual(['نشحنها لك', 'أكواد']);
    expect(quickBuyGroup('485612031')).toBe(fromTab);
  });

  it('has no group for an unknown or empty id', () => {
    expect(quickBuyGroup('999')).toBeUndefined();
    expect(quickBuyGroup('')).toBeUndefined();
    expect(quickBuyGroup(undefined)).toBeUndefined();
  });
});
