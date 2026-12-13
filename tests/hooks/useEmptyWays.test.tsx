import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const listMock = vi.fn((params: { sourceValue?: string }) =>
  Promise.resolve({ items: params.sourceValue === '2' ? [] : [{ id: 9 }], next: null })
);
vi.mock('@salla.sa/twilight-theme-engine/api/product', () => ({
  product: { list: (p: { sourceValue?: string }) => listMock(p) },
}));

import { useEmptyWays } from '../../app/hooks/useEmptyWays';

const tab = (id: string) => ({ id, label: id, url: `/c${id}` });

describe('useEmptyWays', () => {
  it('finds the other ways whose category has no products, without asking about the shown one', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const group = { tabs: [tab('1'), tab('2')], installment: tab('3') };
    const { result } = renderHook(() => useEmptyWays(group, '1'), { wrapper });
    await waitFor(() => expect([...result.current]).toEqual(['2']));
    expect(listMock.mock.calls.map(([p]) => p.sourceValue).sort()).toEqual(['2', '3']);
  });
});
