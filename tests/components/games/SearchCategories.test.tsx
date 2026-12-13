import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SearchCategories } from '../../../app/components/games/SearchCategories';

vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: [
  { name: 'Games', sub_categories: [
    { name: 'أكواد ببجي', url: '/c12' },
    { name: 'Empty section', url: '/c13', products_count: 0 },
  ] },
  { name: 'Other category', url: '/c14' },
] }) }));
vi.mock('@salla.sa/twilight-theme-engine/api/category', () => ({
  category: { queries: { list: () => ({}) } },
}));
vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));
vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_key: string, fallback: string) => fallback }),
}));
vi.mock('../../../app/hooks/useStorePath', () => ({ useStorePath: () => (url: string) => url }));

describe('SearchCategories', () => {
  it('uses only real catalog sections for blank or no-match shortcuts', () => {
    const { rerender } = render(<SearchCategories query="" showBrowse />);
    expect(screen.getByRole('heading', { name: 'Browse categories' })).toBeTruthy();
    expect(screen.getAllByRole('link').map((e) => e.getAttribute('href'))).toEqual(['/c12', '/c14']);
    rerender(<SearchCategories query="no matches" showBrowse />);
    expect(screen.queryByText('Empty section')).not.toBeTruthy();
    expect(screen.getAllByRole('link')).toHaveLength(2);
  });

  it('prefers matching sections and never labels unrelated shortcuts as matches', () => {
    const { rerender } = render(<SearchCategories query="ببجي" showBrowse />);
    expect(screen.getByRole('heading', { name: 'Categories matching your search' })).toBeTruthy();
    expect(screen.getAllByRole('link')).toHaveLength(1);
    rerender(<SearchCategories query="no matches" />);
    expect(screen.queryByRole('region')).not.toBeTruthy();
  });
});
