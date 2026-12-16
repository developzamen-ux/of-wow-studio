import { describe, it, expect } from 'vitest';
import { leafIds, pruneEmpty } from '../../app/lib/liveCategories';

const cat = (id: number, name: string, kids?: unknown[]) => ({ id: `h${id}`, id_: id, name, url: `/c${id}`, ...(kids ? { sub_categories: kids } : {}) });

const store = [
  cat(1, 'ألعاب', [cat(10, 'ببجي', [cat(100, 'شدات'), cat(101, 'بدلات')]), cat(11, 'جاكو')]),
  cat(2, 'متاجر التطبيقات', [cat(20, 'ايتونز', [cat(200, 'سعودي'), cat(201, 'أمريكي')]), cat(21, 'قوقل بلاي', [cat(210, 'سعودي'), cat(211, 'أمريكي')])]),
  cat(3, 'اتصالات', [cat(30, 'STC')]),
  cat(4, 'جميع المنتجات'),
];

describe('live categories', () => {
  it('checks only the categories with no sections of their own', () => {
    expect(leafIds(store)).toEqual(['100', '101', '11', '200', '201', '210', '211', '30', '4']);
  });

  it('leaves out every empty category, a parent left with nothing, and a whole empty section', () => {
    const live = pruneEmpty(store, new Set(['101', '201', '210', '211', '30', '4']));
    expect(live.map((c) => c.name)).toEqual(['ألعاب', 'متاجر التطبيقات']);
    const apps = live[1].sub_categories as Array<{ name: string; sub_categories: Array<{ name: string }> }>;
    expect(apps.map((c) => c.name)).toEqual(['ايتونز']);
    expect(apps[0].sub_categories.map((c) => c.name)).toEqual(['سعودي']);
    const pubg = (live[0].sub_categories as Array<{ sub_categories: Array<{ name: string }> }>)[0];
    expect(pubg.sub_categories.map((c) => c.name)).toEqual(['شدات']);
  });

  it('keeps the list as it is until a check says a category is empty', () => {
    expect(pruneEmpty(store, new Set())).toBe(store);
  });
});
