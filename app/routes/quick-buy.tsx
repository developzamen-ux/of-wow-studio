import { createFileRoute } from '@tanstack/react-router';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks';
import { QuickBuyPage } from '../components/games/QuickBuyPage';

export const Route = createFileRoute('/{-$locale}/quick-buy')({
  head: ({ params }) => ({
    meta: [{ title: params.locale === 'en' ? 'Quick buy' : 'الشراء السريع' }],
  }),
  component: QuickBuyRoute,
});

/**
 * The quick-buy page stands in for the engine's product list, so it keeps that page's
 * `product:list.start` / `product:list.end` hook points for partner apps.
 */
function QuickBuyRoute() {
  return (
    <>
      <HookSlot name="product:list.start" />
      <QuickBuyPage />
      <HookSlot name="product:list.end" />
    </>
  );
}
