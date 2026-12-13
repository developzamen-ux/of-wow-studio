import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { MobilePageTitleBar } from '../../../app/components/layout/MobilePageTitleBar';

const state = {
  routeIds: [] as string[],
  title: 'Cart' as string | undefined,
  canGoBack: true,
};
const back = vi.fn();
const navigate = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  useRouterState: ({
    select,
  }: {
    select: (s: { matches: { routeId: string; loaderData?: unknown }[] }) => unknown;
  }) =>
    select({
      matches: state.routeIds.map((routeId) => ({
        routeId,
        loaderData: { page: { title: state.title } },
      })),
    }),
  useRouter: () => ({ history: { back } }),
  useCanGoBack: () => state.canGoBack,
}));

// Salla's popup, as the merchant may pick; the default (the search page) is tested with the header.
vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({ theme: { settings: { search_mode: 'modal' } } }),
  useNavigate: () => navigate,
}));

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fb?: string) => fb ?? _k }),
}));

beforeEach(() => {
  state.routeIds = [];
  state.title = 'Cart';
  state.canGoBack = true;
  back.mockReset();
  navigate.mockReset();
});

describe('MobilePageTitleBar', () => {
  it('renders the route page title on an inner page', () => {
    state.routeIds = ['/{-$locale}/cart'];
    const { container } = render(<MobilePageTitleBar />);
    expect(container.querySelector('.mobile-page-title__text')?.textContent).toBe('Cart');
  });

  // sundouqi.com, 2026-11-26: every inner page had two <h1>s, this bar's and the page's own.
  it('names the page without a heading of its own: the page keeps the one <h1>', () => {
    state.routeIds = ['/{-$locale}/cart'];
    const { container } = render(<MobilePageTitleBar />);
    expect(container.querySelector('h1, h2, h3, h4, h5, h6, [role="heading"]')).toBeNull();
    expect(container.querySelector('p.mobile-page-title__text')?.textContent).toBe('Cart');
  });

  it('opens the global search from the mobile Quick Buy title bar only', () => {
    state.routeIds = ['/{-$locale}/quick-buy'];
    const dispatch = vi.fn();
    vi.stubGlobal('salla', { event: { dispatch } });
    try {
      const { getByRole, rerender, queryByRole } = render(<MobilePageTitleBar />);
      fireEvent.click(getByRole('button', { name: 'Search' }));
      expect(dispatch).toHaveBeenCalledWith('search::open');
      state.routeIds = ['/{-$locale}/cart'];
      rerender(<MobilePageTitleBar />);
      expect(queryByRole('button', { name: 'Search' })).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('renders nothing on the home page, decided from route match state (SSR-safe)', () => {
    state.routeIds = ['/{-$locale}/'];
    state.title = 'Home';
    const { container } = render(<MobilePageTitleBar />);
    expect(container.querySelector('.mobile-page-title')).toBeNull();
  });

  it('renders nothing on the product page', () => {
    state.routeIds = ['/{-$locale}/$slug/p{$id}'];
    const { container } = render(<MobilePageTitleBar />);
    expect(container.querySelector('.mobile-page-title')).toBeNull();
  });

  it('goes back to the previous page in the store', () => {
    state.routeIds = ['/{-$locale}/cart'];
    const { getByRole } = render(<MobilePageTitleBar />);
    fireEvent.click(getByRole('button', { name: 'Back' }));
    expect(back).toHaveBeenCalledOnce();
    expect(navigate).not.toHaveBeenCalled();
  });

  // Opened straight from a shared link: no page of the store to go back to. It used to
  // reload `/`, which dropped the store's path and the language.
  it('with no previous page in the store, opens the home page inside the app', () => {
    state.routeIds = ['/{-$locale}/cart'];
    state.canGoBack = false;
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });
    try {
      const { getByRole } = render(<MobilePageTitleBar />);
      fireEvent.click(getByRole('button', { name: 'Back' }));
      expect(navigate).toHaveBeenCalledWith('/');
      expect(back).not.toHaveBeenCalled();
      expect(assign).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
