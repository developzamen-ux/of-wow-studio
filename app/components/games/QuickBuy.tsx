import { useMemo, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Breadcrumb, Image, Link } from '@salla.sa/twilight-theme-engine/common';
import { useMoney } from '@salla.sa/twilight-theme-engine/hooks/useMoney';
import { product as productApi, parseNextPageToken } from '@salla.sa/twilight-theme-engine/api/product';
import type { Category, Product } from '@salla.sa/twilight-theme-engine/types';
import type { ProductListLoaderData } from '@salla.sa/twilight-theme-engine/routes/product-listing';
import { AddToCartForm } from '../product/AddToCartForm';
import { category as categoryApi } from '@salla.sa/twilight-theme-engine/api/category';
import { buildQuickBuyGroups, quickBuyGroup } from '../../lib/quickBuyGroups';
import { useStorePath } from '../../hooks/useStorePath';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { ID_HELP_TEXT, idHelpFor } from '../../lib/idHelp';
import { categoryProfile, deliveryLine, pickQuestionFor, productProfile } from '../../lib/productProfile';

/** Product types sold as a top-up / code / service: the ones the quick-buy view is for. */
const QUICK_TYPES = new Set(['digital', 'codes', 'service']);
/** 8 pages of 15: more amounts than any category sells. */
const MAX_PAGES = 8;

/**
 * True for a category whose products are all digital (cards, codes, top-ups), while the
 * merchant keeps `quick_buy` on. Every other listing keeps the regular product grid.
 */
export function isQuickBuyListing(
  settings: object | undefined,
  data: Pick<ProductListLoaderData, 'source' | 'products'>
): boolean {
  if ((settings as { quick_buy?: unknown } | undefined)?.quick_buy === false) return false;
  if (data.source.type !== 'categories') return false;
  const items = data.products ?? [];
  return items.length > 0 && items.every((p) => QUICK_TYPES.has(String(p.type)));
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
      {format(value)}
      {onSale && <s>{format(Number(item.regular_price) || 0)}</s>}
    </span>
  );
}

const priceOf = (p: Product) => {
  const onSale = p.sale_price != null && Number(p.sale_price) > 0;
  return Number(onSale ? p.sale_price : p.price) || 0;
};

/**
 * "2125 شدة" → { value: "2,125", unit: "شدة" }: a top-up pack is its number, so
 * the picker shows that large (Western digits, grouped) and keeps the unit for the
 * heading. A name that does not start with a number gets no short form.
 */
export function amountLabel(
  name: string
): { value: string; unit: string; tag?: string } | null {
  const fmt = (raw: string) => {
    const n = Number(raw.replace(/,/g, ''));
    return Number.isFinite(n) ? n.toLocaleString('en-US') : null;
  };
  const lead = /^\s*(\d[\d,]*(?:\.\d+)?)\s*(.*)$/.exec(name);
  if (lead) {
    const value = fmt(lead[1]);
    return value ? { value, unit: lead[2].trim().split(/\s+/)[0] ?? '' } : null;
  }
  // A pack named later in the name: "عرض الرويل باس 1 - 720 شدة" → 720, tagged with
  // what the offer is ("الرويل باس 1"); "نشحن لك 660 شدة تقسيط" or "يلا لودو 68500
  // ذهب" → the number, whatever comes before or after it.
  const offer = new RegExp(`^(.*?)[\\s\\-–]*(\\d[\\d,]*)\\s*(${UNIT_WORDS})(?:[\\s\\-–].*)?$`).exec(name);
  if (offer) {
    const value = fmt(offer[2]);
    const tag = offer[1]
      .replace(/^\s*(?:عرض|نشحن لك|شحن)\s*/, '')
      .replace(/[\s\-–]+$/, '')
      .trim();
    return value ? { value, unit: offer[3], tag: tag || undefined } : null;
  }
  return null;
}

const UNITS: Record<string, string> = { شدة: 'شدة', شدات: 'شدة', شده: 'شدة', ماسة: 'ماسة', ماسه: 'ماسة', ذهب: 'ذهب', جوهرة: 'جوهرة', بوند: 'بوند' };
const UNIT_WORDS = Object.keys(UNITS).join('|');

