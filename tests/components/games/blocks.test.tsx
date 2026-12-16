import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { GamesGrid } from '../../../app/components/games/blocks/GamesGrid';
import { HeroBanner } from '../../../app/components/games/blocks/HeroBanner';
import { InstallmentRail } from '../../../app/components/games/blocks/InstallmentRail';

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, children, className }: { to: string; children?: unknown; className?: string }) => (
    <a href={to} className={className}>
      {children as never}
    </a>
  ),
  Image: (props: Record<string, unknown>) => (
    <img
      alt={String(props.alt ?? '')}
      src={String(props.src ?? '')}
      fetchPriority={props.priority ? 'high' : undefined}
    />
  ),
}));

// The store's categories, read once by the blocks that fill themselves.
let storeCategories: unknown[] = [];
vi.mock('@tanstack/react-query', () => ({
  useQuery: (opts: { enabled?: boolean }) => ({ data: opts.enabled === false ? undefined : storeCategories }),  // Product checks for installment tiles: unknown, so nothing is left out.
  useQueries: () => [],
}));
vi.mock('@salla.sa/twilight-theme-engine/api/category', () => ({
  category: { queries: { list: () => ({ queryKey: ['categories'] }) } },
}));
vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  // The store-colours look: these tests cover the grid without the signature extras.
  useTwilight: () => ({ store: { url: 'https://store.test' }, theme: { settings: { store_look: 'store' } } }),
}));

const cat = (id: number, name: string, extra: Record<string, unknown> = {}) => ({
  id_: id,
  name,
  url: `https://store.test/s/c${id}`,
  image: `${id}.png`,
  ...extra,
});

const tiles = [
  { image: 'a.png', name: 'ببجي', group: 'ألعاب', url: '/pubg/c1' },
  { image: 'b.png', name: 'آيتونز', group: 'بطاقات', badge: 'أكواد', url: '/itunes/c2' },
  { image: 'c.png', name: 'لودو', group: 'ألعاب' },
  { name: 'no image', group: 'ألعاب' },
];

