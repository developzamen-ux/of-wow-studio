import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { QuickBuy, amountLabel, isQuickBuyListing } from '../../../app/components/games/QuickBuy';

const listMock = vi.fn((_params: { cursor?: string | null }) =>
  Promise.resolve({ items: [] as unknown[], next: null as string | null })
);
const detailMock = vi.fn((id: string) => Promise.resolve({ id: Number(id), name: `details ${id}` }));

vi.mock('@salla.sa/twilight-theme-engine/api/product', () => ({
  parseNextPageToken: (next: string) => ({ cursor: next }),
  product: {
    list: (params: { cursor?: string | null }) => listMock(params),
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

// The store's categories, which group the tabs. None here: these tests are about one list.
const categoriesMock = vi.fn(() => Promise.resolve([] as unknown[]));
vi.mock('@salla.sa/twilight-theme-engine/api/category', () => ({
  category: {
    queries: { list: () => ({ queryKey: ['categories', 'list'], queryFn: () => categoriesMock() }) },
  },
}));

vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({ store: { url: 'https://store.test' } }),
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Breadcrumb: () => <nav data-testid="crumb" />,
  Image: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
  Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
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

const data = (products: unknown[], next: string | null = null) =>
  ({
    page: { title: 'ببجي', slug: 'pubg' },
    source: { type: 'categories', value: '55', entity: { id: 55, name: 'ببجي', url: '/c55' } },
    query: { sort: '' },
    products,
    pagination: { next },
  }) as never;

const amounts = (view: ReturnType<typeof render>) =>
  Array.from(view.container.querySelectorAll<HTMLButtonElement>('.owq-option'));
const shown = (view: ReturnType<typeof render>) =>
  amounts(view).map((b) =>
    Array.from(b.querySelectorAll(':scope > :not(.sr-only)'))
      .map((e) => e.textContent)
      .join(' ')
  );

function renderQuickBuy(products: unknown[], next: string | null = null) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const wrap = (node: ReactNode) => <QueryClientProvider client={client}>{node}</QueryClientProvider>;
  return render(wrap(<QuickBuy {...data(products, next)} />));
}

describe('isQuickBuyListing', () => {
  it('is on for a category of digital products', () => {
    expect(isQuickBuyListing({}, data([item(1), item(2, { type: 'digital' })]))).toBe(true);
  });

  it('is off when a product is physical, the list is empty, or the merchant turns it off', () => {
    expect(isQuickBuyListing({}, data([item(1), item(2, { type: 'product' })]))).toBe(false);
    expect(isQuickBuyListing({}, data([]))).toBe(false);
    expect(isQuickBuyListing({ quick_buy: false }, data([item(1)]))).toBe(false);
  });

  it('is off outside categories (search, offers…)', () => {
    const search = { ...(data([item(1)]) as object), source: { type: 'search' } };
    expect(isQuickBuyListing({}, search as never)).toBe(false);
  });
});

describe('QuickBuy', () => {
  it('lists every amount with its price and loads the first one’s buy form', async () => {
    const view = renderQuickBuy([item(1), item(2)]);
    const options = amounts(view);
    expect(shown(view)).toEqual(['10 1 SAR', '20 2 SAR']);
    expect(options[0].textContent).toContain('10 شدة');
    expect(options[0].getAttribute('aria-pressed')).toBe('true');
    expect(await view.findByTestId('buy-form')).toHaveProperty('textContent', 'details 1');
  });

  it('skips a sold-out amount, disables it and lists it after the rest', async () => {
    const view = renderQuickBuy([item(1, { status: 'out' }), item(2)]);
    const [next, out] = amounts(view);
    expect(out).toHaveProperty('disabled', true);
    expect(out.textContent).toContain('نفذت الكمية');
    expect(next.getAttribute('aria-pressed')).toBe('true');
    expect((await view.findByTestId('buy-form')).textContent).toBe('details 2');
  });

  it('switches the buy form to the amount the shopper picks', async () => {
    const view = renderQuickBuy([item(1), item(2)]);
    await view.findByTestId('buy-form');
    fireEvent.click(amounts(view)[1]);
    expect(amounts(view)[1].getAttribute('aria-pressed')).toBe('true');
    expect(await view.findByText('details 2')).toBeTruthy();
  });

  it('lists the amounts cheapest first', () => {
    const view = renderQuickBuy([item(3), item(1), item(2)]);
    expect(shown(view)).toEqual(['10 1 SAR', '20 2 SAR', '30 3 SAR']);
  });

  it('loads every page of a long category, following each cursor', async () => {
    listMock.mockImplementation(({ cursor }) =>
      Promise.resolve(
        cursor
          ? { items: [item(3)], next: null }
          : { items: [item(1), item(2)], next: 'page-2' }
      )
    );
    const view = renderQuickBuy([item(1)], 'page-2');
    await view.findByText('30 شدة');
    expect(shown(view)).toEqual(['10 1 SAR', '20 2 SAR', '30 3 SAR']);
    expect(listMock.mock.calls.map(([p]) => p.cursor)).toEqual([undefined, 'page-2']);
  });

  it('starts on the cheapest pack of the whole list once the later pages arrive', async () => {
    listMock.mockImplementation(() =>
      Promise.resolve({ items: [item(5), item(2)], next: null })
    );
    const view = renderQuickBuy([item(5)], 'page-2');
    await view.findByText('details 2');
    const picked = amounts(view).find((b) => b.getAttribute('aria-pressed') === 'true');
    expect(picked?.textContent).toContain('20 شدة');
  });

  it('confirms the total and names the pack, and the player ID when the pack asks for one', async () => {
    detailMock.mockImplementationOnce((id: string) =>
      Promise.resolve({
        id: Number(id),
        name: `details ${id}`,
        options: [{ id: 1, name: 'آيدي اللاعب', type: 'text', required: true }],
      } as never)
    );
    const view = renderQuickBuy([item(1)]);
    const confirm = view.container.querySelector('.owq-confirm')!;
    expect(confirm.textContent).toContain('1 SAR');
    // A code until the details say the pack asks for an ID.
    expect(confirm.textContent).toContain('الكود يوصلك فورًا');
    await view.findByTestId('buy-form');
    expect(confirm.textContent).toContain('نشحن 10 شدة على الآيدي اللي تكتبه');
  });

  it("asks for the ID when the pack is a service with Salla's custom form", async () => {
    detailMock.mockImplementationOnce((id: string) =>
      Promise.resolve({ id: Number(id), name: `details ${id}`, type: 'service', has_custom_form: true } as never)
    );
    const view = renderQuickBuy([item(1, { type: 'service' })]);
    await view.findByTestId('buy-form');
    const confirm = view.container.querySelector('.owq-confirm')!;
    expect(confirm.textContent).toContain('نشحن 10 شدة على الآيدي اللي تكتبه بعد الإضافة للسلة');
    expect(view.container.querySelector('.owq-idhelp')).toBeTruthy();
  });

  it('strikes the old price only for a real discount', () => {
    const view = renderQuickBuy([
      item(1, { sale_price: 1, regular_price: 1 }),
      item(2, { sale_price: 1.5, regular_price: 2 }),
    ]);
    const [same, cut] = amounts(view);
    expect(same.querySelector('s')).toBeNull();
    expect(cut.querySelector('s')?.textContent).toBe('2 SAR');
  });

  it('offers the sections of a parent category instead of mixing their amounts', () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const parent = {
      ...(data([item(1), item(2)]) as object),
      source: {
        type: 'categories',
        value: '9',
        entity: {
          id: 9,
          name: 'بطاقات الألعاب',
          url: '/c9',
          sub_categories: [
            { id: 1, name: 'ببجي', url: '/pubg/c1' },
            { id: 2, name: 'روبلوكس', url: '/roblox/c2' },
          ],
        },
      },
    };
    const view = render(
      <QueryClientProvider client={client}>
        <QuickBuy {...(parent as never)} />
      </QueryClientProvider>
    );
    expect(amounts(view)).toHaveLength(0);
    const links = Array.from(view.container.querySelectorAll('.owq-subs a'));
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['ببجي', '/pubg/c1'],
      ['روبلوكس', '/roblox/c2'],
    ]);
  });

  it('asks in the packs\' own unit', () => {
    const view = renderQuickBuy([item(1), item(2)]);
    expect(view.container.querySelector('#owq-pick')?.textContent).toBe('1اختر الفئة كم شدة تبي؟');
  });

  it('keeps full names for gift cards that are not number packs', () => {
    const view = renderQuickBuy([
      item(1, { name: 'بطاقة أمازون 50 ريال' }),
      item(2, { name: 'بطاقة نون 100 ريال' }),
    ]);
    expect(shown(view)).toEqual(['بطاقة أمازون 50 ريال 1 SAR', 'بطاقة نون 100 ريال 2 SAR']);
    expect(view.container.querySelector('#owq-pick')?.textContent).toBe('1اختر الفئة أي بطاقة تبي؟');
  });

  it('shortens gift card names to what tells them apart', () => {
    const view = renderQuickBuy([
      item(1, { name: 'بطاقة أمازون سعودي 50 ريال' }),
      item(2, { name: 'بطاقة أمازون سعودي 100ريال' }),
      item(3, { name: 'بطاقة أمازون سعودي 200 ريال' }),
    ]);
    expect(shown(view)).toEqual(['50 ريال 1 SAR', '100 ريال 2 SAR', '200 ريال 3 SAR']);
  });

  it('shows a dozen named packs, then all of them on request', () => {
    const view = renderQuickBuy(
      Array.from({ length: 15 }, (_, i) => item(i + 1, { name: `بدلة رقم ${i + 1}` }))
    );
    expect(amounts(view)).toHaveLength(12);
    fireEvent.click(view.getByText('عرض كل الخيارات (15)'));
    expect(amounts(view)).toHaveLength(15);
  });

  it('drops a tag every pack carries (the game) and keeps a real offer', () => {
    const view = renderQuickBuy([
      item(1, { name: 'يلا لودو 830 ماسة' }),
      item(2, { name: 'يلا لودو 2320 ماسة' }),
      item(3, { name: 'يلا لودو 5150 ماسة' }),
      item(4, { name: 'عرض الرويل باس 1 - 720 ماسة' }),
    ]);
    const tags = Array.from(view.container.querySelectorAll('.owq-option__tag')).map((t) => t.textContent);
    expect(tags).toEqual(['الرويل باس 1']);
  });

  it('says so instead of a total when every pack is sold out', () => {
    const view = renderQuickBuy([item(1, { status: 'out' }), item(2, { status: 'out' })]);
    expect(view.container.querySelector('.owq-confirm')?.textContent).toBe('كل الفئات نافدة حاليًا، ترجع قريب.');
    expect(view.container.querySelector('.owq-option[aria-pressed="true"]')).toBeNull();
  });
});