/**
 * A short label for each pack that is not a number ("بطاقة ايتونز سعودي 100ريال"):
 * the words most packs of the category share (the brand, "بطاقة") say nothing, so
 * each keeps only what tells it apart ("سعودي 100 ريال"). A name left empty keeps
 * its full form.
 */
export function shortNames(names: string[]): string[] {
  const split = (name: string) =>
    name
      .replace(/(\d)(?=[^\d\s.,])/g, '$1 ')
      .replace(/([^\d\s.,$])(?=\d)/g, '$1 ')
      .split(/\s+/)
      .filter((w) => w && !/^[-–—|]$/.test(w));
  const words = names.map(split);
  if (names.length < 3) return names;
  const counts = new Map<string, number>();
  for (const list of words) for (const w of new Set(list)) counts.set(w, (counts.get(w) ?? 0) + 1);
  // A currency belongs with its number ("50 ريال"), however many packs carry it.
  const keep = (w: string) => /\d|^(?:ريال|ر\.س|دولار|\$|يورو|درهم)$/.test(w);
  const common = (w: string) => (counts.get(w) ?? 0) >= names.length * 0.6 && !keep(w);
  return words.map((list, i) => {
    const kept = list.filter((w) => !common(w)).join(' ');
    return kept || names[i];
  });
}

/** A grid of named packs shows this many before "show all". */
const NAMES_SHOWN = 12;

/** A placeholder from Salla's default theme: no real picture to show. */
const isPlaceholder = (url?: string | null) => !url || /\/themes\/default\//.test(url);

/**
 * Quick buy for a digital category, in three steps on one page: pick the amount (each
 * product of the category), fill what it asks (its own options, e.g. the player ID) and buy.
 * Everything comes from the store: the products, prices, options and the theme's own
 * `AddToCartForm` (cart, buy now, Apple Pay), so nothing here is hard-coded.
 */