describe('GamesGrid', () => {
  it('server-renders every tile with an image, chips from the groups in order', () => {
    const html = renderToString(<GamesGrid data={{ items: tiles, position: 1 }} />);
    expect(html).toContain('ببجي');
    expect(html).toContain('لودو');
    expect(html).not.toContain('no image');
    const chips = html.match(/<button[^>]*>.*?<\/button>/g)?.map((b) => b.replace(/<[^>]+>/g, ''));
    expect(chips).toEqual(['الكل', 'ألعاب', 'بطاقات']);
  });

  it('hides the other groups when a chip is pressed, without removing them', () => {
    render(<GamesGrid data={{ items: tiles }} />);
    fireEvent.click(screen.getByRole('button', { name: 'بطاقات' }));
    expect(screen.getByText('ببجي').closest('li')?.hidden).toBe(true);
    expect(screen.getByText('آيتونز').closest('li')?.hidden).toBe(false);
    expect(screen.getByText('أكواد')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'الكل' }));
    expect(screen.getByText('ببجي').closest('li')?.hidden).toBe(false);
  });

  it('uses curated tab order, labels and icons without changing tile order or navigation', () => {
    const curated = [tiles[0], { ...tiles[1], group: 'offers', badge_style: [{ value: 'ink' }] }, tiles[2]];
    render(<GamesGrid data={{ items: curated, all_label: 'تصفّح الكل', tabs: [
      { group: 'unused', label: 'فارغ' },
      { group: 'offers', label: 'مختارات', icon: [{ value: 'tag' }] },
      { group: 'offers', label: 'مكرر', icon: 'game' },
      { group: 'ألعاب', label: 'الألعاب', icon: { value: 'apps' } },
    ] }} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['تصفّح الكل', 'مختارات', 'الألعاب']);
    expect(buttons[1].querySelector('path')?.getAttribute('d')).toMatch(/^M3 5v6/);
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['ببجي', 'أكوادآيتونز', 'لودو']);
    fireEvent.click(buttons[1]);
    expect(screen.getByText('ببجي').closest('li')?.hidden).toBe(true);
    expect(screen.getByText('آيتونز').closest('a')?.getAttribute('href')).toBe('/itunes/c2');
    expect(screen.getByText('أكواد').className).toBe('owg__badge owg__badge--ink');
    fireEvent.click(buttons[0]);
    expect(screen.getByText('ببجي').closest('li')?.hidden).toBe(false);
  });

  it("shows a tab's Salla icon when the merchant picked one", () => {
    render(
      <GamesGrid
        data={{ items: tiles, tabs: [{ group: 'ألعاب', label: 'الألعاب', icon: 'sicon-game' }] }}
      />
    );
    const tab = screen.getByRole('button', { name: 'الألعاب' });
    expect(tab.querySelector('.sicon-game')).toBeTruthy();
    expect(tab.querySelector('svg')).toBeNull();
  });

  it("shows every game of a store laid out as a tree over cards picked earlier, unless curated", () => {
    storeCategories = [
      cat(1, 'ألعاب', {
        sub_categories: [
          cat(10, 'ببجي', { sub_categories: [cat(100, 'شدات - نشحنها لك'), cat(101, 'شدات - أكواد')] }),
          cat(11, 'روبلكس'),
        ],
      }),
    ];
    const items = [{ name: 'كرت قديم', image: 'https://cdn.salla.sa/old.png', group: 'تقسيط', badge: 'تقسيط' }];
    try {
      for (const grid_source of [undefined, 'standard', [{ value: 'standard' }]]) {
        const html = renderToString(<GamesGrid data={{ items, grid_source }} />);
        expect(html).toContain('ببجي');
        expect(html).toContain('روبلكس');
        expect(html).not.toContain('كرت قديم');
      }
      const curated = renderToString(<GamesGrid data={{ items, grid_source: 'curated' }} />);
      expect(curated).toContain('كرت قديم');
      expect(curated).not.toContain('روبلكس');
    } finally {
      storeCategories = [];
    }
  });

  it('does not silently inject catalog categories in curated-only mode', () => {
    storeCategories = [cat(3, 'ستيم')];
    try {
      expect(renderToString(<GamesGrid data={{ items: [], grid_source: [{ value: 'curated' }] }} />)).toBe('');
      const html = renderToString(<GamesGrid data={{ items: tiles, grid_source: { value: 'automatic' } }} />);
      expect(html).toContain('ستيم');
      expect(html).not.toContain('ببجي');
    } finally {
      storeCategories = [];
    }
  });

  it('links a tile only when the merchant picked a link', () => {
    render(<GamesGrid data={{ items: tiles }} />);
    expect(screen.getByText('ببجي').closest('a')?.getAttribute('href')).toBe('/pubg/c1');
    expect(screen.getByText('لودو').closest('a')).toBeNull();
  });

  it('renders nothing without items or categories', () => {
    storeCategories = [];
    expect(renderToString(<GamesGrid data={{ items: [] }} />)).toBe('');
  });

  it("fills itself from the store's categories when no tiles are set up", () => {
    storeCategories = [
      cat(1, 'بطاقات الألعاب', {
        sub_categories: [cat(10, 'أكواد ببجي'), cat(11, 'روبلوكس', { image: null }), cat(12, 'فارغ', { products_count: 0 })],
      }),
      cat(2, 'قسطها معنا', { sub_categories: [cat(20, 'تقسيط شدات ببجي')] }),
      cat(3, 'ستيم'),
    ];
    const view = render(<GamesGrid data={{ items: [] }} />);
    // One tile per game, as Abady's home: PUBG's codes and installments are one «ببجي» tile.
    expect(screen.getByText('ببجي').closest('a')?.getAttribute('href')).toBe('/s/c10');
    expect(screen.queryByText('أكواد ببجي')).toBeNull();
    expect(screen.getByText('ستيم')).toBeTruthy();
    // No picture, no tile: the grid never falls back to a letter square.
    expect(screen.queryByText('روبلوكس')).toBeNull();
    expect(view.container.querySelector('.owg__icon b')).toBeNull();
    expect(screen.queryByText('فارغ')).toBeNull();
    // Nothing is read from a category's name: no guessed «أكواد» or «تقسيط» badge.
    expect(view.container.querySelector('.owg__badge')).toBeNull();
    // Abady's chips, then a section outside the games under its parent's name, installments last.
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['الكل', 'ألعاب', 'تطبيقات', 'اتصالات', 'تسوق', 'تقسيط']);
    storeCategories = [];
  });

  it('shows nothing when no category has a picture', () => {
    storeCategories = [cat(1, 'بطاقات', { sub_categories: [cat(10, 'ببجي', { image: null })] })];
    try {
      expect(renderToString(<GamesGrid data={{ items: [] }} />)).toBe('');
    } finally {
      storeCategories = [];
    }
  });
});

