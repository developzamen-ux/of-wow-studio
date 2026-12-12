import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Breadcrumb, Image } from '@salla.sa/twilight-theme-engine/common';
import { useMoney } from '@salla.sa/twilight-theme-engine/hooks/useMoney';
import { product as productApi } from '@salla.sa/twilight-theme-engine/api/product';
import type { Category, Product } from '@salla.sa/twilight-theme-engine/types';
import type { ProductListLoaderData } from '@salla.sa/twilight-theme-engine/routes/product-listing';
import { AddToCartForm } from '../product/AddToCartForm';

/** Product types sold as a top-up / code / service: the ones the quick-buy view is for. */
const QUICK_TYPES = new Set(['digital', 'codes', 'service']);
const MAX_ITEMS = 60;

/**
 * True for a category whose products are all digital (cards, codes, top-ups), while the
 * merchant keeps `ofwow_quickbuy` on. Every other listing keeps the regular product grid.
 */
export function isQuickBuyListing(
  settings: object | undefined,
  data: Pick<ProductListLoaderData, 'source' | 'products'>
): boolean {
  if ((settings as { ofwow_quickbuy?: unknown } | undefined)?.ofwow_quickbuy === false) return false;
  if (data.source.type !== 'categories') return false;
  const items = data.products ?? [];
  return items.length > 0 && items.every((p) => QUICK_TYPES.has(String(p.type)));
}

const isSoldOut = (p: Product) => p.status === 'out' || p.status === 'out-and-notify';

/** The amount picker's price: the sale price when there is one. */
function OptionPrice({ item }: { item: Product }) {
  const { format } = useMoney();
  const onSale = item.sale_price != null && Number(item.sale_price) > 0;
  const value = Number(onSale ? item.sale_price : item.price) || 0;
  return (
    <span className="owq-option__price">
      {format(value)}
      {onSale && <s>{format(Number(item.regular_price) || 0)}</s>}
    </span>
  );
}

/**
 * Quick buy for a digital category, in three steps on one page: pick the amount (each
 * product of the category), fill what it asks (its own options, e.g. the player ID) and buy.
 * Everything comes from the store: the products, prices, options and the theme's own
 * `AddToCartForm` (cart, buy now, Apple Pay), so nothing here is hard-coded.
 */
export function QuickBuy({ page, source, products, pagination }: ProductListLoaderData) {
  const category = source.entity as Category | undefined;
  const title = category?.name || page.title;

  // The loader brings the first page; a longer category loads the rest once, in the browser.
  const rest = useQuery({
    ...productApi.queries.list({
      source: 'categories',
      sourceValue: source.value ?? null,
      perPage: MAX_ITEMS,
    }),
    enabled: !!pagination?.next && !!source.value,
  });
  const items = (rest.data?.items?.length ? rest.data.items : products).filter(
    (p) => p.status !== 'hidden'
  );

  const firstAvailable = items.find((p) => !isSoldOut(p)) ?? items[0];
  const [selectedId, setSelectedId] = useState<string>(String(firstAvailable?.id ?? ''));
  const selected = items.find((p) => String(p.id) === selectedId) ?? firstAvailable;

  // The list item has no options; the details carry them (the player ID field and so on).
  const details = useQuery({
    ...productApi.queries.detail(String(selected?.id ?? '')),
    enabled: !!selected,
  });

  const panel = useRef<HTMLDivElement>(null);
  const picked = useRef(false);
  useEffect(() => {
    // On phones the form sits under the amounts: bring it up after a pick, not on load.
    if (!picked.current) return;
    if (window.matchMedia?.('(max-width: 1023px)').matches) {
      panel.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }
  }, [selectedId]);

  if (!selected) return null;

  const choose = (id: string) => {
    picked.current = true;
    setSelectedId(id);
  };

  return (
    <div className="owq container">
      <Breadcrumb page={page} />

      <header className="owq-hero">
        {category?.image && (
          <Image
            src={category.image}
            alt=""
            width={88}
            height={88}
            className="owq-hero__img"
            priority
          />
        )}
        <div>
          <h1 className="owq-hero__title">{title}</h1>
          {category?.description && (
            <p className="owq-hero__desc">{category.description.replace(/<[^>]+>/g, '')}</p>
          )}
        </div>
      </header>

      <div className="owq-layout">
        <section className="owq-card" aria-labelledby="owq-pick">
          <h2 id="owq-pick" className="owq-step">
            <span aria-hidden="true">1</span>
            اختر الفئة
          </h2>
          <ul className="owq-options">
            {items.map((item) => {
              const id = String(item.id);
              const out = isSoldOut(item);
              return (
                <li key={id}>
                  <button
                    type="button"
                    className="owq-option"
                    aria-pressed={id === String(selected.id)}
                    disabled={out}
                    onClick={() => choose(id)}
                  >
                    <span className="owq-option__name">{item.name}</span>
                    {out ? (
                      <span className="owq-option__out">نفذت الكمية</span>
                    ) : (
                      <OptionPrice item={item} />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="owq-card owq-panel" ref={panel} aria-labelledby="owq-buy">
          <h2 id="owq-buy" className="owq-step">
            <span aria-hidden="true">2</span>
            أكمل الشراء
          </h2>
          <div className="owq-summary">
            {selected.image?.url && (
              <Image src={selected.image.url} alt="" width={64} height={64} />
            )}
            <div>
              <strong>{selected.name}</strong>
              {(selected.subtitle || selected.promotion_title) && (
                <span>{selected.subtitle || selected.promotion_title}</span>
              )}
            </div>
          </div>
          {details.data ? (
            <AddToCartForm key={String(details.data.id)} product={details.data} />
          ) : details.isError ? (
            <a className="owq-fallback" href={selected.url}>
              افتح صفحة المنتج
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
    </div>
  );
}
