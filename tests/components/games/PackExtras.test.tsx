import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PackExtras, fetchPackOffers, hasLoyalty } from '../../../app/components/games/PackExtras';

vi.mock('@salla.sa/twilight-components-react/cashback-banner', () => ({
  SallaCashbackBanner: (p: Record<string, string>) => <i data-testid="cashback" data-id={p['data-product-id']} />,
}));
vi.mock('@salla.sa/twilight-components-react/loyalty-points-banner', () => ({
  SallaLoyaltyPointsBanner: (p: Record<string, string>) => <i data-testid="points" data-id={p['data-product-id']} />,
}));
vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fallback: string) => fallback }),
}));

const request = vi.fn();
let features: string[] = [];

function renderIt() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <PackExtras productId={9} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  request.mockReset();
  features = [];
  (window as unknown as { salla: unknown }).salla = {
    onReady: async () => {},
    api: { request },
    config: { get: () => features },
  };
});
afterEach(() => {
  cleanup();
  delete (window as unknown as { salla?: unknown }).salla;
});

describe('PackExtras', () => {
  it("shows the pack's Salla offers and its cashback", async () => {
    request.mockResolvedValue({ data: [{ id: 1, title: 'اشتر 2 واحصل على 1', description: 'على كل الفئات' }] });
    const view = renderIt();
    expect(await view.findByText('اشتر 2 واحصل على 1')).toBeTruthy();
    expect(request).toHaveBeenCalledWith('offers/product/9', undefined, 'get');
    expect(view.getByTestId('cashback').getAttribute('data-id')).toBe('9');
    expect(view.queryByTestId('points')).toBeNull();
  });

  it('shows the points banner on either loyalty version', async () => {
    request.mockResolvedValue({ data: [] });
    features = ['loyalty-system-v2'];
    const view = renderIt();
    expect(await view.findByTestId('points')).toBeTruthy();
    expect(hasLoyalty(['loyalty-system'])).toBe(true);
    expect(hasLoyalty(['tiered-offer'])).toBe(false);
  });

  it('reads no offers when Salla returns none or no SDK', async () => {
    request.mockResolvedValue({ data: [] });
    expect(await fetchPackOffers(9)).toEqual([]);
    delete (window as unknown as { salla?: unknown }).salla;
    expect(await fetchPackOffers(9)).toEqual([]);
  });
});
