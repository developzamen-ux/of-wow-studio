import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { SEARCH_DEBOUNCE_MS, SearchPanel, groupTiles } from '../../../app/components/games/SearchPanel';

const navigate = vi.fn();
vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useNavigate: () => navigate,
  useTwilight: () => ({ store: { url: 'https://store.test' } }),
}));

vi.mock('@salla.sa/twilight-theme-engine/api/category', () => ({
  category: {
    queries: {
      list: () => ({
        queryKey: ['categories'],
        queryFn: () =>
          Promise.resolve([
            {
              id: 1,
              name: 'ألعاب',
              url: 'https://store.test/c1',
              sub_categories: [
                { id: 2, name: 'ببجي', url: 'https://store.test/c2', image: 'https://cdn/p.png' },
                { id: 3, name: 'لودو', url: 'https://store.test/c3' },
              ],
            },
            { id: 4, name: 'رصيد', url: 'https://store.test/c4' },
          ]),
      }),
    },
  },
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Image: ({ src }: { src: string }) => <img src={src} alt="" />,
  Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));

const renderPanel = (term = '') => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SearchPanel term={term} />
    </QueryClientProvider>
  );
};

beforeEach(() => {
  localStorage.clear();
  navigate.mockClear();
});
afterEach(() => vi.useRealTimers());

describe('groupTiles', () => {
  it('keeps the store order under each parent, loose sections last', () => {
    const groups = groupTiles([
      { name: 'أ', url: '/a', group: 'ألعاب' },
      { name: 'ب', url: '/b' },
      { name: 'ج', url: '/c', group: 'تطبيقات' },
      { name: 'د', url: '/d', group: 'ألعاب' },
    ]);
    expect(groups.map((g) => [g.name, g.tiles.map((t) => t.name)])).toEqual([
      ['ألعاب', ['أ', 'د']],
      ['تطبيقات', ['ج']],
      [undefined, ['ب']],
    ]);
  });
});

describe('SearchPanel', () => {
  it('before any words: recent searches and the sections under their parent', async () => {
    localStorage.setItem('ow:recent-searches', JSON.stringify(['ايتونز']));
    const view = renderPanel();
    expect(await view.findByText('ألعاب')).toBeTruthy();
    expect(view.getByText('ايتونز')).toBeTruthy();
    expect(view.getByText('ببجي').closest('a')?.getAttribute('href')).toBe('/c2');
    expect(view.getByText('رصيد')).toBeTruthy();

    fireEvent.click(view.getByRole('button', { name: 'مسح الكل' }));
    expect(view.queryByText('ايتونز')).toBeNull();
  });

  it('follows the typing into ?q= once the shopper pauses, and remembers a search on Enter', async () => {
    vi.useFakeTimers();
    const view = renderPanel();
    const field = view.getByRole('searchbox');
    fireEvent.change(field, { target: { value: 'بب' } });
    fireEvent.change(field, { target: { value: 'ببجي' } });
    expect(navigate).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    });
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(`/search?q=${encodeURIComponent('ببجي')}`, { replace: true });
    expect(localStorage.getItem('ow:recent-searches')).toBeNull();

    fireEvent.submit(field.closest('form')!);
    expect(JSON.parse(localStorage.getItem('ow:recent-searches')!)).toEqual(['ببجي']);
  });

  it('with words: no recent list or sections, and a clear button', () => {
    localStorage.setItem('ow:recent-searches', JSON.stringify(['ايتونز']));
    const view = renderPanel('ببجي');
    expect((view.getByRole('searchbox') as HTMLInputElement).value).toBe('ببجي');
    expect(view.queryByText('ايتونز')).toBeNull();
    fireEvent.click(view.getByRole('button', { name: 'امسح البحث' }));
    expect((view.getByRole('searchbox') as HTMLInputElement).value).toBe('');
  });
});
