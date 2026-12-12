import { createFileRoute } from '@tanstack/react-router';
import { QuickBuyPage } from '../components/games/QuickBuyPage';

export const Route = createFileRoute('/{-$locale}/quick-buy')({
  head: ({ params }) => ({
    meta: [{ title: params.locale === 'en' ? 'Quick buy' : 'الشراء السريع' }],
  }),
  component: QuickBuyPage,
});
