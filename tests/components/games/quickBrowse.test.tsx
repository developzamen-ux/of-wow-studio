import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QuickBrowseSheet } from '../../../app/components/games/QuickBrowseSheet';

const cat = (id: number, name: string, extra: Record<string, unknown> = {}) => ({
  id_: id,
  name,
  url: `https://store.test/s/c${id}`,
  image: null,
  ...extra,
});
const tree = [
  cat(1, 'بطاقات الألعاب', { sub_categories: [cat(10, 'شدات ببجي نشحنها لك'), cat(11, 'روبلوكس')] }),
  cat(2, 'بطاقات تسوق', { sub_categories: [cat(20, 'أكواد بطاقات نون')] }),
];

vi.mock('@tanstack/react-query', () => ({
  useQuery: (o: { enabled?: boolean }) => ({ data: o.enabled ? tree : undefined, isPending: !o.enabled }),  // Product checks for installment tiles: unknown, so nothing is left out.
  useQueries: () => [],
}));
vi.mock('@salla.sa/twilight-theme-engine/api/category', () => ({
  category: { queries: { list: () => ({ queryKey: ['categories'] }) } },
}));
vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({ store: { url: 'https://store.test' } }),
}));
vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fallback: string) => fallback }),
}));
vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Image: () => <img alt="" />,
  Link: ({ to, children, onClick }: { to: string; children: ReactNode; onClick?: () => void }) => (
    <a href={to} onClick={onClick}>
      {children}
    </a>
  ),
}));
vi.mock('../../../app/components/common', () => ({
  BottomSheet: ({ open, children }: { open: boolean; children: ReactNode }) => (open ? <div>{children}</div> : null),
}));
vi.mock('../../../app/hooks/useCloseOnDesktop', () => ({ useCloseOnDesktop: () => {} }));

describe('QuickBrowseSheet', () => {
  it('lists every section, filters by chip and by name, and closes on a pick', () => {
    const onClose = vi.fn();
    render(<QuickBrowseSheet open onClose={onClose} />);
    expect(screen.getByText('روبلوكس').closest('a')?.getAttribute('href')).toBe('/s/c11');
    // No badge is guessed from a section's name.
    expect(screen.queryByText('أكواد')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'بطاقات تسوق' }));
    expect(screen.queryByText('روبلوكس')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'الكل' }));

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'ببجي' } });
    expect(screen.getByText('شدات ببجي نشحنها لك')).toBeTruthy();
    expect(screen.queryByText('روبلوكس')).toBeNull();

    fireEvent.click(screen.getByText('شدات ببجي نشحنها لك'));
    expect(onClose).toHaveBeenCalled();
  });

  it('says so when nothing matches', () => {
    render(<QuickBrowseSheet open onClose={() => {}} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'زززز' } });
    expect(screen.getByText('ما لقينا شي بهالاسم.')).toBeTruthy();
  });
});
