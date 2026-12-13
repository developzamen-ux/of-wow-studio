import { useQuery } from '@tanstack/react-query';
import type { TestimonialItem } from '../components/common/TestimonialsCarousel';
import { htmlToText } from '../lib/storeReviews';

const NO_REVIEWS: TestimonialItem[] = [];

interface ProductComment {
  name?: string;
  avatar?: string;
  content?: string;
  rating?: number | string;
  stars?: number | string;
  is_pending?: boolean;
}

type CommentsApi = {
  getComments: (type: string, id: number, page: number, perPage: number, sort?: string) => Promise<{ data?: ProductComment[] }>;
};

/** A product comment as a carousel card: name, photo, text and its stars. */
export function toProductReviewItem(comment: ProductComment): TestimonialItem {
  return {
    name: comment.name,
    avatar: comment.avatar,
    text: comment.content ? htmlToText(comment.content) : '',
    stars: Number(comment.rating || comment.stars || 0),
  };
}

async function fetchProductReviews(productId: number): Promise<TestimonialItem[]> {
  const salla = window.salla as unknown as { onReady?: () => Promise<unknown>; api?: { comment?: CommentsApi } } | undefined;
  const api = salla?.api?.comment;
  if (!api?.getComments) return NO_REVIEWS;
  await salla?.onReady?.();
  const response = await api.getComments('product', productId, 1, 12, 'latest');
  const comments = Array.isArray(response?.data) ? response.data : [];
  return comments.filter((c) => !c.is_pending && (c.content || c.rating || c.stars)).map(toProductReviewItem);
}

/**
 * One product's published reviews (the request `<salla-comments>` sends), as
 * carousel cards. Empty until they arrive, when there are none, or on failure.
 * Client only: the SDK is `window.salla`.
 */
export function useProductReviews(productId: number, refreshKey?: string | number) {
  const { data = NO_REVIEWS, isFetched } = useQuery({
    queryKey: ['product-reviews', productId, refreshKey ?? ''],
    queryFn: () => fetchProductReviews(productId),
    enabled: productId > 0,
    staleTime: 5 * 60 * 1000,
  });
  return { items: data, loaded: isFetched };
}
