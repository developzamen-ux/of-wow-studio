import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { SallaQuickOrder } from '@salla.sa/twilight-components-react/quick-order';
import { SallaOffer } from '@salla.sa/twilight-components-react/offer';
import { ProductReviews } from './ProductReviews';
import { LoyaltyPointsForV2 } from '../games/PackExtras';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useProduct } from '@salla.sa/twilight-theme-engine/hooks/useProduct';
import { useComments } from '@salla.sa/twilight-theme-engine/hooks/useComments';
import { Breadcrumb, RenderWhenVisible } from '@salla.sa/twilight-theme-engine/common';
import { PageBlocks } from '@salla.sa/twilight-theme-engine/home';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import type { ProductPageProps } from '@salla.sa/twilight-theme-engine/routes/product';
import { ProductGallery } from './ProductGallery';
import { ProductDetails } from './ProductDetails';
import { AddToCartForm } from './AddToCartForm';
import { FormSavedIds } from '../games/FormSavedIds';
import { useSavedIds } from '../../hooks/useSavedIds';
import { useIdGame } from '../../hooks/useIdGame';
import { playerIdFieldOf } from '../../lib/savedIds';
import { BlockHookSlot } from '../common';
import { BrandFlame } from '../common/BrandFlame';
import { storeLook } from '../../lib/storeLook';
import { Image } from '@salla.sa/twilight-theme-engine/common';
import { ProductsSlider } from '../home';
import { usePackPage } from '../../hooks/usePackPage';
import { ProductListSkeleton } from './ProductListSkeleton';
import { useBrandName } from '../../hooks/useBrandName';

/** Start the related fetch well before the section enters the viewport (CLS). */
const BELOW_FOLD_ROOT_MARGIN = '800px 0px';

/**
 * "Similar products" slider. A separate component (not inline in
 * `ProductPage`) so `relatedCount` lives *inside* the product's keyed
 * `<Fragment>` and resets for free on every product → product navigation,
 * instead of needing a `useEffect` to reset it by hand.
 */
function RelatedProducts({ productId, title }: { productId: number; title: string }) {
  // `null` until the related-products list resolves; `0` once we know there are
  // none — then the lazy `<section>` / `.container` wrapper is dropped entirely
  // rather than left empty in the DOM.
  const [relatedCount, setRelatedCount] = useState<number | null>(null);

  return (
    <>
      <HookSlot name="product:related.start" />
      {/* Dropped once we know there are no related products, so no empty
          `<section>` / `.container` is left behind. `estimatedHeight="0"`:
          `RenderWhenVisible` never clears min-height, and a reserved 320px is
          taller than the real ~174px mobile slider. Large `rootMargin` mounts
          early so the fetch + growth happen below the viewport (where they
          don't count as layout shift); the default 50px margin grew in-view. */}
      {relatedCount !== 0 && (
        <RenderWhenVisible rootMargin={BELOW_FOLD_ROOT_MARGIN} estimatedHeight="0px">
          <div className="container">
            <ProductsSlider
              data={{
                products: { source: 'related', source_value: productId },
                title,
                display_all_url: '',
              }}
              onResolve={setRelatedCount}
            />
          </div>
        </RenderWhenVisible>
      )}
      <HookSlot name="product:related.end" />
    </>
  );
}

/**
 * Theme fork of the engine `ProductPage` (wired in from
 * `app/routes/$slug.p$id.tsx`).
 *
 * Same structure as upstream, but renders the theme's flat-markup
 * {@link ProductDetails} / {@link AddToCartForm} and the theme's scroll-carousel
 * {@link ProductsSlider} for the "similar products" block (matching the homepage
 * product cards). The engine's bottom store-wide testimonials block is dropped —
 * `<SallaComments>` already covers product reviews on this page.
 *
 * Upgrade notes: `FORKS.md`.
 */
