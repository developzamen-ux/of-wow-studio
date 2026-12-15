import { useMemo, useEffect, useRef, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Breadcrumb, Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { useMoney } from '../../hooks/useMoney';
import { useOpenSearch } from '../../hooks/useOpenSearch';
import { product as productApi, parseNextPageToken } from '@salla.sa/twilight-theme-engine/api/product';
import type { Category, Product } from '@salla.sa/twilight-theme-engine/types';
import type { ProductListLoaderData } from '@salla.sa/twilight-theme-engine/routes/product-listing';
import { AddToCartForm } from '../product/AddToCartForm';
import { BuyNowButton } from './BuyNowButton';
import { PackExtras } from './PackExtras';
import { MultiPickPanel, type PickedPack } from './MultiPickPanel';
import { PackLadder, amountText } from './PackLadder';
import { PackGrid } from './PackGrid';
import { VictorBolt } from '../common/VictorBolt';
import { packAmount } from '../../lib/packLadder';
import { buildLadder, buildPackGrid, ladderPicker } from '../../lib/packLadder';
import { FormSavedIds } from './FormSavedIds';
import { PackPageReviews } from '../product/ProductReviews';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { QUICK_TYPES, buildQuickBuyGroups, buyWayFor, categoryNumber, gameSections, installmentFor, isCodesWay, payPair, pickedCategoryIds, quickBuyGroup, withoutEmptyWays } from '../../lib/quickBuyGroups';
import { useCategoryChecks, useEmptyWays } from '../../hooks/useEmptyWays';
import { useSavedIds } from '../../hooks/useSavedIds';
import { idFieldOf, playerIdFieldOf } from '../../lib/savedIds';
import { cleanPackName, salesPromise, shortPackNames } from '../../lib/packNames';
import { packUnits } from '../../lib/packUnits';
import { isRegionSet, regionFlag } from '../../lib/regions';
import { SallaInstallment } from '@salla.sa/twilight-components-react/installment';
import { useStorePath } from '../../hooks/useStorePath';
import { useGoBack } from '../../hooks/useGoBack';
import { scrollStrip, useStripDrag } from '../../hooks/useStripDrag';
import { useLocation, useNavigate, useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { ID_HELP_TEXT, idHelpFor } from '../../lib/idHelp';
import { fulfilmentOf, optionPacks, productProfile, type Fulfilment, type ProductProfile } from '../../lib/productProfile';
import { readFilledForm } from '../../lib/buyNow';
import { BagIcon, BoltIcon } from './BuyIcons';

/** 8 pages of 15: more amounts than any category sells. */
const MAX_PAGES = 8;

/**
 * True for a category whose products Salla sells as codes, services or downloads (every
 * one of them), while `quick_buy` is on and the merchant did not list it in
 * `quick_buy_exclude`. A category with regular products keeps Salla's list even when it
 * is in a buy way. Decided from Salla's product types
 * and the merchant's settings, never from a name. Any other listing keeps Salla's list.
 */
export function isQuickBuyListing(
  settings: object | undefined,
  data: Pick<ProductListLoaderData, 'source' | 'products'>
): boolean {
  const s = settings as { quick_buy?: unknown; buy_ways?: unknown; quick_buy_exclude?: unknown } | undefined;
  if (s?.quick_buy === false) return false;
  if (data.source.type !== 'categories') return false;
  const entity = (data.source as { entity?: unknown }).entity;
  const mine = [String(data.source.value ?? ''), ...pickedCategoryIds(entity)].filter(Boolean);
  const excluded = new Set(pickedCategoryIds(s?.quick_buy_exclude));
  if (mine.some((id) => excluded.has(id))) return false;
  const items = data.products ?? [];
  if (items.length === 0 || !items.every((p) => QUICK_TYPES.has(String(p.type)))) return false;
  return true;
}

const isSoldOut = (p: Product) => p.status === 'out' || p.status === 'out-and-notify';

/** The amount picker's price: the sale price when there is one. */
function OptionPrice({ item }: { item: Product }) {
  const { format } = useMoney();
  const value = priceOf(item);
  // A strikethrough only for a real discount: some packs carry a sale price equal to
  // the regular one, which printed the same number twice.
  const onSale = Number(item.regular_price) > value && value > 0;
  return (
    <span className="owq-option__price">
      <bdi className="owq-option__now">{format(value)}</bdi>
      {onSale && <s>{format(Number(item.regular_price) || 0)}</s>}
    </span>
  );
}

/** The real saving, from Salla's regular and sale prices: a small "-20%" corner tag. */
function OptionOff({ item }: { item: Product }) {
  const now = priceOf(item);
  const was = Number(item.regular_price) || 0;
  if (!(was > now && now > 0)) return null;
  const off = Math.round((1 - now / was) * 100);
  if (off < 1) return null;
  return (
    <span className="owq-option__off" aria-hidden="true">
      <bdi dir="ltr">-{off}%</bdi>
    </span>
  );
}

const priceOf = (p: Product) => {
  const onSale = p.sale_price != null && Number(p.sale_price) > 0;
  return Number(onSale ? p.sale_price : p.price) || 0;
};

type Translate = (key: string, fallback: string) => string;

/**
 * What the buy step says happens after paying: how it is fulfilled, from Salla's data
 * or the merchant's choice, never a time the store did not promise. The merchant's own
 * promise (`buy_ways` note) is added as written.
 */
function deliveryText(
  profile: ProductProfile,
  fulfilment: Fulfilment | undefined,
  note: string | undefined,
  t: Translate
): string {
  const field = profile.fields.find((f) => f.required) ?? profile.fields[0];
  const how =
    fulfilment === 'direct'
      ? field?.label
        ? `${t('games.qb_topup_to', 'نشحنها على')} «${field.label}».`
        : t('games.qb_topup_direct', 'نشحنها على حسابك في اللعبة.')
      : fulfilment === 'code'
        ? t('games.qb_code_after', 'تستلم الكود بعد إتمام الدفع.')
        : profile.mode === 'wallet'
          ? t('games.qb_wallet', 'يضاف الرصيد لمحفظتك.')
          : profile.mode === 'digital'
            ? t('games.qb_digital_after', 'تحمّله بعد إتمام الدفع.')
            : '';
  return [how, note].filter(Boolean).join(' ');
}

/** A grid of named packs shows this many before "show all". */
const NAMES_SHOWN = 36;

/** A placeholder from Salla's default theme: no real picture to show. */
const isPlaceholder = (url?: string | null) => !url || /\/themes\/default\//.test(url);

/**
 * Quick buy for a digital category, in three steps on one page: pick the amount (each
 * product of the category), fill what it asks (its own options, e.g. the player ID) and buy.
 * Everything comes from the store: the products, prices, options and the theme's own
 * `AddToCartForm` (cart, buy now, Apple Pay), so nothing here is hard-coded.
 */
/** Quick buy inside another page (the quick-buy page): switches category in place. */
export interface EmbeddedQuickBuy {
  /** A tab, section or payment way was picked: its category number. */
  onCategory: (id: string, pack?: string) => void;
  onClearCategory?: () => void;
}

/** Picks the button (in place) or the link (a page of its own) for a category. */
function CategoryLink({
  embedded,
  id,
  to,
  pack,
  className,
  children,
}: {
  embedded?: EmbeddedQuickBuy;
  id: string;
  to: string;
  /** The pack to open there already picked (its product number). */
  pack?: string;
  className: string;
  children: ReactNode;
}) {
  if (embedded && id) {
    return (
      <button type="button" className={className} onClick={() => embedded.onCategory(id, pack)}>
        {children}
      </button>
    );
  }
  return (
    <Link to={pack ? `${to}${to.includes('?') ? '&' : '?'}pack=${pack}` : to} className={className}>
      {children}
    </Link>
  );
}

export function QuickBuy({
  page,
  source,
  products,
  pagination,
  embedded,
  initialPack,
}: ProductListLoaderData & { embedded?: EmbeddedQuickBuy; initialPack?: string }) {
  const { format } = useMoney();
  const openSearch = useOpenSearch();
  const { theme, store } = useTwilight();
  const { t, locale } = useTranslation();
  const category = source.entity as Category | undefined;
  const title = category?.name || page.title;

  // The loader brings the first page and the API pages by 15 whatever is asked, so a
  // long category (35 UC packs) loads the rest in the browser, page after page.
  const loadAll = async (sourceValue: unknown) => {
    const all = new Map<string, Product>();
    let next: { cursor?: string; page?: number } = {};
    for (let i = 0; i < MAX_PAGES; i += 1) {
      const result = await productApi.list({
        source: 'categories',
        sourceValue: (sourceValue as string | null) ?? null,
        ...next,
      });
      const before = all.size;
      for (const p of result.items) all.set(String(p.id), p);
      // No next page, or a page that added nothing new: the end.
      if (!result.next || all.size === before) break;
      next = parseNextPageToken(result.next);
    }
    return { items: [...all.values()] };
  };
  // A category sold per country (its sections are countries): a «بلد الحساب» step whose
  // pick loads that country's packs (setting `region_step`, on unless turned off).
  const sections = (category?.sub_categories ?? category?.items ?? []).filter((c) => c?.url);
  const regionStep = (theme?.settings as { region_step?: unknown } | undefined)?.region_step !== false
    && isRegionSet(sections);
  const regionIds = regionStep ? sections.map((c) => categoryNumber(c)) : [];
  const [regionId, setRegionId] = useState('');
  const activeRegion = regionStep ? (regionIds.includes(regionId) ? regionId : regionIds[0]) : '';
  const regional = useQuery({
    queryKey: ['games', 'quick-buy', 'all', activeRegion],
    queryFn: () => loadAll(activeRegion),
    enabled: !!activeRegion,
    staleTime: 60_000,
  });
  const loadingRegion = regionStep && !regional.data;
  const loadingRest = !!pagination?.next && !!source.value && !regionStep;
  const rest = useQuery({
    queryKey: ['games', 'quick-buy', 'all', source.value],
    queryFn: () => loadAll(source.value),
    enabled: loadingRest,
    staleTime: 60_000,
  });
  // A long category waits for all its packs before showing any: sorted on the first page
  // only, a cheaper pack from a later page then jumped in front and took the selection.
  // If the later pages fail, the first page shows as it is.
  const loadingPacks = loadingRegion || (loadingRest && !rest.data && !rest.isError);
  // Cheapest first, as a top-up store lists its packs; sold-out ones after the rest.
  // No pack at price 0 (a placeholder, not a gift), and a copy («… (نسخة)») only once.
  const seenPacks = new Set<string>();
  const allItems = (regionStep && regional.data ? regional.data.items : rest.data?.items?.length ? rest.data.items : products)
    .filter((p) => p.status !== 'hidden')
    .filter((p) => priceOf(p) > 0)
    .filter((p) => {
      const key = `${cleanPackName(p.name)}|${priceOf(p)}`;
      if (seenPacks.has(key)) return false;
      seenPacks.add(key);
      return true;
    })
    .slice()
    .sort((a, b) => Number(isSoldOut(a)) - Number(isSoldOut(b)) || priceOf(a) - priceOf(b));
  // A category that mixes units (يلا لودو: gems and gold) asks which first, «ماس | ذهب»,
  // and lists that unit's packs alone: one ladder each instead of a grid of both.
  const units = loadingPacks ? undefined : packUnits(shortPackNames(allItems.map((p) => cleanPackName(p.name))));
  // A pack opened from its own product page (`?pack=<id>`): the game page opens on it,
  // as on a store where the packs are one product's choices.
  const { searchStr } = useLocation();
  const packParam = embedded ? (initialPack ?? '') : (new URLSearchParams(searchStr ?? '').get('pack') ?? '');
  const packIndex = packParam ? allItems.findIndex((p) => String(p.id) === packParam) : -1;
  const [unitKey, setUnitKey] = useState('');
  const activeUnit =
    units?.find((u) => u.key === unitKey) ??
    (packIndex >= 0 && !unitKey ? units?.find((u) => u.indexes.includes(packIndex)) : undefined) ??
    units?.[0];
  const items = activeUnit ? activeUnit.indexes.map((i) => allItems[i]) : allItems;

  // Until the shopper picks, the cheapest pack on sale: of the whole list once the
  // later pages arrive, not of the first page the loader brought.
  const firstAvailable = items.find((p) => !isSoldOut(p)) ?? items[0];
  const [selectedId, setSelectedId] = useState<string>(packParam);
  const chosenProduct = items.find((p) => String(p.id) === selectedId);
  const selected = chosenProduct ?? firstAvailable;
  // Several packs at once (theme setting `quick_buy_multi`, on unless the merchant turns it off).
  const allowMulti = (theme?.settings as { quick_buy_multi?: unknown } | undefined)?.quick_buy_multi !== false;
  const [multi, setMulti] = useState(false);
  const [picks, setPicks] = useState<PickedPack[]>([]);
  const explicitlyPicked = !embedded || !!chosenProduct;
  const showPanel = multi || explicitlyPicked || items.every(isSoldOut);

  // The list item has no options; the details carry them (the player ID field and so on).
  // Switching amounts keeps the current form on screen (dimmed, inert) until the
  // next one's details arrive: no placeholder flash. Touching an amount prefetches
  // them, so most picks have nothing left to wait for.
  // The merchant's buy ways (theme setting `buy_ways`) give the tabs and the installment switch.
  const storePath = useStorePath();
  const goBack = useGoBack();
  const categories = useQuery(categoryApi.queries.list());
  const groups = useMemo(
    () =>
      buildQuickBuyGroups(
        categories.data ?? [],
        (theme?.settings as { buy_ways?: unknown } | undefined)?.buy_ways,
        storePath,
        locale
      ),
    [categories.data, theme?.settings, storePath, locale]
  );
  // The API hashes category ids; the numeric one is in the category's link (…/c123).
  const currentId =
    (category?.id_ != null ? String(category.id_) : undefined) ??
    /\/c(\d+)\/?(?:[?#]|$)/.exec(String(category?.url ?? ''))?.[1] ??
    '';
  // A way whose category is empty right now is not offered (no tab to an empty page).
  const emptyWays = useEmptyWays(quickBuyGroup(groups, currentId), currentId);
  // A parent's sections with nothing to sell are not offered; with only one left, the
  // shopper goes straight to it (no page holding a single card).
  const sectionIds = regionStep ? [] : sections.map((c) => categoryNumber(c)).filter(Boolean);
  const { empty: emptySubs, done: subsDone } = useCategoryChecks(sectionIds);
  const subsChecked = sectionIds.length > 0 && subsDone;
  const liveSubs = sections.filter((c) => !emptySubs.has(categoryNumber(c)));
  const onlySub = !regionStep && subsChecked && liveSubs.length === 1 && sections.length > 1 ? liveSubs[0] : undefined;
  const navigate = useNavigate();
  useEffect(() => {
    if (!onlySub) return;
    const id = categoryNumber(onlySub);
    if (embedded) embedded.onCategory(id);
    else navigate(storePath(String(onlySub.url)), { replace: true });
  }, [onlySub, embedded, navigate, storePath]);
  // Player IDs kept per game: the buy ways of one game (top-up, codes…) share them.
  const idMemory = useSavedIds(quickBuyGroup(groups, currentId)?.name?.trim() || currentId);
  // The other half of the pay step (the installment page from cash, the cash page from
  // installment): its packs give the chosen amount's price there.
  const earlyPair = payPair(quickBuyGroup(groups, currentId), currentId);
  const twinId = earlyPair.cash && earlyPair.installment
    ? (earlyPair.onInstallment ? earlyPair.cash.id : earlyPair.installment.id)
    : '';
  const twin = useQuery({
    queryKey: ['games', 'quick-buy', 'all', twinId],
    queryFn: () => loadAll(twinId),
    enabled: !!twinId && !loadingPacks,
    staleTime: 60_000,
  });
  // The parts of this game the store sells («شحن · شعبية · براين روت · سيارات»).
  const sectionsBar = useMemo(
    () => gameSections(categories.data ?? [], currentId, storePath),
    [categories.data, currentId, storePath]
  );
  const details = useQuery({
    ...productApi.queries.detail(String(selected?.id ?? '')),
    enabled: !!selected && explicitlyPicked && !loadingPacks,
    placeholderData: (previous) => previous,
  });
  const queryClient = useQueryClient();
  const prefetch = (id: string) => {
    void queryClient.prefetchQuery(productApi.queries.detail(id));
  };
  const updating = details.isPlaceholderData;

  // Every pack shows its name as the merchant wrote it: nothing is read out of it.
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? items : items.slice(0, NAMES_SHOWN);

  const panel = useRef<HTMLDivElement>(null);
  const [folded, setFolded] = useState(false);
  const amountList = useRef<HTMLUListElement>(null);
  useStripDrag(amountList);
  const changePackButton = useRef<HTMLButtonElement>(null);
  const restorePackFocus = useRef(false);
  useEffect(() => {
    if (!restorePackFocus.current) return;
    restorePackFocus.current = false;
    if (folded) {
      changePackButton.current?.focus({ preventScroll: true });
    } else {
      const target = amountList.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
        ?? amountList.current?.querySelector<HTMLButtonElement>('button:not(:disabled)');
      target?.focus();
    }
  }, [folded]);
  const formHost = useRef<HTMLDivElement>(null);
  const [nativePack, setNativePack] = useState<{ product: Product; value: string } | null>(null);
  const productDetails = updating ? undefined : details.data;
  const variants = useMemo(() => productDetails ? optionPacks(productDetails) : [], [productDetails]);
  useEffect(() => {
    const form = formHost.current?.querySelector('form');
    if (!form || !productDetails || !variants.length) return;
    const sync = () => {
      const option = readFilledForm(new FormData(form)).options[variants[0].optionId];
      const value = typeof option === 'string' ? option : '';
      setNativePack((current) => current?.product === productDetails && current.value === value
        ? current : { product: productDetails, value });
    };
    const events = ['changed', 'change', 'input'];
    events.forEach((event) => form.addEventListener(event, sync));
    const observer = new MutationObserver(sync);
    observer.observe(form, { childList: true, subtree: true });
    sync();
    return () => {
      observer.disconnect();
      events.forEach((event) => form.removeEventListener(event, sync));
    };
  }, [productDetails, variants]);
  const shouldRevealPanel = useRef(false);
  useEffect(() => {
    // On phones, bring input fields into view only when this pick asks for them.
    // A no-options pack already has the visible sticky summary and payment bar.
    if (!shouldRevealPanel.current || !productDetails) return;
    shouldRevealPanel.current = false;
    const behavior = window.matchMedia('prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    if (productDetails.options?.length && window.matchMedia?.('(max-width: 1023px)').matches) {
      panel.current?.scrollIntoView?.({ behavior, block: 'start' });
    } else if (window.matchMedia?.('(min-width: 1024px)').matches) {
      // No layout jump on desktop; only scroll the few pixels that keep the
      // purchase button clear of Salla's bottom alert when it is masked.
      const alert = document.querySelector('salla-bottom-alert');
      const btn = panel.current?.querySelector('.owq-buynow__btn');
      if (alert && btn) {
        const over = btn.getBoundingClientRect().bottom - alert.getBoundingClientRect().top;
        if (over > 0) window.scrollBy({ top: over + 12, behavior });
      }
    }
  }, [productDetails]);

  const regionSection = sections.find((c) => categoryNumber(c) === activeRegion);
  const regionPicker = regionStep && (
    <section className="owq-card" aria-labelledby="owq-region">
      <h2 id="owq-region" className="owq-step">
        <i className="owq-step__n" aria-hidden="true">1</i>
        {embedded ? (
          <>
            {t('games.qb_region_short', 'البلد.')} <span className="owq-step__ask">{t('games.qb_region_ask', 'وين حسابك؟')}</span>
          </>
        ) : t('games.qb_region', 'بلد الحساب')}
      </h2>
      <div className="owq-regions">
        {sections.map((c) => {
          const id = categoryNumber(c);
          return (
            <button
              key={id}
              type="button"
              className="owq-regions__item"
              aria-pressed={id === activeRegion}
              onClick={() => {
                setRegionId(id);
                setSelectedId('');
                setPicks([]);
                setFolded(false);
              }}
            >
              <span className="owq-regions__flag" aria-hidden="true">{regionFlag(c.name)}</span>
              {c.name}
            </button>
          );
        })}
      </div>
      <p className="owq-regions__warn">
        {t('games.qb_region_warn', 'لازم يطابق بلد حسابك، وإلا ما يشتغل الكود.')}
      </p>
    </section>
  );

  if (!selected) {
    // A country with no packs right now: keep the country step so another can be picked.
    return regionStep ? (
      <div className={`owq${embedded ? ' owq--embedded' : ' container'}`}>
        <div className="owq-layout">
          {regionPicker}
          <p className="owq-multi__empty">{t('games.qb_region_empty', 'ما فيه بطاقات لهذا البلد حاليًا.')}</p>
        </div>
      </div>
    ) : null;
  }

  const onSale = items.filter((p) => !isSoldOut(p));
  const allSoldOut = onSale.length === 0;
  const from = Math.min(...(onSale.length ? onSale : items).map(priceOf));
  const heroImage = !isPlaceholder(category?.image)
    ? category?.image
    : items.map((p) => p.image?.url).find((u) => !isPlaceholder(u));
  const group = withoutEmptyWays(quickBuyGroup(groups, currentId), currentId, emptyWays);
  // The way being bought stays the same whether it is paid in full or in parts.
  const { cash: wayTab, installment: splitTab, onInstallment } = earlyPair;
  const cashTab = wayTab && !emptyWays.has(wayTab.id) ? wayTab : undefined;
  const installTab = splitTab && !emptyWays.has(splitTab.id) ? splitTab : undefined;
  const wayOf = (ids: Array<string | undefined>) => buyWayFor(
    categories.data ?? [],
    (theme?.settings as { buy_ways?: unknown } | undefined)?.buy_ways,
    ids,
    locale
  );
  const ownWay = wayOf([currentId, category?.id != null ? String(category.id) : undefined]);
  // «شدات» under «ببجي تقسيط» is bought as «شدات - نشحنها لك» is: same promise, same ID step.
  const way = onInstallment && wayTab && !ownWay.fulfilment ? { ...wayOf([wayTab.id]), ...(ownWay.note ? { note: ownWay.note } : {}) } : ownWay;
  const idHelp = idHelpFor(theme?.settings, [currentId, category?.id != null ? String(category.id) : undefined], locale);
  // A parent category (every game's cards under one roof) offers its sections, not
  // one long list of unrelated amounts.
  const subs = regionStep ? [] : liveSubs;
  // Short names: the words every pack shares are dropped («نشحن لك 10 شدة» → «10 شدة»),
  // unless the merchant keeps them (setting `pack_short_names`).
  const shortNames = (theme?.settings as { pack_short_names?: unknown } | undefined)?.pack_short_names === false
    ? items.map((p) => p.name)
    : shortPackNames(items.map((p) => cleanPackName(p.name)));
  const nameById = new Map(items.map((p, i) => [String(p.id), shortNames[i]]));
  // The store's "Arabic numerals" option: a pack named only by its size («325») is
  // written in the same digits as the prices and the ladder around it.
  const arabicDigits = false;
  const sized = (name: string) => {
    const bare = name.trim().replace(/,/g, '');
    return /^\d+(?:\.\d+)?$/.test(bare) ? amountText(Number(bare), arabicDigits) : name;
  };
  const nameOf = (p: Product) => sized(nameById.get(String(p.id)) ?? p.name);
  // The ladder picker (setting `pack_picker`): only when every pack's short name holds
  // one size in the same unit; any other list keeps the grid.
  // Otherwise («شبكة») the same packs as a grid of sizes, four to a row.
  const packs = buildLadder(items.map((p, i) => ({
    id: String(p.id),
    name: shortNames[i],
    price: priceOf(p),
    regular: Number(p.regular_price) || undefined,
    out: isSoldOut(p),
  })));
  const ladder = ladderPicker(theme?.settings) ? packs : undefined;
  // The grid, as Abady lays packs out: every size four to a row, the named packs after.
  const grid = buildPackGrid(items.map((p, i) => ({
    id: String(p.id),
    name: shortNames[i],
    price: priceOf(p),
    regular: Number(p.regular_price) || undefined,
    out: isSoldOut(p),
  })));
  // «الأكثر طلبًا»: the pack with the most sales, when Salla counts any.
  const popularId = (() => {
    let best: Product | undefined;
    for (const p of items) {
      const sold = Number((p as Product & { sold_quantity?: unknown }).sold_quantity) || 0;
      if (sold > 0 && !isSoldOut(p) && sold > (Number((best as (Product & { sold_quantity?: unknown }) | undefined)?.sold_quantity) || 0)) best = p;
    }
    return best ? String(best.id) : undefined;
  })();
  const step = regionStep ? 1 : 0;
  const blurb = category?.description?.replace(/<[^>]+>/g, '').trim();

  // The player ID is a text option of the pack itself, which the form draws; the
  // confirmation line names it only when the pack asks for one.
  // What the chosen pack is (top-up by ID, code, wallet...), from Salla's data first:
  // its details once loaded (custom form, options), the list entry until then.
  const buy = productProfile(details.data ?? selected);
  const fulfilment = fulfilmentOf(buy, way.fulfilment);
  const amountOf = (p: Product) => packAmount(cleanPackName(p.name))?.amount;
  const chosenAmount = selected ? amountOf(selected) : undefined;
  const twinPack = chosenAmount
    ? (twin.data?.items ?? []).find((p) => amountOf(p) === chosenAmount && priceOf(p) > 0 && !isSoldOut(p))
    : undefined;
  const twinPrice = twinPack ? priceOf(twinPack) : undefined;
  // The installment price of each size, for the line under the ladder's price: the
  // installment page's own price, or from the cash page its twin's pack of that size.
  const twinBySize = new Map<number, number>();
  if (installTab && !onInstallment) {
    for (const p of twin.data?.items ?? []) {
      const size = amountOf(p);
      if (size && priceOf(p) > 0 && !isSoldOut(p) && !twinBySize.has(size)) twinBySize.set(size, priceOf(p));
    }
  }
  const splitOf = installTab
    ? (pack: { amount: number; price: number }) =>
        onInstallment
          ? { total: pack.price, own: true }
          : twinBySize.has(pack.amount)
            ? { total: twinBySize.get(pack.amount)!, own: false }
            : undefined
    : undefined;
  // The delivery promise every pack name repeated («الشحن في 30 ثانيه») is said here once.
  const promise = salesPromise(items.map((p) => p.name));
  const heroLine = allSoldOut
    ? t('games.qb_all_out_soon', 'نفذت الكمية حاليًا، ترجع قريب.')
    : [way.note, promise].filter(Boolean).join(' ');
  // The ID tip belongs to a pack the shopper must type an ID for, nothing else.
  // A field alone is no proof of a top-up: the merchant's direct way or ID-help picture says so.
  const asksForId = buy.fields.length > 0 && (fulfilment === 'direct' || !!idHelp.image);
  // The player ID field, for the saved-IDs bar: the first text field of a direct top-up,
  // or any text field whose name says ID.
  const idOption = productDetails
    ? (asksForId ? idFieldOf(productDetails.options) : undefined) ?? playerIdFieldOf(productDetails.options)
    : undefined;
  // The ID field as Abady words it: «آيدي اللاعب» over «اكتب أو الصق الآيدي», without
  // the merchant's long label and its repeated hint.
  const idLabel = t('games.qb_id_label', 'آيدي اللاعب');
  const idPlaceholder = t('games.qb_id_placeholder', 'اكتب أو الصق الآيدي');
  const formProduct = useMemo(() => {
    const data = details.data;
    if (!data || !idOption || !Array.isArray(data.options)) return data;
    return {
      ...data,
      options: data.options.map((o) =>
        o && String(o.id) === idOption ? { ...o, name: idLabel, placeholder: idPlaceholder, description: '' } : o
      ),
    } as typeof data;
  }, [details.data, idOption, idLabel, idPlaceholder]);
  const variant = nativePack?.product === productDetails
    ? variants.find((p) => p.valueId === nativePack?.value)
    : undefined;
  const what = variant ? `${nameOf(selected)} · ${variant.name}` : nameOf(selected);
  // A variant remains selectable in Salla's form. Only quote a price until after
  // selection when the form is known to carry a matching, in-stock choice.
  const packPrice = updating || (productDetails && !variants.length && productDetails.starting_price != null)
    ? undefined
    : variants.length ? (variant && !variant.out ? variant.price : undefined) : priceOf(selected);

  const togglePick = (item: Product) => {
    const id = String(item.id);
    setPicks((current) => current.some((p) => String(p.product.id) === id)
      ? current.filter((p) => String(p.product.id) !== id)
      : [...current, { product: item, quantity: 1 }]);
  };
  const switchMulti = () => {
    setFolded(false);
    setMulti((on) => {
      // Turning it on starts from the pack already chosen, so nothing is lost.
      if (!on) setPicks(explicitlyPicked && !isSoldOut(selected) ? [{ product: selected, quantity: 1 }] : []);
      return !on;
    });
  };
  const pickedIds = new Set(picks.map((p) => String(p.product.id)));
  const canMulti = allowMulti && onSale.length > 1;

  const choose = (id: string, returnFocus: boolean) => {
    shouldRevealPanel.current = !explicitlyPicked || id !== String(selected.id);
    setSelectedId(id);
    // On the quick-buy page the picked pack folds into one line, as a step done.
    if (embedded) {
      restorePackFocus.current = returnFocus;
      setFolded(true);
    }
  };

  const sectionNav = sectionsBar.sections.length > 1 && (
    <nav className="owq-sections" aria-label={t('games.qb_sections', 'أقسام اللعبة')}>
      {sectionsBar.sections.map((sec) =>
        sec.id === sectionsBar.current ? (
          <span key={sec.id} className="owq-sections__item is-active" aria-current="page">{sec.label}</span>
        ) : (
          <CategoryLink key={sec.id} embedded={embedded} id={sec.id} to={sec.url} className="owq-sections__item">
            {sec.label}
          </CategoryLink>
        )
      )}
    </nav>
  );

  // The ways stay in sight on the installment page too, its own way marked: paying in
  // parts is a payment choice, not another way to be topped up.
  const methodTabs = (group && group.tabs.some((tab) => tab.id !== wayTab?.id)) && (
    <nav className="owq-tabs" aria-label={t('games.qb_ways', 'طريقة الشحن')}>
      {group.tabs.map((tab) => {
        // Codes come as a code after paying; every other way charges the player's ID.
        const codes = isCodesWay(tab);
        // From an installment page to a way that is sold in parts too: still in parts.
        const target = (onInstallment && group.installments && installmentFor(group, tab.id)) || tab;
        const body = (
          <>
            <span className="owq-tabs__icon" aria-hidden="true">
              {codes ? (
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="7" width="18" height="10" rx="2.5" /><path d="M7 12h4M15 12h2" /></svg>
              ) : (
                <svg viewBox="16 10 38 46" width="18" height="18" fill="currentColor"><path d="M50 13H39l-8 20h7l-8 19 20-25h-8Z" /></svg>
              )}
            </span>
            <span className="owq-tabs__text">
              <b>{tab.label}</b>
              <small>{codes ? t('games.qb_way_codes', 'كود يوصلك بعد الدفع') : t('games.qb_way_direct', 'على آيديك مباشرة')}</small>
            </span>
          </>
        );
        return tab.id === wayTab?.id ? (
          <span key={tab.id} className="owq-tabs__item is-active" aria-current={tab.id === currentId ? 'page' : 'true'}>
            {body}
          </span>
        ) : (
          <CategoryLink key={tab.id} embedded={embedded} id={target.id} to={target.url} className="owq-tabs__item">
            {body}
          </CategoryLink>
        );
      })}
    </nav>
  );


  return (
    <div className={`owq${embedded ? ' owq--embedded' : ' container'}${showPanel ? ' owq--show-panel' : ''}`}>
      {!embedded && <Breadcrumb page={page} />}

      {!embedded && (
      <div className="owq-topbar">
        <button
          type="button"
          className="owq-topbar__btn"
          aria-label={t('games.back', 'رجوع')}
          onClick={goBack}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
        </button>
        <button
          type="button"
          className="owq-topbar__btn owq-topbar__btn--end"
          aria-label={t('games.search', 'بحث')}
          onClick={openSearch}
        >
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
        </button>
        <Link to="/cart" className="owq-topbar__btn" aria-label={t('games.cart', 'السلة')}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 8h14l-1.5 11a2 2 0 0 1-2 1.7h-7A2 2 0 0 1 6.5 19Z" /><path d="M9 8a3 3 0 0 1 6 0" /></svg>
        </Link>
      </div>
      )}

      <header className="owq-hero">
        {!embedded && <VictorBolt className="ow-bolt--hero" />}
        {heroImage ? (
          <Image src={heroImage} alt="" width={64} height={64} className="owq-hero__img" priority />
        ) : (
          <span className="owq-hero__img owq-hero__img--icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 11h4M8 9v4M15 12h.01M18 10h.01M17.3 5H6.7a4 4 0 0 0-4 3.6l-.6 5.6A3 3 0 0 0 5 17.5c1 0 1.9-.5 2.4-1.3L8.5 15h7l1.1 1.2a3 3 0 0 0 5.3-2l-.6-5.6A4 4 0 0 0 17.3 5Z" />
            </svg>
          </span>
        )}
        <div className="owq-hero__copy">
          {embedded ? <h2 className="owq-hero__title">{title}</h2> : <h1 className="owq-hero__title">{title}</h1>}
          {regionSection && (
            <span className="owq-hero__region">
              <span aria-hidden="true">{regionFlag(regionSection.name)}</span> {regionSection.name}
            </span>
          )}
          <p className="owq-hero__desc">
            {blurb || (loadingPacks ? (
              // The lowest price is only known once every pack is in.
              <span className="owq-hero__wait" aria-hidden="true" />
            ) : (
              <>
                {t('games.qb_from', 'من')} <bdi>{format(from)}</bdi>
                {heroLine && <>، {heroLine}</>}
              </>
            ))}
          </p>
          {/* The phone's gold line under the name, as Abady writes it. */}
          {!embedded && (
            <p className="owq-hero__tag">
              {/كود|اكواد|أكواد|code/i.test(title)
                ? t('games.qb_tag_codes', 'كود يوصلك بعد الدفع مباشرة')
                : t('games.qb_tag_direct', 'على آيديك بسرعة صاروخية')}
            </p>
          )}
          {!subs.length && !multi && explicitlyPicked && !folded && !allSoldOut && !loadingPacks && !isSoldOut(selected) && (
            <p className="owq-hero__pick" aria-live="polite">
              <span className="owq-hero__pick-what">{what}</span>
              {packPrice != null && <bdi className="owq-hero__pick-price">{format(packPrice)}</bdi>}
            </p>
          )}
        </div>
        {embedded?.onClearCategory && (
          <button type="button" className="owq-hero__change" onClick={embedded.onClearCategory}>
            {t('games.qb_change', 'تغيير')}
          </button>
        )}
        {embedded && !subs.length && sectionNav}
        {embedded && !subs.length && methodTabs}
      </header>

      {subs.length > 0 ? (
        <nav className="owq-subs" aria-label={t('games.sections', 'الأقسام')}>
          <ul>
            {subs.map((sub) => (
              <li key={String(sub.id)}>
                <CategoryLink embedded={embedded} id={/\/c(\d+)/.exec(String(sub.url))?.[1] ?? ''} to={sub.url} className="owq-subs__item">
                  <span className="owq-subs__name">{sub.name}</span>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
                </CategoryLink>
              </li>
            ))}
          </ul>
        </nav>
      ) : (
      <div className="owq-layout">
        {!embedded && sectionNav}
        {!embedded && methodTabs}

        {regionPicker}

        <section className="owq-card" aria-labelledby="owq-pick">
          <div className="owq-step-row">
          <h2 id="owq-pick" className="owq-step">
            <i className="owq-step__n" aria-hidden="true">{1 + step}</i>
            {embedded && !multi ? (
              <>
                {t('games.qb_pick_short', 'الفئة.')} <span className="owq-step__ask">{t('games.qb_pick_ask', 'كم تبي؟')}</span>
              </>
            ) : multi ? t('games.qb_pick_many', 'اختر الفئات') : t('games.qb_pick', 'اختر الفئة')}
          </h2>
            {canMulti && (
              <button type="button" className="owq-multi-toggle" aria-pressed={multi} onClick={switchMulti}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><path d="M14 17.5h7M17.5 14v7" /></svg>
                {t('games.qb_multi', 'اختيار متعدد')}
              </button>
            )}
          </div>
          {units && activeUnit && (
            <div className="owq-regions owq-units" role="group" aria-label={t('games.qb_unit', 'النوع')}>
              {units.map((u) => (
                <button
                  key={u.key}
                  type="button"
                  className="owq-regions__item"
                  aria-pressed={u.key === activeUnit.key}
                  onClick={() => {
                    setUnitKey(u.key);
                    setSelectedId('');
                    setPicks([]);
                  }}
                >
                  {u.label}
                </button>
              ))}
            </div>
          )}
          {multi && <p className="owq-multi__lead">{t('games.qb_multi_lead', 'اختر أكثر من فئة وأضفها للسلة مرة وحدة.')}</p>}
          {folded && embedded && !multi ? (
            <p className="owq-picked">
              <span className="owq-picked__what">{what}</span>
              <button type="button" ref={changePackButton} className="owq-picked__change" onClick={() => {
                restorePackFocus.current = true;
                setFolded(false);
              }}>
                {t('games.qb_change', 'تغيير')}
              </button>
            </p>
          ) : (
          loadingPacks ? (
            <div className="owq-loading" aria-busy="true" aria-live="polite">
              <span />
              <span />
              <span />
            </div>
          ) : ladder && !multi ? (
            <PackLadder
              ladder={ladder}
              selectedId={String(selected.id)}
              onPick={(id) => {
                shouldRevealPanel.current = false;
                setSelectedId(id);
              }}
              onPrefetch={prefetch}
              splitOf={splitOf}
            />
          ) : grid && !multi ? (
            <PackGrid
              ladder={grid.sized}
              named={grid.named}
              selectedId={String(selected.id)}
              picked={explicitlyPicked}
              popularId={popularId}
              onPick={(id) => choose(id, false)}
              onPrefetch={prefetch}
            />
          ) : <>
          <ul ref={amountList} className="owq-options owq-options--names">
            {visible.map((item) => {
              const id = String(item.id);
              const out = isSoldOut(item);
              return (
                <li key={id}>
                  <button
                    type="button"
                    className="owq-option"
                    aria-pressed={multi ? pickedIds.has(id) : explicitlyPicked && !out && id === String(selected.id)}
                    disabled={out}
                    onClick={(event) => (multi ? togglePick(item) : choose(id, event.detail === 0))}
                    onPointerEnter={() => prefetch(id)}
                    onPointerDown={() => prefetch(id)}
                    onFocus={() => prefetch(id)}
                  >
                    {!out && <OptionOff item={item} />}
                    {multi && !out && <span className="owq-option__check" aria-hidden="true" />}
                    <span className="owq-option__name">{nameOf(item)}</span>
                    {out ? (
                      <span className="owq-option__out">{t('games.sold_out', 'نفذت الكمية')}</span>
                    ) : (
                      <OptionPrice item={item} />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          {visible.length > 6 && (
            <div className="owq-strip-nav">
              <button type="button" className="owq-strip-nav__btn" aria-label={t('games.qb_prev', 'السابق')} onClick={() => scrollStrip(amountList.current, -1)}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
              </button>
              <span className="owq-strip-nav__hint">{t('games.qb_swipe', 'اسحب لباقي الفئات')}</span>
              <button type="button" className="owq-strip-nav__btn" aria-label={t('games.qb_next', 'التالي')} onClick={() => scrollStrip(amountList.current, 1)}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
              </button>
            </div>
          )}
          {items.length > NAMES_SHOWN && (
            <button type="button" className="owq-more" aria-expanded={showAll} onClick={() => setShowAll((v) => !v)}>
              <span>
                {showAll ? t('games.qb_show_less', 'عرض أقل') : t('games.qb_show_all', 'عرض كل الخيارات')}
              </span>
              {!showAll && <span className="owq-more__count">{items.length}</span>}
              <svg className="owq-more__chevron" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
          )}
          </>
          )}
        </section>

        {installTab && cashTab && (
          <section className="owq-card" aria-labelledby="owq-pay">
            <h2 id="owq-pay" className="owq-step">
              <i className="owq-step__n" aria-hidden="true">{2 + step}</i>
              {t('games.qb_payment', 'طريقة الدفع')}
            </h2>
            <div className="owq-pay">
              {onInstallment ? (
                <CategoryLink embedded={embedded} id={cashTab.id} to={cashTab.url} pack={twinPack && String(twinPack.id)} className="owq-pay__item">
                  <span className="owq-pay__icon owq-pay__icon--card" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M3 10h18M7 15h3" /></svg></span>
                  <strong>{t('games.qb_pay_card', 'بطاقة')}</strong>
                  <span>{twinPrice != null ? <>{format(twinPrice)} · {t('games.qb_pay_once', 'دفعة وحدة')}</> : t('games.qb_pay_full', 'تدفع المبلغ كامل')}</span>
                </CategoryLink>
              ) : (
                <span className="owq-pay__item is-active" aria-current="true">
                  <span className="owq-pay__icon owq-pay__icon--card" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M3 10h18M7 15h3" /></svg></span>
                  <strong>{t('games.qb_pay_card', 'بطاقة')}</strong>
                  <span>{t('games.qb_pay_full', 'تدفع المبلغ كامل')}</span>
                </span>
              )}
              {onInstallment ? (
                <span className="owq-pay__item is-active" aria-current="true">
                  <span className="owq-pay__icon owq-pay__icon--split" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 3a9 9 0 1 1-8.5 6" /></svg></span>
                  <strong>{installTab.label}</strong>
                  <span>{t('games.qb_pay_split_many', 'على 4 إلى 6 دفعات')}</span>
                </span>
              ) : (
                <CategoryLink embedded={embedded} id={installTab.id} to={installTab.url} pack={twinPack && String(twinPack.id)} className="owq-pay__item">
                  <span className="owq-pay__icon owq-pay__icon--split" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 3a9 9 0 1 1-8.5 6" /></svg></span>
                  <strong>{installTab.label}</strong>
                  <span>{twinPrice != null ? <>{format(twinPrice)} · {t('games.qb_pay_split', 'على دفعات')}</> : t('games.qb_pay_split_many', 'على 4 إلى 6 دفعات')}</span>
                </CategoryLink>
              )}
            </div>
          </section>
        )}

        {multi && (
          <section className="owq-card owq-panel" aria-labelledby="owq-buy">
            <h2 id="owq-buy" className="owq-step">
              <i className="owq-step__n" aria-hidden="true">
                {(installTab && cashTab ? 3 : 2) + step}
              </i>
              {t('games.qb_checkout', 'أكمل الشراء')}
            </h2>
            <MultiPickPanel
              picks={picks}
              priceOf={priceOf}
              sticky={!!embedded}
              onQuantity={(id, quantity) => setPicks((current) => current.map((p) => String(p.product.id) === id ? { ...p, quantity } : p))}
              onRemove={(id) => setPicks((current) => current.filter((p) => String(p.product.id) !== id))}
              onAdded={(ids) => setPicks((current) => current.filter((p) => !ids.includes(String(p.product.id))))}
              idMemory={idMemory}
            />
          </section>
        )}
        {showPanel && !multi && !loadingPacks && <section className={`owq-card owq-panel${allSoldOut ? ' owq-panel--out' : ''}`} ref={panel} aria-labelledby="owq-buy">
          <h2 id="owq-buy" className="owq-step">
            <i className="owq-step__n" aria-hidden="true">
              {(installTab && cashTab ? 3 : 2) + step}
            </i>
            {t('games.qb_checkout', 'أكمل الشراء')}
          </h2>
          <div className="owq-summary">
            {!isPlaceholder(selected.image?.url) && (
              <Image src={selected.image!.url} alt="" width={64} height={64} />
            )}
            <div>
              <strong>{sized(selected.name)}</strong>
              {(selected.subtitle || selected.promotion_title) && (
                <span>{selected.subtitle || selected.promotion_title}</span>
              )}
            </div>
          </div>
          <p className="owq-confirm" aria-live="polite">
            {isSoldOut(selected) ? (
              <span className="owq-confirm__line owq-confirm__line--out">
                {allSoldOut
                  ? t('games.qb_all_packs_out', 'كل الفئات نافدة حاليًا، ترجع قريب.')
                  : t('games.qb_pack_out', 'هذي الفئة نافدة حاليًا، اختر فئة ثانية.')}
              </span>
            ) : (
              <>
                {packPrice != null && (
                  <span className="owq-confirm__total">
                    {t('games.qb_total', 'المجموع')} <strong><bdi>{format(packPrice)}</bdi></strong>
                  </span>
                )}
                {variant?.out && (
                  <span className="owq-confirm__line owq-confirm__line--out">
                    {t('games.qb_pack_out', 'هذي الفئة نافدة حاليًا، اختر فئة ثانية.')}
                  </span>
                )}
                <span className="owq-confirm__line">
                  {deliveryText(buy, fulfilment, way.note, t)}
                </span>
              </>
            )}
          </p>
          {!isSoldOut(selected) && packPrice != null && <SallaInstallment price={String(packPrice)} />}
          {asksForId && (
            <details className="owq-idhelp">
              <summary>{t('games.qb_where_id', 'وين ألقى الآيدي؟')}</summary>
              <p>{idHelp.text === ID_HELP_TEXT ? t('games.id_help', ID_HELP_TEXT) : idHelp.text}</p>
              {idHelp.image && <Image src={idHelp.image} alt={t('games.qb_where_id_alt', 'مكان الآيدي داخل اللعبة')} width={480} height={270} />}
            </details>
          )}
          {allSoldOut && !explicitlyPicked ? null : details.data ? (
            <>
            <div
              ref={formHost}
              className={`owq-form${updating ? ' is-updating' : ''}`}
              aria-busy={updating}
              inert={updating || undefined}
            >
              <AddToCartForm key={String(details.data.id)} product={formProduct ?? details.data} />
            </div>
            {!isSoldOut(selected) && (
              <FormSavedIds
                formHost={formHost}
                optionId={idOption}
                memory={idMemory}
                formKey={productDetails}
                confirmWhat={asksForId ? what : undefined}
              />
            )}
            {!isSoldOut(selected) && <PackExtras productId={details.data.id} />}
            {/* Salla's own buy now (store setting) already checks the required fields and
                goes to checkout; ours stands in only where the store has it off. */}
            {/* On the quick-buy page a pinned summary bar takes over from Salla's.
                It renders outside the form host so the sticky bar's containing
                block is the whole panel, leaving room to clear the store notice. */}
            {!isSoldOut(selected) && !updating && (embedded || !(details.data.can_quick_buy ?? !!store?.settings?.buy_now)) && (
                <BuyNowButton
                  key={`buy-${details.data.id}`}
                  product={details.data}
                  formHost={formHost}
                  unavailable={variant?.out === true}
                  {...(embedded
                    ? {
                        sticky: true,
                        summary: (
                          <>
                            {!isPlaceholder(selected.image?.url) && (
                              <Image
                                src={selected.image!.url}
                                alt=""
                                width={40}
                                height={40}
                                className="owq-buynow__thumb"
                              />
                            )}
                            <span className="owq-buynow__what">
                              {title} · {what}
                            </span>
                            {packPrice != null && <bdi className="owq-buynow__price">{format(packPrice)}</bdi>}
                          </>
                        ),
                      }
                    : {})}
                />
              )}
            </>
          ) : details.isError ? (
            <a className="owq-fallback" href={selected.url}>
              {t('games.qb_open_product', 'افتح صفحة المنتج')}
            </a>
          ) : (
            <div className="owq-loading" aria-busy="true" aria-live="polite">
              <span />
              <span />
              <span />
            </div>
          )}
        </section>}
      </div>
      )}
      {embedded && !multi && !explicitlyPicked && !allSoldOut && items.length > 0 && (
        <aside className="qbp__guide" aria-labelledby="qbp-pack-guide-title">
          <div className="qbp__guide-copy">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
              <path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z" />
            </svg>
            <div>
              <strong id="qbp-pack-guide-title">{t('games.qbp_no_pack', 'لا يوجد اختيار بعد')}</strong>
              <p>{t('games.qbp_pick_pack', 'اختر البطاقة للمتابعة.')}</p>
            </div>
          </div>
          <div className="qbp__guide-actions">
            <button type="button" disabled><BoltIcon />{t('games.qb_add_and_pay', 'أضف وادفع')}</button>
            <button type="button" disabled><BagIcon />{t('games.qb_add_to_cart', 'أضف للسلة')}</button>
          </div>
        </aside>
      )}
      {/* The chosen pack's customer reviews, as on its own product page. */}
      {!embedded && !allSoldOut && <PackPageReviews productId={selected.id} />}
    </div>
  );
}