describe('amountLabel', () => {
  it('groups the number in Western digits and keeps the unit', () => {
    expect(amountLabel('2125 شدة')).toEqual({ value: '2,125', unit: 'شدة' });
    expect(amountLabel('101050 شدة')).toEqual({ value: '101,050', unit: 'شدة' });
    expect(amountLabel('660 شحن شدات ببجي')).toEqual({ value: '660', unit: 'شحن' });
  });

  it('pulls the pack out of an offer name and tags it with the offer', () => {
    expect(amountLabel('عرض الرويل باس 1 - 720 شدة')).toEqual({
      value: '720',
      unit: 'شدة',
      tag: 'الرويل باس 1',
    });
    expect(amountLabel('عرض الرويل باس2- 1980 شدة')).toEqual({
      value: '1,980',
      unit: 'شدة',
      tag: 'الرويل باس2',
    });
  });

  it('finds the pack anywhere in the name, with or without a trailing word', () => {
    expect(amountLabel('نشحن لك 660 شدة تقسيط')).toEqual({ value: '660', unit: 'شدة' });
    expect(amountLabel('يلا لودو 68500 ذهب')).toEqual({ value: '68,500', unit: 'ذهب', tag: 'يلا لودو' });
  });

  it('gives no short form to a gift card', () => {
    expect(amountLabel('بطاقة أمازون 50 ريال')).toBeNull();
  });
});
