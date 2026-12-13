import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SallaCashbackBanner } from '@salla.sa/twilight-components-react/cashback-banner';
import { SallaLoyaltyPointsBanner } from '@salla.sa/twilight-components-react/loyalty-points-banner';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';

/** One special offer as Salla returns it for a product (`offers/product/{id}`). */
export interface PackOffer {
  id: number | string;
  title?: string;
  description?: string;
}

type SallaLike = {
  onReady?: () => Promise<unknown>;
  api?: { request?: (url: string, data?: unknown, method?: string) => Promise<{ data?: unknown }> };
  config?: { get?: (key: string) => unknown };
};

const sallaSdk = () => (typeof window === 'undefined' ? undefined : (window.salla as unknown as SallaLike | undefined));

/** The offers Salla runs on this product (buy X get Y, a percentage, a table…), titles only. */
export async function fetchPackOffers(productId: number | string): Promise<PackOffer[]> {
  const salla = sallaSdk();
  if (!salla?.api?.request) return [];
  await salla.onReady?.();
  const response = await salla.api.request(`offers/product/${productId}`, undefined, 'get');
  const list = Array.isArray(response?.data) ? (response.data as PackOffer[]) : [];
  return list.filter((offer) => offer && (offer.title || offer.description));
}

/** Loyalty under either name Salla gives it (the SDK's own hooks know only the first). */
export function hasLoyalty(features: unknown): boolean {
  return Array.isArray(features) && (features.includes('loyalty-system') || features.includes('loyalty-system-v2'));
}

/**
 * The points a product earns, on the product page, for stores on the newer loyalty
 * (`loyalty-system-v2`): Salla injects its banner only for the older name, so
 * those stores never saw it. Hides itself when the product earns nothing.
 */
export function LoyaltyPointsForV2({ productId }: { productId: number | string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const features = sallaSdk()?.config?.get?.('store.features');
    setShow(Array.isArray(features) && features.includes('loyalty-system-v2') && !features.includes('loyalty-system'));
  }, []);
  if (!show) return null;
  return <SallaLoyaltyPointsBanner key={String(productId)} data-product-id={String(productId)} className="mt-4 block" />;
}

/**
 * What Salla adds to its own product page, for the pack chosen here: the page is
 * a category in Salla's eyes, so its product-page hooks (cashback, loyalty
 * points, the product's offers) never reach it. Every piece comes from Salla
 * and hides itself when the store has nothing to show.
 */
export function PackExtras({ productId }: { productId: number | string }) {
  const { t } = useTranslation();
  const [loyalty, setLoyalty] = useState(false);
  useEffect(() => {
    const features = sallaSdk()?.config?.get?.('store.features');
    setLoyalty(hasLoyalty(features));
  }, []);

  const { data: offers = [] } = useQuery({
    queryKey: ['pack-offers', String(productId)],
    queryFn: () => fetchPackOffers(productId),
    enabled: !!productId,
    staleTime: 5 * 60 * 1000,
  });

  const id = String(productId);
  return (
    <div className="owq-extras">
      {offers.length > 0 && (
        <ul className="owq-offers" aria-label={t('games.pack_offers', 'عروض هذه الفئة')}>
          {offers.map((offer) => (
            <li key={String(offer.id)} className="owq-offers__item">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" />
                <circle cx="7.5" cy="7.5" r="1.5" />
              </svg>
              <div>
                {offer.title && <strong>{offer.title}</strong>}
                {offer.description && offer.description !== offer.title && <p>{offer.description}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
      <SallaCashbackBanner key={`cb-${id}`} data-product-id={id} />
      {loyalty && <SallaLoyaltyPointsBanner key={`lp-${id}`} data-product-id={id} />}
    </div>
  );
}
