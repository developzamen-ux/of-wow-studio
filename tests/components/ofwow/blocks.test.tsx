import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { GamesGrid } from '../../../app/components/ofwow/blocks/GamesGrid';
import { HeroBanner } from '../../../app/components/ofwow/blocks/HeroBanner';
import { InstallmentRail } from '../../../app/components/ofwow/blocks/InstallmentRail';
import { TrustStrip } from '../../../app/components/ofwow/blocks/TrustStrip';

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
    const chips = html.match(/<button[^>]*>([^<]+)<\/button>/g)?.map((b) => b.replace(/<[^>]+>/g, ''));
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

  it('links a tile only when the merchant picked a link', () => {
    render(<GamesGrid data={{ items: tiles }} />);
    expect(screen.getByText('ببجي').closest('a')?.getAttribute('href')).toBe('/pubg/c1');
    expect(screen.getByText('لودو').closest('a')).toBeNull();
  });

  it('renders nothing without items', () => {
    expect(renderToString(<GamesGrid data={{ items: [] }} />)).toBe('');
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
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toContain('تابي');
    expect(screen.getByText('تمارا')).toBeTruthy();
    expect(screen.getByText('مدفوع')).toBeTruthy();
  });
});

describe('TrustStrip', () => {
  it('renders the titled items only', () => {
    render(<TrustStrip data={{ items: [{ title: 'شحن فوري', text: 'دقائق' }, { text: 'بلا عنوان' }] }} />);
    expect(screen.getByText('شحن فوري')).toBeTruthy();
    expect(screen.queryByText('بلا عنوان')).toBeNull();
  });
});
