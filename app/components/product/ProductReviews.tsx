import { SallaComments } from '@salla.sa/twilight-components-react/comments';
import { RenderWhenVisible } from '@salla.sa/twilight-theme-engine/common';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';

/**
 * One product's customer reviews under a heading: the product page and the
 * packs page (QuickBuy) both show them, so every kind of product has them.
 * Shown only when the store turns product ratings on in Salla.
 * `estimatedHeight="0px"`: `RenderWhenVisible` never clears its min-height.
 */
export function ProductReviews({ productId, refreshKey }: { productId: number | string; refreshKey?: string | number }) {
  const { store } = useTwilight();
  const { t } = useTranslation();
  if (!store?.settings?.rating?.show_on_product || !productId) return null;
  return (
    <RenderWhenVisible rootMargin="800px 0px" estimatedHeight="0px" className="s-block--full-bg">
      <div className="container ow-product-reviews">
        <h2 className="ow-product-reviews__title">{t('games.product_reviews', 'تقييمات العملاء')}</h2>
        <SallaComments
          key={`${productId}-${refreshKey ?? ''}`}
          itemId={Number(productId)}
          type={'product' as never}
          hideTitle
        />
      </div>
    </RenderWhenVisible>
  );
}
