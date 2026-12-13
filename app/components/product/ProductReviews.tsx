import { SallaComments } from '@salla.sa/twilight-components-react/comments';
import { RenderWhenVisible } from '@salla.sa/twilight-theme-engine/common';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { Testimonials } from '../home/Testimonials';
import { useStoreReviews } from '../../hooks/useStoreReviews';
import { reviewParams } from '../../lib/storeReviews';
import { useProductReviews } from '../../hooks/useProductReviews';
import { TestimonialsCarousel } from '../common/TestimonialsCarousel';

/**
 * One product's customer reviews under a heading: the product page and the
 * packs page (QuickBuy) both show them, so every kind of product has them.
 * Shown only when the store turns product ratings on in Salla.
 * `estimatedHeight="0px"`: `RenderWhenVisible` never clears its min-height.
 */
export function ProductReviews({ productId, refreshKey }: { productId: number | string; refreshKey?: string | number }) {
  const { store } = useTwilight();
  if (!store?.settings?.rating?.show_on_product || !productId) return null;
  return (
    <RenderWhenVisible rootMargin="800px 0px" estimatedHeight="0px" className="s-block--full-bg">
      <ProductReviewsBody productId={Number(productId)} refreshKey={refreshKey} />
    </RenderWhenVisible>
  );
}

/**
 * With reviews: the same carousel as the store's «آراء العملاء» (cards, arrows on
 * desktop, one card and dots on phones). With none yet: Salla's own list, whose
 * calm empty state also carries the add-a-review form.
 */
function ProductReviewsBody({ productId, refreshKey }: { productId: number; refreshKey?: string | number }) {
  const { t } = useTranslation();
  const { items, loaded } = useProductReviews(productId, refreshKey);
  const title = t('games.product_reviews', 'آراء العملاء');
  if (items.length) {
    return (
      <section className="s-block s-block--testimonial ow-product-reviews ow-product-reviews--carousel">
        <TestimonialsCarousel items={items} title={title} />
      </section>
    );
  }
  if (!loaded) return null;
  return (
    <div className="container ow-product-reviews">
      <h2 className="ow-product-reviews__title">{title}</h2>
      <SallaComments key={`${productId}-${refreshKey ?? ''}`} itemId={productId} type={'product' as never} hideTitle />
    </div>
  );
}

/**
 * Under the packs page: the store's own reviews, as the leading games stores show
 * them there; when the store has none yet, the chosen pack's reviews instead, so
 * the customer always finds where to read and leave one.
 */
export function PackPageReviews({ productId }: { productId: number | string }) {
  const items = useStoreReviews(reviewParams());
  if (items.length) {
    return (
      <section className="s-block s-block--testimonial container ow-pack-reviews">
        <Testimonials data={STORE_REVIEWS} />
      </section>
    );
  }
  return <ProductReviews productId={productId} />;
}

const STORE_REVIEWS = { display_all_url: '1' };