export function QuickBuy({ page, source, products, pagination }: ProductListLoaderData) {
  const { format } = useMoney();
  const category = source.entity as Category | undefined;
  const title = category?.name || page.title;

  // The loader brings the first page and the API pages by 15 whatever is asked, so a
  // long category (35 UC packs) loads the rest in the browser, page after page.
  const rest = useQuery({
    queryKey: ['games', 'quick-buy', 'all', source.value],
    queryFn: async () => {
      const all = new Map<string, Product>();
      let next: { cursor?: string; page?: number } = {};
      for (let i = 0; i < MAX_PAGES; i += 1) {
        const result = await productApi.list({
          source: 'categories',
          sourceValue: source.value ?? null,
          ...next,
        });
        const before = all.size;
        for (const p of result.items) all.set(String(p.id), p);
        // No next page, or a page that added nothing new: the end.
        if (!result.next || all.size === before) break;
        next = parseNextPageToken(result.next);
      }
      return { items: [...all.values()] };
    },
    enabled: !!pagination?.next && !!source.value,
    staleTime: 60_000,
  });
  // Cheapest first, as a top-up store lists its packs; sold-out ones after the rest.
  const items = (rest.data?.items?.length ? rest.data.items : products)
    .filter((p) => p.status !== 'hidden')
    .slice()
    .sort((a, b) => Number(isSoldOut(a)) - Number(isSoldOut(b)) || priceOf(a) - priceOf(b));

  // Until the shopper picks, the cheapest pack on sale: of the whole list once the
  // later pages arrive, not of the first page the loader brought.
  const firstAvailable = items.find((p) => !isSoldOut(p)) ?? items[0];
  const [selectedId, setSelectedId] = useState<string>('');
  const selected = (selectedId && items.find((p) => String(p.id) === selectedId)) || firstAvailable;

  // The list item has no options; the details carry them (the player ID field and so on).
  // Switching amounts keeps the current form on screen (dimmed, inert) until the
  // next one's details arrive: no placeholder flash. Touching an amount prefetches
  // them, so most picks have nothing left to wait for.
  // The store's categories, grouped by game, give the tabs (cash ways / installments).
  const storePath = useStorePath();
  const categories = useQuery(categoryApi.queries.list());
  const groups = useMemo(
    () => buildQuickBuyGroups(categories.data ?? [], storePath),
    [categories.data, storePath]
  );
  const details = useQuery({
    ...productApi.queries.detail(String(selected?.id ?? '')),
    enabled: !!selected,
    placeholderData: (previous) => previous,
  });
  const queryClient = useQueryClient();
  const prefetch = (id: string) => {
    void queryClient.prefetchQuery(productApi.queries.detail(id));
  };
  const updating = details.isPlaceholderData;

  // Packs that are numbers (UC, diamonds…) get the compact picker; gift cards keep
  // their full names.
  const compact =
    items.length > 0 && items.filter((p) => amountLabel(p.name)).length >= items.length * 0.7;
  // A tag on most packs is the game's name ("يلا لودو"), not an offer: drop it.
  const tagCounts = new Map<string, number>();
  for (const p of items) {
    const tag = amountLabel(p.name)?.tag;
    if (tag) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
  }
  const offerTag = (name: string) => {
    const tag = amountLabel(name)?.tag;
    return tag && (tagCounts.get(tag) ?? 0) < Math.max(2, items.length / 2) ? tag : undefined;
  };
  const short = shortNames(items.map((p) => p.name));
  // Number packs swipe in two rows; named packs (gift cards, items) wrap in two
  // readable columns, the first dozen and then "show all".
  const swipe = compact && items.length > 6;
  const [showAll, setShowAll] = useState(false);
  const visible = compact || showAll ? items : items.slice(0, NAMES_SHOWN);
  const strip = useRef<HTMLUListElement>(null);
  const [pages, setPages] = useState(1);
  const [stripPage, setStripPage] = useState(0);
  useEffect(() => {
    const el = strip.current;
    if (!el || !swipe) return;
    const measure = () => {
      setPages(Math.max(1, Math.ceil(el.scrollWidth / el.clientWidth - 0.05)));
      setStripPage(Math.round(Math.abs(el.scrollLeft) / el.clientWidth));
    };
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      el.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [swipe, items.length]);

  const panel = useRef<HTMLDivElement>(null);
  const picked = useRef(false);
  useEffect(() => {
    // On phones the form sits under the amounts: bring it up after a pick, not on load.
    if (!picked.current) return;
    if (window.matchMedia?.('(max-width: 1023px)').matches) {
      panel.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }
  }, [selectedId]);

  const { theme } = useTwilight();
  const { t, locale } = useTranslation();
  const idHelp = idHelpFor(theme?.settings, category?.name, locale);
  if (!selected) return null;

  const onSale = items.filter((p) => !isSoldOut(p));
  const allSoldOut = onSale.length === 0;
  const from = Math.min(...(onSale.length ? onSale : items).map(priceOf));
  const heroImage = !isPlaceholder(category?.image)
    ? category?.image
    : items.map((p) => p.image?.url).find((u) => !isPlaceholder(u));
  // The API hashes category ids; the numeric one is in the category's link (…/c123).
  const currentId =
    (category?.id_ != null ? String(category.id_) : undefined) ??
    /\/c(\d+)\/?(?:[?#]|$)/.exec(String(category?.url ?? ''))?.[1] ??
    '';
  const group = quickBuyGroup(groups, currentId);
  const onInstallment = !!group?.installment && group.installment.id === currentId;
  const cashTab = group?.tabs[0];
  // A parent category (every game's cards under one roof) offers its sections, not
  // one long list of unrelated amounts.
  const subs = (category?.sub_categories ?? category?.items ?? []).filter((c) => c?.url);
  const blurb = category?.description?.replace(/<[^>]+>/g, '').trim();

  // The player ID is a text option of the pack itself, which the form draws; the
  // confirmation line names it only when the pack asks for one.
  // What the chosen pack is (top-up by ID, code, wallet...), from Salla's data first:
  // its details once loaded (custom form, options), the list entry until then.
  const buy = productProfile(details.data ?? selected);
  const asksForId = buy.mode === 'topup';
  const label = amountLabel(selected.name);
  const amount = productProfile(selected).amount;
  const what = label
    ? `${label.value} ${UNITS[label.unit] ?? label.unit}`.trim()
    : amount?.unit === '$'
      ? `$${amount.value}`
      : amount
        ? `${amount.value} ${amount.unit}`
        : selected.name;

  const choose = (id: string) => {
    picked.current = true;
    setSelectedId(id);
  };

  return (
    <div className="owq container">
      <Breadcrumb page={page} />

      <div className="owq-topbar">
        <button
          type="button"
          className="owq-topbar__btn"
          aria-label={t('games.back', 'رجوع')}
          onClick={() => {
            if (window.history.length > 1) window.history.back();
            else window.location.assign('/');
          }}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
        </button>
        <Link to="/cart" className="owq-topbar__btn owq-topbar__btn--end" aria-label={t('games.cart', 'السلة')}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9L5 8Z" /><path d="M9 10V7a3 3 0 0 1 6 0v3" /></svg>
        </Link>
        <button
          type="button"
          className="owq-topbar__btn"
          aria-label={t('games.search', 'بحث')}
          onClick={() => window.salla?.event?.dispatch('search::open')}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4-4" /></svg>
        </button>
      </div>

      <header className="owq-hero">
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
          <h1 className="owq-hero__title">{title}</h1>
          <p className="owq-hero__desc">
            {blurb || (
              <>
                {t('games.qb_from', 'من')} <bdi>{format(from)}</bdi>،{' '}
                {allSoldOut
                  ? t('games.qb_all_out_soon', 'نفذت الكمية حاليًا، ترجع قريب.')
                  : group?.installment
                    ? t('games.qb_cash_or_installments', 'ادفع كاش أو قسّطها على دفعات.')
                    : t('games.qb_instant', 'يوصلك فورًا بعد الدفع.')}
              </>
            )}
          </p>
          {!subs.length && !allSoldOut && !isSoldOut(selected) && (
            <p className="owq-hero__pick" aria-live="polite">
              <span className="owq-hero__pick-what">{what}</span>
              <bdi className="owq-hero__pick-price">{format(priceOf(selected))}</bdi>
            </p>
          )}
        </div>
      </header>

      {subs.length > 0 ? (
        <nav className="owq-subs" aria-label={t('games.sections', 'الأقسام')}>
          <ul>
            {subs.map((sub) => (
              <li key={String(sub.id)}>
                <Link to={sub.url} className="owq-subs__item">
                  <span className="owq-subs__name">{sub.name}</span>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : (
      <div className="owq-layout">
        {(group && group.tabs.length > 1 && !onInstallment) && (
          <nav className="owq-tabs" aria-label={t('games.qb_ways', 'طريقة الشحن')}>
            {group.tabs.map((tab) =>
              tab.id === currentId ? (
                <span key={tab.id} className="owq-tabs__item is-active" aria-current="page">
                  {tab.label}
                </span>
              ) : (
                <Link key={tab.id} to={tab.url} className="owq-tabs__item">
                  {tab.label}
                </Link>
              )
            )}
          </nav>
        )}

        <section className="owq-card" aria-labelledby="owq-pick">
          <h2 id="owq-pick" className="owq-step">
            <i className="owq-step__n" aria-hidden="true">1</i>
            {t('games.qb_pick', 'اختر الفئة')} <span>{pickQuestionFor(categoryProfile(items))}</span>
          </h2>
          <ul
            ref={strip}
            className={`owq-options${swipe ? ' owq-options--swipe' : ''}${compact ? ' owq-options--compact' : ' owq-options--names'}`}
          >
            {visible.map((item) => {
              const id = String(item.id);
              const out = isSoldOut(item);
              const amount = compact ? amountLabel(item.name) : null;
              const tag = amount ? offerTag(item.name) : undefined;
              const shortName = short[items.indexOf(item)] ?? item.name;
              return (
                <li key={id}>
                  <button
                    type="button"
                    className="owq-option"
                    aria-pressed={!out && id === String(selected.id)}
                    disabled={out}
                    onClick={() => choose(id)}
                    onPointerEnter={() => prefetch(id)}
                    onPointerDown={() => prefetch(id)}
                    onFocus={() => prefetch(id)}
                  >
                    {amount ? (
                      <>
                        {tag && (
                          <span className="owq-option__tag" aria-hidden="true">
                            {tag}
                          </span>
                        )}
                        <span className="owq-option__value" aria-hidden="true">
                          {amount.value}
                        </span>
                        <span className="sr-only">{item.name}</span>
                      </>
                    ) : shortName !== item.name ? (
                      <>
                        <span className="owq-option__name" aria-hidden="true">
                          {shortName}
                        </span>
                        <span className="sr-only">{item.name}</span>
                      </>
                    ) : (
                      <span className="owq-option__name">{item.name}</span>
                    )}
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
          {swipe && pages > 1 && (
            <p className="owq-swipe-hint">
              <span className="owq-swipe-hint__dots" aria-hidden="true">
                {Array.from({ length: pages }, (_, n) => (
                  <i key={n} className={n === stripPage ? 'is-on' : undefined} />
                ))}
              </span>
              {items.length} {t('games.qb_packs', 'باقة')} · {t('games.qb_swipe', 'اسحب للباقي')}
            </p>
          )}
          {!compact && items.length > NAMES_SHOWN && (
            <button type="button" className="owq-more" onClick={() => setShowAll((v) => !v)}>
              {showAll ? t('games.qb_show_less', 'عرض أقل') : `${t('games.qb_show_all', 'عرض كل الخيارات')} (${items.length})`}
            </button>
          )}
        </section>

        {group?.installment && cashTab && (
          <section className="owq-card" aria-labelledby="owq-pay">
            <h2 id="owq-pay" className="owq-step">
              <i className="owq-step__n" aria-hidden="true">2</i>
              {t('games.qb_payment', 'طريقة الدفع')} <span>{t('games.qb_payment_q', 'كاش أو تقسيط؟')}</span>
            </h2>
            <div className="owq-pay">
              {onInstallment ? (
                <Link to={cashTab.url} className="owq-pay__item">
                  <strong>{t('games.qb_cash', 'كاش')}</strong>
                  <span>{t('games.qb_cash_desc', 'تدفع المبلغ كامل')}</span>
                </Link>
              ) : (
                <span className="owq-pay__item is-active" aria-current="true">
                  <strong>{t('games.qb_cash', 'كاش')}</strong>
                  <span>{t('games.qb_cash_desc', 'تدفع المبلغ كامل')}</span>
                </span>
              )}
              {onInstallment ? (
                <span className="owq-pay__item is-active" aria-current="true">
                  <strong>{t('games.qb_installment', 'تقسيط')}</strong>
                  <span>{t('games.qb_installment_desc', 'قسّطها على دفعات')}</span>
                </span>
              ) : (
                <Link to={group.installment.url} className="owq-pay__item">
                  <strong>{t('games.qb_installment', 'تقسيط')}</strong>
                  <span>{t('games.qb_installment_desc', 'قسّطها على دفعات')}</span>
                </Link>
              )}
            </div>
          </section>
        )}

        <section className="owq-card owq-panel" ref={panel} aria-labelledby="owq-buy">
          <h2 id="owq-buy" className="owq-step">
            <i className="owq-step__n" aria-hidden="true">
              {group?.installment && cashTab ? 3 : 2}
            </i>
            {t('games.qb_checkout', 'أكمل الشراء')} <span>{t('games.qb_ready', 'جاهز للشحن الفوري')}</span>
          </h2>
          <div className="owq-summary">
            {!isPlaceholder(selected.image?.url) && (
              <Image src={selected.image!.url} alt="" width={64} height={64} />
            )}
            <div>
              <strong>{selected.name}</strong>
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
                <span className="owq-confirm__total">
                  {t('games.qb_total', 'المجموع')} <strong><bdi>{format(priceOf(selected))}</bdi></strong>
                </span>
                <span className="owq-confirm__line">
                  {deliveryLine(buy, what)}
                </span>
              </>
            )}
          </p>
          {asksForId && (
            <details className="owq-idhelp">
              <summary>{t('games.qb_where_id', 'وين ألقى الآيدي؟')}</summary>
              <p>{idHelp.text === ID_HELP_TEXT ? t('games.id_help', ID_HELP_TEXT) : idHelp.text}</p>
              {idHelp.image && <Image src={idHelp.image} alt={t('games.qb_where_id_alt', 'مكان الآيدي داخل اللعبة')} width={480} height={270} />}
            </details>
          )}
          {details.data ? (
            <div className={`owq-form${updating ? ' is-updating' : ''}`} aria-busy={updating} inert={updating || undefined}>
              <AddToCartForm key={String(details.data.id)} product={details.data} />
            </div>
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
        </section>
      </div>
      )}
    </div>
  );
}
