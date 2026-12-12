/**
 * Categories that sell the same game in different ways, so a quick-buy page can show
 * tabs between them ("نشحنها لك" / "أكواد") and a cash / installment switch, the way
 * Abady sells a top-up. Ids and paths are this store's real categories.
 */
export interface QuickBuyTab {
  id: string;
  label: string;
  url: string;
}

export interface QuickBuyGroup {
  /** Ways to buy, shown as tabs. One tab or none: no tab bar. */
  tabs: QuickBuyTab[];
  /** The category that sells the same thing in installments. */
  installment?: QuickBuyTab;
}

const GROUPS: QuickBuyGroup[] = [
  {
    tabs: [
      { id: '1125432062', label: 'نشحنها لك', url: '/شدات-ببجي-نشحنها-لك/c1125432062' },
      { id: '809743094', label: 'أكواد', url: '/بطاقات-ببجي/c809743094' },
    ],
    installment: { id: '485612031', label: 'تقسيط', url: '/تقسيط-شدات-ببجي/c485612031' },
  },
  {
    tabs: [{ id: '951781369', label: 'نشحنها لك', url: '/نشحنها-لك-يلا-لودو/c951781369' }],
    installment: { id: '1860106488', label: 'تقسيط', url: '/تقسيط-يلا-لودو/c1860106488' },
  },
  {
    tabs: [{ id: '1091792076', label: 'يلا لودو ذهب', url: '/يلا-لودو-ذهب/c1091792076' }],
    installment: { id: '176170746', label: 'تقسيط', url: '/تقسيط-يلا-لودو-ذهب/c176170746' },
  },
  {
    tabs: [{ id: '701636593', label: 'سيارات ببجي', url: '/سيارات-ببجي/c701636593' }],
    installment: { id: '725266554', label: 'تقسيط', url: '/تقسيط-سيارات-ببجي/c725266554' },
  },
  {
    tabs: [{ id: '984831467', label: 'شعبية ببجي', url: '/شعبية-ببجي/c984831467' }],
    installment: { id: '1434738163', label: 'تقسيط', url: '/شعبية-ببجي-اقساط/c1434738163' },
  },
  {
    tabs: [{ id: '36229623', label: 'خدمات ببجي', url: '/خدمات-ببجي/c36229623' }],
    installment: { id: '1609272533', label: 'تقسيط', url: '/خدمات-ببجي-تقسيط/c1609272533' },
  },
  {
    tabs: [{ id: '1609953520', label: 'براين روت', url: '/براين-روت/c1609953520' }],
    installment: { id: '2076131058', label: 'تقسيط', url: '/براين-روت-اقساط/c2076131058' },
  },
];

/** The group a category belongs to (as a tab or as its installment page), if any. */
export function quickBuyGroup(categoryId: unknown): QuickBuyGroup | undefined {
  const id = String(categoryId ?? '');
  if (!id) return undefined;
  return GROUPS.find((g) => g.installment?.id === id || g.tabs.some((t) => t.id === id));
}
