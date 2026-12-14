import { categoryImage } from './categoryTiles';

interface ArtSource {
  url?: string | null;
  /** Salla's numeric ID: storefront links name it as `c<id>`, while `url` may carry a hashed handle. */
  id_?: number | string | null;
  image?: string | null;
  sub_categories?: ArtSource[] | null;
}

/** The last path segment of a link, without query or hash: a category's handle (`c123`, `yAalab`). */
export function linkKey(url: unknown): string | undefined {
  if (typeof url !== 'string' || !url.trim()) return undefined;
  const path = url.split(/[?#]/)[0].replace(/\/+$/, '');
  const key = decodeURIComponent(path.slice(path.lastIndexOf('/') + 1));
  return key || undefined;
}

/**
 * Each category's own picture by its link's handle, sub-categories included, so a
 * block card that links to a category can show that category's picture when the
 * merchant gave the card none (or could not reach the gallery to pick one).
 */
export function categoryArt(categories: ArtSource[] | null | undefined): Map<string, string> {
  const art = new Map<string, string>();
  const visit = (c: ArtSource) => {
    const image = categoryImage(c.image);
    if (image) {
      for (const key of [linkKey(c.url), c.id_ != null && c.id_ !== '' ? `c${c.id_}` : undefined]) {
        if (key && !art.has(key)) art.set(key, image);
      }
    }
    for (const child of c.sub_categories ?? []) visit(child);
  };
  for (const c of categories ?? []) visit(c);
  return art;
}
