import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { QuickBuy, isQuickBuyListing } from '../../../app/components/games/QuickBuy';

const listMock = vi.fn((_params: { cursor?: string | null }) =>
  Promise.resolve({ items: [] as unknown[], next: null as string | null })
);
const detailMock = vi.fn((id: string) => Promise.resolve({ id: Number(id), name: `details ${id}` }));

// The reviews under the packs have their own tests.
vi.mock('../../../app/components/product/ProductReviews', () => ({ PackPageReviews: () => null }));
// The back button's router hook needs a router; this page is rendered without one.
vi.mock('../../../app/hooks/useGoBack', () => ({ useGoBack: () => () => {} }));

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
  // These tests read the grid; the ladder has its own tests.
  useTwilight: () => ({ store: { url: 'https://store.test' }, theme: { settings: { pack_picker: 'grid' } } }),
  useNavigate: () => () => {},
  useLocation: () => ({ pathname: '/', searchStr: '' }),
}));

vi.mock('@salla.sa/twilight-components-react/installment', () => ({
  SallaInstallment: ({ price }: { price: string }) => <div data-testid="installment" data-price={price} />,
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
  AddToCartForm: ({ product }: { product: { name: string; options?: { id: number; details?: { id: number; name: string }[] }[] } }) => (
    <form data-testid="buy-form">
      {product.name}
      {product.options?.filter((option) => option.details?.length).map((option) => (
        <select key={option.id} name={`options[${option.id}]`} aria-label="الفئة" defaultValue="">
          <option value="">اختر الفئة</option>
          {option.details?.map((value) => <option key={value.id} value={value.id}>{value.name}</option>)}
        </select>
      ))}
    </form>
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
  Array.from(view.container.querySelectorAll<HTMLButtonElement>('.owp__pack'));
const shown = (view: ReturnType<typeof render>) =>
  amounts(view).map((b) =>
    Array.from(b.querySelectorAll(':scope > :not(.sr-only)'))
      .map((e) => e.textContent?.trim())
      .join(' ')
  );

function renderQuickBuy(products: unknown[], next: string | null = null) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const wrap = (node: ReactNode) => <QueryClientProvider client={client}>{node}</QueryClientProvider>;
  return render(wrap(<QuickBuy {...data(products, next)} />));
}

describe('isQuickBuyListing', () => {
  it("is on by itself for a category of Salla codes, services or downloads", () => {
    expect(isQuickBuyListing({}, data([item(1), item(2, { type: 'service' }), item(3, { type: 'digital' })]))).toBe(true);
  });

  it('is off for a category the merchant excludes, by any shape the picker saves', () => {
    expect(isQuickBuyListing({ quick_buy_exclude: [{ value: 55 }] }, data([item(1)]))).toBe(false);
    expect(isQuickBuyListing({ quick_buy_exclude: ['55'] }, data([item(1)]))).toBe(false);
    expect(isQuickBuyListing({ quick_buy_exclude: [99] }, data([item(1)]))).toBe(true);
  });

  it('is off when a product is regular, even in a buy way, when empty, or when turned off', () => {
    const ways = { buy_ways: [{ group: 'x', category: 55 }] };
    expect(isQuickBuyListing(ways, data([item(1), item(2, { type: 'product' })]))).toBe(false);
    expect(isQuickBuyListing({}, data([]))).toBe(false);
    expect(isQuickBuyListing({ quick_buy: false }, data([item(1)]))).toBe(false);
  });

  it('decides from the types, not the names', () => {
    const named = data([item(1, { name: 'كرسي خشب' }), item(2, { name: 'شدات ببجي' })]);
    expect(isQuickBuyListing({}, named)).toBe(true);
    const regular = data([item(1, { name: 'شدات ببجي', type: 'product' })]);
    expect(isQuickBuyListing({}, regular)).toBe(false);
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
    expect(shown(view)).toEqual(['10 شدة 1 SAR', '20 شدة 2 SAR']);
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

  it('lists the amounts cheapest first, as a grid of sizes and prices', () => {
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
    await view.findByText('30');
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

  // PUBG on the preview store, 2026-12-13: the first page's cheapest (325 UC) showed
  // selected for two seconds, then the later pages put 60 UC first and took the pick.
  it('shows no pack of a long category until all its pages are in, then picks once', async () => {
    let finish: (page: { items: unknown[]; next: null }) => void = () => {};
    listMock.mockImplementation(({ cursor }) =>
      cursor
        ? new Promise((resolve) => (finish = resolve))
        : Promise.resolve({ items: [item(5)], next: 'page-2' })
    );
    const view = renderQuickBuy([item(5)], 'page-2');
    await waitFor(() => expect(listMock).toHaveBeenCalledWith(expect.objectContaining({ cursor: 'page-2' })));
    expect(amounts(view)).toEqual([]);
    expect(view.container.querySelector('.owp--loading')).not.toBeNull();
    expect(view.container.querySelector('.owq-panel')).toBeNull();

    finish({ items: [item(2)], next: null });
    await view.findByText('details 2');
    expect(shown(view)).toEqual(['20 شدة 2 SAR', '50 شدة 5 SAR']);
    expect(view.container.querySelector('.owp--loading')).toBeNull();
  });

  it('shows the first page when the later pages fail', async () => {
    listMock.mockImplementation(({ cursor }) =>
      cursor ? Promise.reject(new Error('offline')) : Promise.resolve({ items: [item(5)], next: 'page-2' })
    );
    const view = renderQuickBuy([item(5)], 'page-2');
    await waitFor(() => expect(view.container.querySelector('.owp--loading')).toBeNull());
    expect(shown(view)).toEqual(['50 شدة 5 SAR']);
  });

  it("calls a Salla code a code, promises no time, and takes no field for a top-up", async () => {
    detailMock.mockImplementationOnce((id: string) =>
      Promise.resolve({
        id: Number(id),
        name: `details ${id}`,
        type: 'codes',
        options: [{ id: 1, name: 'آيدي اللاعب', type: 'text', required: true, placeholder: 'تحت اسمك' }],
      } as never)
    );
    const view = renderQuickBuy([item(1)]);
    const confirm = view.container.querySelector('.owq-confirm')!;
    expect(confirm.textContent).toContain('1 SAR');
    expect(confirm.textContent).toContain('تستلم الكود بعد إتمام الدفع.');
    await view.findByTestId('buy-form');
    expect(confirm.textContent).toContain('تستلم الكود بعد إتمام الدفع.');
    expect(confirm.textContent).not.toMatch(/فور|نشحن/);
    // No buy way and no ID-help picture for this category: no top-up tip either.
    expect(view.container.querySelector('.owq-idhelp')).toBeNull();
  });

  it("leaves installments to Salla's own widget, at the pack's price", () => {
    const view = renderQuickBuy([item(3)]);
    expect(view.getByTestId('installment').getAttribute('data-price')).toBe('3');
    expect(view.container.textContent).not.toMatch(/قسّط|تقسيط/);
  });

  it('shows the SKU selected in the native form and blocks an unavailable option', async () => {
    detailMock.mockResolvedValueOnce({
      ...item(1),
      options: [{ id: 7, type: 'select', required: true, details: [{ id: 71, name: '60 UC' }, { id: 72, name: '325 UC' }] }],
      skus: [
        { price: { amount: 4 }, related_option_values: [71] },
        { price: { amount: 18 }, related_option_values: [72], stock_quantity: 0 },
      ],
    });
    const view = renderQuickBuy([item(1)]);
    const native = await view.findByRole<HTMLSelectElement>('combobox', { name: 'الفئة' });
    const button = view.getByRole<HTMLButtonElement>('button', { name: 'اشترِ الآن' });
    const confirmation = view.container.querySelector('.owq-confirm');
    expect(button.disabled).toBe(true);
    expect(view.queryByTestId('installment')).toBeNull();
    fireEvent.change(native, { target: { value: '71' } });
    expect(button.disabled).toBe(false);
    expect(confirmation?.textContent).toContain('4 SAR');
    expect(view.getByTestId('installment').getAttribute('data-price')).toBe('4');
    expect(view.container.querySelector('.owq-hero__pick')?.textContent).toContain('60 UC');
    fireEvent.change(native, { target: { value: '72' } });
    expect(button.disabled).toBe(true);
    expect(confirmation?.textContent).toContain('نافدة');
    expect(view.queryByTestId('installment')).toBeNull();
  });

  it("adds its own buy now only where Salla's is off", async () => {
    const view = renderQuickBuy([item(1)]);
    await view.findByTestId('buy-form');
    expect(view.getByRole('button', { name: 'اشترِ الآن' })).toBeTruthy();

    detailMock.mockImplementationOnce((id: string) =>
      Promise.resolve({ id: Number(id), name: `details ${id}`, can_quick_buy: true } as never)
    );
    const withSalla = renderQuickBuy([item(2)]);
    await withSalla.findAllByTestId('buy-form');
    expect(withSalla.container.querySelector('.owq-buynow')).toBeNull();
  });

  it('inside the quick-buy page: folds the packs into the pick, with a pinned summary to pay', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    const onCategory = vi.fn();
    const view = render(
      <QueryClientProvider client={client}>
        <QuickBuy {...data([item(1), item(2)])} embedded={{ onCategory }} />
      </QueryClientProvider>
    );
    expect(view.queryByTestId('crumb')).toBeNull();
    expect(amounts(view).every((button) => button.getAttribute('aria-pressed') === 'false')).toBe(true);
    expect(view.queryByTestId('buy-form')).toBeNull();
    // Before a pack is picked there is nothing to pay for: the guide asks for one, no buy button.
    expect(view.container.querySelector('.qbp__guide')).not.toBeNull();
    expect(view.queryAllByRole('button', { name: 'أضف وادفع' })).toHaveLength(0);
    fireEvent.click(amounts(view)[1]);
    expect(view.container.querySelector('.qbp__guide')).toBeNull();
    const picked = view.container.querySelector('.owq-picked')!;
    expect(picked.textContent).toContain('20 شدة');
    expect(document.activeElement).toBe(view.getByRole('button', { name: 'تغيير' }));
    expect(amounts(view)).toHaveLength(0);
    await view.findAllByTestId('buy-form');
    const bar = view.container.querySelector('.owq-buynow--sticky')!;
    expect(bar.textContent).toContain('ببجي · 20 شدة');
    expect(view.getByRole('button', { name: 'أضف وادفع' })).toBeTruthy();

    fireEvent.click(view.getByRole('button', { name: 'تغيير' }));
    expect(amounts(view)).toHaveLength(2);
    expect(document.activeElement).toBe(amounts(view)[1]);
  });

  it('promises nothing for a service whose details carry no field', async () => {
    detailMock.mockImplementationOnce((id: string) =>
      Promise.resolve({ id: Number(id), name: `details ${id}`, type: 'service', has_custom_form: true } as never)
    );
    const view = renderQuickBuy([item(1, { type: 'service' })]);
    await view.findByTestId('buy-form');
    const confirm = view.container.querySelector('.owq-confirm')!;
    expect(confirm.textContent).toBe('المجموع 1 SAR');
    expect(view.container.querySelector('.owq-idhelp')).toBeNull();
  });

  it('draws a mixed list with the same tiles as a list of sizes, picking one or several', () => {
    const view = renderQuickBuy([
      item(1, { name: '10,000' }),
      item(2, { name: '60,000' }),
      item(3, { name: '70,000' }),
      item(4, { name: 'هيلوكبتر فوري 125K' }),
    ]);
    expect(amounts(view).map((b) => b.querySelector('b')?.textContent)).toEqual(['10,000', '60,000', '70,000', 'هيلوكبتر فوري 125K']);
    fireEvent.click(view.getByRole('button', { name: /اختيار متعدد/ }));
    expect(amounts(view)).toHaveLength(4);
    fireEvent.click(amounts(view)[3]);
    expect(amounts(view).map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false', 'true']);
  });

  it('marks a saving only for a real discount', () => {
    const view = renderQuickBuy([
      item(1, { sale_price: 1, regular_price: 1 }),
      item(2, { sale_price: 1.5, regular_price: 2 }),
    ]);
    const [same, cut] = amounts(view);
    expect(same.querySelector('s')).toBeNull();
    expect(same.querySelector('.owp__tag')).toBeNull();
    expect(cut.querySelector('.owp__tag')?.textContent).toBe('أوفر 25%');
  });

  describe('a top-up sold by ID, as codes and in parts', () => {
    const cat = (id: number, name: string, sub: unknown[] = []) => ({ id_: id, name, url: `/c${id}`, sub_categories: sub });
    const tree = [
      cat(1, 'ألعاب', [cat(10, 'ببجي', [cat(101, 'شدات - نشحنها لك'), cat(102, 'شدات - أكواد'), cat(103, 'شعبية')])]),
      cat(5, 'تقسيط', [cat(50, 'ببجي تقسيط', [cat(501, 'شدات')])]),
    ];
    const open = async (id: number, name: string) => {
      categoriesMock.mockResolvedValue(tree);
      // The same sizes everywhere, each page with its own product numbers.
      listMock.mockImplementation((params) => {
        const at = Number((params as { sourceValue?: string }).sourceValue);
        return Promise.resolve({ items: [item(1, { id: at * 10 + 1 }), item(2, { id: at * 10 + 2 })], next: null });
      });
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      const props = {
        ...(data([item(1, { id: id * 10 + 1 }), item(2, { id: id * 10 + 2 })]) as object),
        source: { type: 'categories', value: String(id), entity: { id, id_: id, name, url: `/c${id}` } },
      };
      const view = render(<QueryClientProvider client={client}><QuickBuy {...(props as never)} /></QueryClientProvider>);
      await waitFor(() => expect(view.container.querySelectorAll('.owq-tabs__item')).toHaveLength(2));
      return view;
    };
    const state = (view: ReturnType<typeof render>, selector: string) =>
      Array.from(view.container.querySelectorAll(selector)).map((e) => [
        e.querySelector('b, strong')?.textContent,
        e.classList.contains('is-active') ? 'on' : e.getAttribute('href'),
      ]);
    const reset = () => {
      categoriesMock.mockResolvedValue([]);
      listMock.mockImplementation(() => Promise.resolve({ items: [], next: null }));
    };

    it('keeps the ways on the installment page, with the top-up marked', async () => {
      const view = await open(501, 'شدات');
      expect(state(view, '.owq-tabs__item')).toEqual([['نشحنها لك', 'on'], ['أكواد', '/-/c102']]);
      expect(state(view, '.owq-pay__item').map((s) => s[0])).toEqual(['بطاقة', 'تقسيط']);
      expect(state(view, '.owq-pay__item')[1][1]).toBe('on');
      reset();
    });

    it('keeps the picked size when the shopper changes how they pay', async () => {
      const view = await open(101, 'شدات - نشحنها لك');
      fireEvent.click(amounts(view)[1]);
      await waitFor(() => expect(state(view, '.owq-pay__item')).toEqual([['بطاقة', 'on'], ['تقسيط', '/-/c501?pack=5012']]));
      reset();
    });

    it('offers no installment on the codes page', async () => {
      const view = await open(102, 'شدات - أكواد');
      expect(state(view, '.owq-tabs__item')).toEqual([['نشحنها لك', '/-/c101'], ['أكواد', 'on']]);
      expect(view.container.querySelector('.owq-pay')).toBeNull();
      reset();
    });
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
      ['ببجي', '/-/c1'],
      ['روبلوكس', '/-/c2'],
    ]);
  });

  it('asks the same plain question in every store', () => {
    const view = renderQuickBuy([item(1), item(2)]);
    expect(view.container.querySelector('#owq-pick')?.textContent).toBe('1اختر الفئة');
  });

  it('drops only the words every gift card starts with', () => {
    const view = renderQuickBuy([
      item(1, { name: 'بطاقة أمازون 50 ريال' }),
      item(2, { name: 'بطاقة نون 100 ريال' }),
    ]);
    expect(shown(view)).toEqual(['أمازون 50 ريال 1 SAR', 'نون 100 ريال 2 SAR']);
  });

  it('shows gift card amounts without the name they all share', () => {
    const view = renderQuickBuy([
      item(1, { name: 'بطاقة أمازون سعودي 50 ريال' }),
      item(2, { name: 'بطاقة أمازون سعودي 100ريال' }),
      item(3, { name: 'بطاقة أمازون سعودي 200 ريال' }),
    ]);
    expect(shown(view)).toEqual(['50 1 SAR', '100 2 SAR', 'أوفر 25% 200 3 SAR']);
  });

  it('shows every sized pack at once in the grid', () => {
    const grid = renderQuickBuy(
      Array.from({ length: 40 }, (_, i) => item(i + 1, { name: `${(i + 1) * 10} شدة` }))
    );
    expect(amounts(grid)).toHaveLength(40);
  });

  it('shows every pack of a named list at once, however long', () => {
    const usual = renderQuickBuy(
      Array.from({ length: 33 }, (_, i) => item(i + 1, { name: `بدلة ${i + 1} مقاس ${i + 2}` }))
    );
    expect(amounts(usual)).toHaveLength(33);
    usual.unmount();
    const long = renderQuickBuy(
      Array.from({ length: 40 }, (_, i) => item(i + 1, { name: `بدلة ${i + 1} مقاس ${i + 2}` }))
    );
    expect(amounts(long)).toHaveLength(40);
  });

  it('reads no offer or unit out of pack names', () => {
    const view = renderQuickBuy([
      item(1, { name: '830 ماسة' }),
      item(2, { name: '2320 ماسة' }),
      item(3, { name: 'عرض الرويل باس 1 - 720 ماسة' }),
    ]);
    expect(view.container.querySelectorAll('.owq-option__tag')).toHaveLength(0);
  });

  it('says so instead of a total when every pack is sold out', () => {
    const view = renderQuickBuy([item(1, { status: 'out' }), item(2, { status: 'out' })]);
    expect(view.container.querySelector('.owq-confirm')?.textContent).toBe('كل الفئات نافدة حاليًا، ترجع قريب.');
    expect(view.container.querySelector('.owp__pack[aria-pressed="true"]')).toBeNull();
  });
});

describe('QuickBuy multi-pick', () => {
  const withId = (id: string) =>
    Promise.resolve({ id: Number(id), name: `details ${id}`, options: [{ id: Number(id) * 100, name: 'آيدي اللاعب', type: 'text', required: true }] });

  it('picks several packs, asks the shared ID once and adds each with it', async () => {
    detailMock.mockImplementation(withId as never);
    const submit = vi.fn(() => Promise.resolve());
    (window as unknown as { salla: unknown }).salla = { form: { submit }, cart: { submit: vi.fn() } };
    const view = renderQuickBuy([item(1), item(2), item(3)]);
    fireEvent.click(view.getByRole('button', { name: /اختيار متعدد/ }));
    // The pack already chosen starts the selection.
    expect(amounts(view)[0].getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(amounts(view)[2]);
    expect(amounts(view)[2].getAttribute('aria-pressed')).toBe('true');

    const field = await view.findByLabelText(/آيدي اللاعب/);
    expect(view.getAllByLabelText(/آيدي اللاعب/)).toHaveLength(1);
    const addAll = view.getByRole('button', { name: 'أضف الكل للسلة' });
    expect(addAll).toHaveProperty('disabled', true);
    expect(view.container.querySelector('.owq-buynow__price')?.textContent).toBe('4 SAR');

    fireEvent.click(view.getAllByRole('button', { name: 'أكثر' })[1]);
    fireEvent.change(field, { target: { value: '5123' } });
    expect(addAll).toHaveProperty('disabled', false);
    fireEvent.click(addAll);

    expect(await view.findByText('انضافت الفئات للسلة.')).toBeTruthy();
    const sent = (submit.mock.calls as unknown as [string, FormData][]).map(([, data]) => Object.fromEntries(data.entries()));
    expect(sent).toEqual([
      { id: '1', quantity: '1', 'options[100]': '5123' },
      { id: '3', quantity: '2', 'options[300]': '5123' },
    ]);
    detailMock.mockImplementation((id: string) => Promise.resolve({ id: Number(id), name: `details ${id}` }));
  });

  it('keeps a pack Salla refuses picked, and names it', async () => {
    detailMock.mockImplementation(withId as never);
    const submit = vi.fn((_: string, data: FormData) => (data.get('id') === '2' ? Promise.reject(new Error('no')) : Promise.resolve()));
    (window as unknown as { salla: unknown }).salla = { form: { submit }, cart: { submit: vi.fn() } };
    const view = renderQuickBuy([item(1), item(2)]);
    fireEvent.click(view.getByRole('button', { name: /اختيار متعدد/ }));
    fireEvent.click(amounts(view)[1]);
    fireEvent.change(await view.findByLabelText(/آيدي اللاعب/), { target: { value: '9' } });
    fireEvent.click(view.getByRole('button', { name: 'أضف الكل للسلة' }));
    expect(await view.findByText('ما انضافت، جرّب مرة ثانية.')).toBeTruthy();
    expect(view.container.querySelectorAll('.owq-multi__line')).toHaveLength(1);
    detailMock.mockImplementation((id: string) => Promise.resolve({ id: Number(id), name: `details ${id}` }));
  });

  it('is not offered when the merchant turns it off or only one pack is on sale', () => {
    expect(renderQuickBuy([item(1), item(2, { status: 'out' })]).queryByRole('button', { name: /اختيار متعدد/ })).toBeNull();
  });
});

describe('QuickBuy short names and countries', () => {
  it('shows the pack names without the words they all share', () => {
    const view = renderQuickBuy([item(1, { name: 'نشحن لك 10 شدة' }), item(2, { name: 'نشحن لك 60 شدة' })]);
    expect(amounts(view).map((b) => b.querySelector('.owp__name')?.textContent)).toEqual(['10 شدة', '60 شدة']);
  });

  it('asks the account country first and lists that country’s packs', async () => {
    listMock.mockImplementation(((params: { sourceValue?: string }) =>
      Promise.resolve({
        items: params.sourceValue === '3'
          ? [item(7, { name: 'ستور امريكي 25$' }), item(8, { name: 'ستور امريكي 50$' })]
          : [item(5, { name: 'ستور سعودي 50 ريال' }), item(6, { name: 'ستور سعودي 100 ريال' })],
        next: null,
      })) as never);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    const parent = {
      ...(data([item(5), item(7)]) as object),
      source: { type: 'categories', value: '1', entity: { id: 1, name: 'ستور', url: '/c1', sub_categories: [
        { id: 2, id_: 2, name: 'سعودي', url: '/c2' },
        { id: 3, id_: 3, name: 'أمريكي', url: '/c3' },
      ] } },
    };
    const view = render(<QueryClientProvider client={client}><QuickBuy {...(parent as never)} /></QueryClientProvider>);
    // The step shows once every country is checked for packs.
    expect(await view.findByText('بلد الحساب')).toBeTruthy();
    const saudi = view.getByRole('button', { name: /سعودي/ });
    expect(saudi.getAttribute('aria-pressed')).toBe('true');
    expect((await view.findAllByText('50 ريال')).length).toBeGreaterThan(0);
    fireEvent.click(view.getByRole('button', { name: /أمريكي/ }));
    expect((await view.findAllByText('25$')).length).toBeGreaterThan(0);
    expect(view.queryAllByText('50 ريال')).toHaveLength(0);
    listMock.mockImplementation(() => Promise.resolve({ items: [], next: null }));
  });
  it('leaves out a country with nothing to sell, and the step with it when one is left', async () => {
    listMock.mockImplementation(((params: { sourceValue?: string }) =>
      Promise.resolve({
        items: params.sourceValue === '3'
          ? []
          : [item(5, { name: 'بطاقة ايتونز سعودي 50 ريال' }), item(6, { name: 'بطاقة ايتونز سعودي 100 ريال' })],
        next: null,
      })) as never);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    const parent = {
      ...(data([]) as object),
      source: { type: 'categories', value: '1', entity: { id: 1, name: 'ايتونز', url: '/c1', sub_categories: [
        { id: 2, id_: 2, name: 'سعودي', url: '/c2' },
        { id: 3, id_: 3, name: 'أمريكي', url: '/c3' },
      ] } },
    };
    const view = render(<QueryClientProvider client={client}><QuickBuy {...(parent as never)} /></QueryClientProvider>);
    expect((await view.findAllByText('50 ريال')).length).toBeGreaterThan(0);
    await waitFor(() => expect(view.queryByRole('button', { name: /أمريكي/ })).toBeNull());
    expect(view.queryByText('بلد الحساب')).toBeNull();
    listMock.mockImplementation(() => Promise.resolve({ items: [], next: null }));
  });
});
