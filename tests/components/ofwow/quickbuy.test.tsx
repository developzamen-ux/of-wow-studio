import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { QuickBuy, isQuickBuyListing } from '../../../app/components/ofwow/QuickBuy';

const detailMock = vi.fn((id: string) => Promise.resolve({ id: Number(id), name: `details ${id}` }));

vi.mock('@salla.sa/twilight-theme-engine/api/product', () => ({
  product: {
    queries: {
      list: (params: Record<string, unknown>) => ({
        queryKey: ['products', 'list', params],
        queryFn: () => Promise.resolve({ items: [], next: null }),
      }),
      detail: (id: string) => ({
        queryKey: ['products', 'detail', id],
        queryFn: () => detailMock(id),
      }),
    },
  },
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Breadcrumb: () => <nav data-testid="crumb" />,
  Image: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

vi.mock('@salla.sa/twilight-theme-engine/hooks/useMoney', () => ({
  useMoney: () => ({ format: (v: number) => `${v} SAR` }),
}));

vi.mock('../../../app/components/product/AddToCartForm', () => ({
  AddToCartForm: ({ product }: { product: { name: string } }) => (
    <form data-testid="buy-form">{product.name}</form>
  ),
}));

const item = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  name: `${id * 10} شدة`,
  type: 'codes',
  status: 'sale',
  price: id,
  sale_price: null,
  regular_price: id,
  url: `/p${id}`,
  image: { url: `/img${id}.png` },
  ...extra,
});

const data = (products: unknown[]) =>
  ({
    page: { title: 'ببجي', slug: 'pubg' },
    source: { type: 'categories', value: '55', entity: { id: 55, name: 'ببجي', url: '/c55' } },
    query: { sort: '' },
    products,
    pagination: { next: null },
  }) as never;

function renderQuickBuy(products: unknown[]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const wrap = (node: ReactNode) => <QueryClientProvider client={client}>{node}</QueryClientProvider>;
  return render(wrap(<QuickBuy {...data(products)} />));
}

describe('isQuickBuyListing', () => {
  it('is on for a category of digital products', () => {
    expect(isQuickBuyListing({}, data([item(1), item(2, { type: 'digital' })]))).toBe(true);
  });

  it('is off when a product is physical, the list is empty, or the merchant turns it off', () => {
    expect(isQuickBuyListing({}, data([item(1), item(2, { type: 'product' })]))).toBe(false);
    expect(isQuickBuyListing({}, data([]))).toBe(false);
    expect(isQuickBuyListing({ ofwow_quickbuy: false }, data([item(1)]))).toBe(false);
  });

  it('is off outside categories (search, offers…)', () => {
    const search = { ...(data([item(1)]) as object), source: { type: 'search' } };
    expect(isQuickBuyListing({}, search as never)).toBe(false);
  });
});

describe('QuickBuy', () => {
  it('lists every amount with its price and loads the first one’s buy form', async () => {
    const view = renderQuickBuy([item(1), item(2)]);
    const options = view.getAllByRole('button');
    expect(options.map((b) => b.textContent)).toEqual(['10 شدة1 SAR', '20 شدة2 SAR']);
    expect(options[0].getAttribute('aria-pressed')).toBe('true');
    expect(await view.findByTestId('buy-form')).toHaveProperty('textContent', 'details 1');
  });

  it('skips a sold-out amount and disables it', async () => {
    const view = renderQuickBuy([item(1, { status: 'out' }), item(2)]);
    const [out, next] = view.getAllByRole('button');
    expect(out).toHaveProperty('disabled', true);
    expect(out.textContent).toContain('نفذت الكمية');
    expect(next.getAttribute('aria-pressed')).toBe('true');
    expect((await view.findByTestId('buy-form')).textContent).toBe('details 2');
  });

  it('switches the buy form to the amount the shopper picks', async () => {
    const view = renderQuickBuy([item(1), item(2)]);
    await view.findByTestId('buy-form');
    fireEvent.click(view.getAllByRole('button')[1]);
    expect(view.getAllByRole('button')[1].getAttribute('aria-pressed')).toBe('true');
    expect(await view.findByText('details 2')).toBeTruthy();
  });
});
