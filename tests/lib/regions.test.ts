import { describe, it, expect } from 'vitest';
import { isRegionSet, regionFlag } from '../../app/lib/regions';

describe('regions', () => {
  it('flags country-named sections', () => {
    expect(regionFlag('سعودي')).toBe('🇸🇦');
    expect(regionFlag('أمريكي')).toBe('🇺🇸');
    expect(regionFlag('امريكي')).toBe('🇺🇸');
    expect(regionFlag('Global')).toBe('🌐');
    expect(regionFlag('نون')).toBeUndefined();
  });

  it('is a country set only when every section is a country with no sections of its own', () => {
    expect(isRegionSet([{ name: 'سعودي' }, { name: 'أمريكي' }])).toBe(true);
    expect(isRegionSet([{ name: 'سعودي' }])).toBe(false);
    expect(isRegionSet([{ name: 'نون' }, { name: 'امازون' }])).toBe(false);
    expect(isRegionSet([{ name: 'سعودي' }, { name: 'أمريكي', sub_categories: [{}] }])).toBe(false);
  });
});
