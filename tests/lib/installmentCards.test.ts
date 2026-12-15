import { describe, expect, it } from 'vitest';
import { installmentCards } from '../../app/components/games/blocks/InstallmentRail';

const img = 'https://cdn.salla.sa/x.png';
describe('installment band with no cards picked', () => {
  it('lists the store’s installment categories, not their sections again; a holder («منتجات التقسيط») gives its games', () => {
    const cards = installmentCards([
      { name: 'ببجي نشحنها لك', url: '/c1', image: img },
      { name: 'ببجي نشحنها لك - تقسيط', url: '/c2', image: img },
      { name: 'يلا لودو - تقسيط', url: '/c3', image: img, sub_categories: [{ name: 'يلا لودو -نشحنها لك - تقسيط', url: '/c4', image: img }] },
      { name: 'منتجات التقسيط', url: '/c5', image: img, sub_categories: [{ name: 'تقسيط شدات ببجي', url: '/c6', image: img }] },
      { name: 'شعبية ببجي اقساط', url: '/c7' },
    ]);
    // One with no picture still gets its card (Salla's preview store has no pictures).
    expect(cards.map((c) => c.url)).toEqual(['/c2', '/c3', '/c6', '/c7']);
    expect(cards[3].image).toBeUndefined();
  });
});
