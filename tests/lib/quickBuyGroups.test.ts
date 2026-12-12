import { describe, expect, it } from 'vitest';
import { buildQuickBuyGroups, gameKey, quickBuyGroup } from '../../app/lib/quickBuyGroups';

const cat = (id: number, name: string, subs: ReturnType<typeof cat>[] = []) => ({
  id_: id,
  name,
  url: `https://store.test/x/c${id}`,
  sub_categories: subs,
});

// A store's tree as Salla sends it: sections at the top level and under parents.
const tree = [
  cat(1, 'بطاقات الألعاب', [
    cat(10, 'شدات ببجي نشحنها لك'),
    cat(11, 'أكواد ببجي'),
    cat(12, 'سيارات ببجي'),
    cat(13, 'يلا لودو ذهب'),
  ]),
  cat(2, 'قسطها معنا', [cat(20, 'تقسيط شدات ببجي'), cat(21, 'تقسيط سيارات ببجي'), cat(22, 'تقسيط يلا لودو ذهب')]),
  cat(3, 'خدمات ببجي'),
  cat(4, 'بطاقات ايتونز'),
];

describe('gameKey', () => {
  it('keeps the game and drops how it is sold', () => {
    expect(gameKey('شدات ببجي نشحنها لك')).toBe('ببجي');
    expect(gameKey('أكواد ببجي')).toBe('ببجي');
    expect(gameKey('تقسيط شدات ببجي')).toBe('ببجي');
    expect(gameKey('سيارات ببجي')).toBe('سيارات ببجي');
  });
});

describe('buildQuickBuyGroups', () => {
  const groups = buildQuickBuyGroups(tree, (u) => new URL(u).pathname);

  it('puts the ways to buy one game in one group, cash tabs first', () => {
    const pubg = quickBuyGroup(groups, '10');
    expect(pubg?.tabs.map((t) => t.label)).toEqual(['نشحنها لك', 'أكواد']);
    expect(pubg?.installment).toMatchObject({ id: '20', label: 'تقسيط', url: '/x/c20' });
    expect(quickBuyGroup(groups, '11')).toBe(pubg);
    expect(quickBuyGroup(groups, '20')).toBe(pubg);
  });

  it('pairs a section with its installment page under its own name', () => {
    const cars = quickBuyGroup(groups, '12');
    expect(cars?.tabs).toEqual([{ id: '12', label: 'سيارات ببجي', url: '/x/c12' }]);
    expect(cars?.installment?.id).toBe('21');
    expect(quickBuyGroup(groups, '22')?.tabs[0]?.id).toBe('13');
  });

  it('leaves a section with nothing to pair alone', () => {
    expect(quickBuyGroup(groups, '3')).toBeUndefined();
    expect(quickBuyGroup(groups, '4')).toBeUndefined();
    expect(quickBuyGroup(groups, '999')).toBeUndefined();
    expect(quickBuyGroup(groups, '')).toBeUndefined();
    expect(quickBuyGroup(groups, undefined)).toBeUndefined();
  });
});
