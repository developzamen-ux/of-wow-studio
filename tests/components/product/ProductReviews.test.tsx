import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ProductReviews } from '../../../app/components/product/ProductReviews';
import { toProductReviewItem } from '../../../app/hooks/useProductReviews';

vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({ store: { settings: { rating: { show_on_product: true } } } }),
}));
vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  RenderWhenVisible: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fallback: string) => fallback }),
}));
vi.mock('@salla.sa/twilight-components-react/comments', () => ({
  SallaComments: () => <div data-testid="salla-list" />,
}));
vi.mock('../../../app/components/home/Testimonials', () => ({ Testimonials: () => null }));
vi.mock('../../../app/components/common/TestimonialsCarousel', () => ({
  TestimonialsCarousel: ({ items }: { items: unknown[] }) => <div data-testid="carousel" data-count={items.length} />,
}));

const getComments = vi.fn();

function renderIt() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ProductReviews productId={7} />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  getComments.mockReset();
  (window as unknown as { salla: unknown }).salla = { onReady: async () => {}, api: { comment: { getComments } } };
});
afterEach(() => {
  cleanup();
  delete (window as unknown as { salla?: unknown }).salla;
});

describe('ProductReviews', () => {
  it("shows a product's reviews in the carousel, pending ones left out", async () => {
    getComments.mockResolvedValue({
      data: [
        { name: 'أ', content: '<p>ممتاز</p>', rating: 5 },
        { name: 'ب', content: 'سريع', stars: 4 },
        { name: 'ج', content: 'بانتظار', rating: 5, is_pending: true },
      ],
    });
    const view = renderIt();
    const carousel = await view.findByTestId('carousel');
    expect(carousel.getAttribute('data-count')).toBe('2');
    expect(getComments).toHaveBeenCalledWith('product', 7, 1, 12, 'latest');
    expect(view.queryByTestId('salla-list')).toBeNull();
  });

  it("keeps Salla's list (empty state and form) when there are none yet", async () => {
    getComments.mockResolvedValue({ data: [] });
    const view = renderIt();
    expect(await view.findByTestId('salla-list')).toBeTruthy();
    expect(view.getByText('آراء العملاء')).toBeTruthy();
  });

  it('turns a comment into a card', () => {
    expect(toProductReviewItem({ name: 'أ', avatar: 'x.png', content: '<b>رائع</b>', rating: '4' })).toEqual({
      name: 'أ',
      avatar: 'x.png',
      text: 'رائع',
      stars: 4,
    });
  });
});
