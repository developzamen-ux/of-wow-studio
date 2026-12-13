import { useQuery } from '@tanstack/react-query';
import { product as productApi } from '@salla.sa/twilight-theme-engine/api/product';

const isPlaceholder = (url?: string | null) =>
  !url || /\/themes\/default\/|\/placeholder\.[^/?]+(?:[?#]|$)/i.test(url);

/**
 * A category tile's picture: the category's own image, or when the merchant gave the
 * category none (Salla returns `image: null` for most stores), its first product's
 * picture. It is the same request a category's quick buy makes, so opening the tile
 * afterwards is instant. Undefined while that loads or when no product has a picture.
 */
export function useTileImage(tile: { image?: string; id?: string }): string | undefined {
  const products = useQuery({
    ...productApi.queries.list({ source: 'categories', sourceValue: tile.id ?? '' }),
    enabled: !tile.image && !!tile.id,
    staleTime: 5 * 60_000,
  });
  return tile.image ?? products.data?.items?.map((p) => p.image?.url).find((url) => !isPlaceholder(url)) ?? undefined;
}
