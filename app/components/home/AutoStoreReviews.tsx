import { useQuery } from '@tanstack/react-query';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { home } from '@salla.sa/twilight-theme-engine/api/home';
import type { HomeComponentData } from '@salla.sa/twilight-theme-engine/types';
import { Testimonials } from './Testimonials';

/** Whether the merchant placed a reviews block of their own on the home page. */
export function homeHasReviews(blocks: HomeComponentData[] | undefined): boolean {
  return (blocks ?? []).some((block) => /testimonial/.test(String(block.path ?? '')));
}

/** The `home_store_reviews` switch: on unless the merchant turned it off. */
export function storeReviewsEnabled(settings: object | undefined): boolean {
  return (settings as { home_store_reviews?: unknown } | undefined)?.home_store_reviews !== false;
}

/**
 * The store's real customer reviews at the end of the home page, with nothing to set
 * up: a store that installs the theme shows what its customers wrote as soon as it has
 * reviews, and nothing while it has none. Steps aside when the merchant placed a
 * reviews block themselves (it would show the same reviews twice) or turned the
 * `home_store_reviews` switch off.
 */
export function AutoStoreReviews() {
  const { theme } = useTwilight();
  const enabled = storeReviewsEnabled(theme?.settings);
  const { data: blocks, isSuccess } = useQuery({ ...home.queries.components(), enabled });
  if (!enabled || !isSuccess || homeHasReviews(blocks)) return null;
  return (
    <section className="s-block s-block--testimonial s-block--auto-reviews">
      <Testimonials data={{ display_all_url: '1' }} />
    </section>
  );
}