describe('HeroBanner', () => {
  const slides = [
    { image: 'hero.png', title: 'ألعابك', description: 'وصف', button_text: 'تصفّح', url: '/c' },
    { image: 'banner.png' },
  ];

  it('loads only the first slide image eagerly', () => {
    const html = renderToString(<HeroBanner data={{ slides }} />);
    expect(html.match(/<img[^>]*fetchpriority="high"/gi)).toHaveLength(1);
    expect(html).toContain('تصفّح');
  });

  it('shows a dot per slide, the first current', () => {
    render(<HeroBanner data={{ slides }} />);
    const dots = screen.getAllByRole('button');
    expect(dots).toHaveLength(2);
    expect(dots[0].getAttribute('aria-current')).toBe('true');
  });

  it('hides the dots for a single slide', () => {
    render(<HeroBanner data={{ slides: [slides[0]] }} />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
});

describe('InstallmentRail', () => {
  it('splits the providers on Arabic and Latin commas', () => {
    render(
      <InstallmentRail
        data={{ title: 'قسم التقسيط', providers: 'تمارا، تابي, مدفوع', items: [{ image: 'x.png', title: 'تقسيط ببجي', url: '/i' }] }}
      />
    );
    // Shown on each card's picture, like a shelf tag.
    const tags = [...document.querySelectorAll('.owi__card .owi__providers em')].map((e) => e.textContent);
    expect(tags).toEqual(['تمارا', 'تابي', 'مدفوع']);
  });
});

describe('InstallmentRail with no cards set up', () => {
  it('shows the store’s installment categories, read from their names', () => {
    storeCategories = [cat(2, 'قسطها معنا', { sub_categories: [cat(20, 'تقسيط شدات ببجي')] }), cat(3, 'يلا لودو')];
    try {
      const html = renderToString(<InstallmentRail data={{ title: 'قسم التقسيط', items: [] }} />);
      expect(html).toContain('تقسيط شدات ببجي');
      expect(html).not.toContain('يلا لودو');
    } finally {
      storeCategories = [];
    }
  });

  it('falls back to them when the cards picked earlier have no picture or a deleted category', () => {
    storeCategories = [
      cat(1, 'تقسيط', { sub_categories: [cat(20, 'ببجي تقسيط'), cat(21, 'يلا لودو تقسيط')] }),
    ];
    const items = [
      { title: 'كرت بلا صورة', url: '/old/c900' },
      { title: 'كرت قسم محذوف', image: 'old.png', url: '/old/c901' },
    ];
    try {
      const html = renderToString(<InstallmentRail data={{ items }} />);
      expect(html).toContain('ببجي تقسيط');
      expect(html).toContain('يلا لودو تقسيط');
      expect(html).not.toContain('كرت');
      const live = renderToString(<InstallmentRail data={{ items: [...items, { title: 'كرت حي', url: '/x/c20' }] }} />);
      expect(live).toContain('كرت حي');
      expect(live).not.toContain('يلا لودو تقسيط');
    } finally {
      storeCategories = [];
    }
  });
});
