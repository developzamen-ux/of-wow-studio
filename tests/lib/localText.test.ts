import { describe, expect, it } from 'vitest';
import { localText } from '../../app/lib/localText';

describe('localText', () => {
  it('reads a plain string as it is', () => {
    expect(localText('  عرض اليوم ', 'en')).toBe('عرض اليوم');
  });

  it("picks the shopper's language from a two-language value", () => {
    const v = { ar: 'ابحث عن لعبتك', en: 'Find your game' };
    expect(localText(v, 'en')).toBe('Find your game');
    expect(localText(v, 'ar')).toBe('ابحث عن لعبتك');
  });

  it('falls back to Arabic, then to any filled language', () => {
    expect(localText({ ar: 'عربي', en: '' }, 'en')).toBe('عربي');
    expect(localText({ en: 'Only English' }, 'ar')).toBe('Only English');
  });

  it('gives nothing for empty or odd values', () => {
    expect(localText(undefined, 'ar')).toBe('');
    expect(localText(['x'], 'ar')).toBe('');
    expect(localText({ ar: 5 }, 'ar')).toBe('');
  });
});
