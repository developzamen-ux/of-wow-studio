import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, waitFor, cleanup } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AutoStoreReviews, homeHasReviews, storeReviewsEnabled } from '../../../app/components/home/AutoStoreReviews';

const state = { settings: {} as Record<string, unknown>, blocks: [] as { path: string }[] };

vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({ theme: { settings: state.settings } }),
}));
vi.mock('@salla.sa/twilight-theme-engine/api/home', () => ({
  home: { queries: { components: () => ({ queryKey: ['home-components'], queryFn: async () => state.blocks }) } },
}));
vi.mock('../../../app/components/home/Testimonials', () => ({
  Testimonials: () => <div data-testid="store-reviews" />,
}));

function renderIt() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AutoStoreReviews />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  cleanup();
  state.settings = {};
  state.blocks = [{ path: 'games-hero' }];
});

describe('AutoStoreReviews', () => {
  it('shows the store reviews at the end of home with nothing set', async () => {
    const { findByTestId } = renderIt();
    expect(await findByTestId('store-reviews')).toBeTruthy();
  });

  it('steps aside when the merchant placed a reviews block', async () => {
    state.blocks = [{ path: 'games-hero' }, { path: 'testimonial' }];
    const { queryByTestId } = renderIt();
    await waitFor(() => expect(queryByTestId('store-reviews')).toBeNull());
  });

  it('stays off when the merchant turns the switch off', () => {
    state.settings = { home_store_reviews: false };
    expect(renderIt().queryByTestId('store-reviews')).toBeNull();
  });

  it('reads the switch and the blocks', () => {
    expect(storeReviewsEnabled(undefined)).toBe(true);
    expect(storeReviewsEnabled({ home_store_reviews: false })).toBe(false);
    expect(homeHasReviews([{ path: 'custom-testimonials' }])).toBe(true);
    expect(homeHasReviews([{ path: 'games-grid' }])).toBe(false);
  });
});