export function ProductPage({ product: initialProduct, page }: ProductPageProps) {
  const { theme, store } = useTwilight();
  const brand = useBrandName();
  const { t } = useTranslation();
  const { product } = useProduct(initialProduct);
  const { commentsKey } = useComments();
  const blockScope = useMemo(() => ({ product_id: product.id }), [product.id]);
  // Player IDs kept on this device for the product's game (games stores).
  const formHost = useRef<HTMLDivElement>(null);
  const idOption = playerIdFieldOf(product.options);
  const idMemory = useSavedIds(useIdGame(product.category));

  // The Twig storefront bootstraps `salla.config` with `user.can_comment`; the
  // React SDK init doesn't, so it's `null` and `<salla-comment-form>` (and the
  // `<salla-comments>` container gate) render empty even for eligible buyers.
  // The engine *does* expose the same flag as `store.settings.product
  // .user_can_comment` — copy it across before the lazy comments block mounts.
  useEffect(() => {
    const salla = window.salla;
    if (!salla?.config?.set) return;
    if (salla.config.get('user.can_comment') != null) return;
    const canComment = salla.config.get('store.settings.product.user_can_comment');
    if (typeof canComment !== 'boolean') return;
    salla.config.set('user', { ...(salla.config.get('user') || {}), can_comment: canComment });
  }, []);

  // The engine breadcrumb replaces the product's category crumb with the page
  // you came from (a stored "referrer"). Drop it — synchronously, before
  // `<Breadcrumb>` mounts and reads it — so the real Home › Category › Product
  // trail shows. Guarded: `window` doesn't exist during SSR.
  useState(() => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage?.removeItem('breadcrumb-referrer');
    } catch {
      /* sessionStorage unavailable (private mode) */
    }
  });

  // A pack of a buy way opens on its game page (ways, amounts, payment), as on Abady.
  const packPage = usePackPage(initialProduct);
  if (packPage !== 'stay') {
    return (
      <div className="container py-6" aria-busy="true">
        <ProductListSkeleton />
      </div>
    );
  }

  return (
    // Keyed Fragment (not a wrapper <div>): remounts the whole subtree on a
    // product → product navigation so gallery / form state resets, without
    // adding a node between `#main-content` and the page's sections.
    <Fragment key={product.id}>
      {/* App-block hook `product.single.before_product_info` — above the gallery / info grid */}
      <BlockHookSlot
        name="product.single.before_product_info"
        wrapper="s-before-product-info"
        className="!mt-0"
        scope={blockScope}
      />

      <div className="container">
        {theme?.settings?.product_show_breadcrumbs !== false && <Breadcrumb page={page} />}

        {storeLook(theme?.settings) === 'signature' && (
          <div className="ow-pbanner">
            {(product.image?.url || product.images?.[0]?.url) && (
              // The product's own colours, blurred into the band: each product tints its banner.
              <span className="ow-pbanner__glow" aria-hidden="true">
                <Image src={String(product.image?.url || product.images?.[0]?.url)} alt="" width={160} height={160} objectFit="cover" sizes="160px" srcSetWidths={[160]} />
              </span>
            )}
            <BrandFlame />
            {(product.image?.url || product.images?.[0]?.url) && (
              <span className="ow-pbanner__img">
                <Image src={String(product.image?.url || product.images?.[0]?.url)} alt="" width={72} height={72} objectFit="cover" sizes="72px" srcSetWidths={[72, 144]} />
              </span>
            )}
            <div className="ow-pbanner__copy">
              {(product.category?.name || brand) && <span className="ow-pbanner__eyebrow">{product.category?.name || brand}</span>}
              <p className="ow-pbanner__title">{product.name}</p>
            </div>
          </div>
        )}

        <HookSlot name="product:start" />

        <div className="flex flex-col items-start md:flex-row" id={`product-${product.id}`}>
          <ProductGallery product={product} />

          <div className="main-content md:sticky md:overflow-hidden md:top-24 w-full md:w-2/4 md:pb-16">
            <HookSlot name="product:details.start" />
            {/* Loader product: like Twig, the header price stays the unit price; only the SKU and barcode are live */}
            <ProductDetails
              product={initialProduct}
              sku={product.sku}
              barcode={product.barcode}
              showTags={theme.settings.show_tags}
            />
            <HookSlot name="product:details.end" />

            <HookSlot name="product:single.form.start" />
            <div ref={formHost} className="contents">
              <AddToCartForm product={product} stickyAddToCart={theme.settings.sticky_add_to_cart} />
            </div>
            <FormSavedIds formHost={formHost} optionId={idOption} memory={idMemory} formKey={product.id} />
            <HookSlot name="product:single.form.end" />
            {/* Twig renders this hook and its merchant blocks after the form */}
            <LoyaltyPointsForV2 productId={product.id} />
            <HookSlot name="product:single.description.end" context={{ product }} />
            <PageBlocks hook="product:single.description.end" scope={blockScope} />

            <SallaQuickOrder className="mt-5 md:-mb-2 block" />
          </div>
        </div>

        <SallaOffer />
      </div>

      {/* App-block hook `product.single.before_customer_reviews` — between the info and the reviews */}
      <BlockHookSlot
        name="product.single.before_customer_reviews"
        wrapper="s-before-reviews"
        scope={blockScope}
      />

      <ProductReviews productId={product.id} refreshKey={commentsKey} />

      {/* App-block hook `product.single.before_product_recommendations` — between the reviews and related */}
      <BlockHookSlot
        name="product.single.before_product_recommendations"
        wrapper="s-before-related"
        scope={blockScope}
      />

      <RelatedProducts productId={product.id} title={t('pages.products.similar_products')} />

      {/* App-block hook `product.single.after_product_recommendations` — end of the product page */}
      <BlockHookSlot
        name="product.single.after_product_recommendations"
        wrapper="s-after-related"
        scope={blockScope}
      />

      <HookSlot name="product:end" />
    </Fragment>
  );
}
