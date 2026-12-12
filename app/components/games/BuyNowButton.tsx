import { useCallback, useEffect, useState, type ReactNode, type RefObject } from 'react';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { missingRequired, readFilledForm, type RequiredSource } from '../../lib/buyNow';

type SallaCart = {
  addItem: (item: { id: number | string; quantity: number; options?: Record<string, unknown> }) => Promise<unknown>;
  submit: () => Promise<unknown> | unknown;
};

const cartOf = () => (window as unknown as { salla?: { cart?: SallaCart } }).salla?.cart;

/**
 * "Buy now" under Salla's form in the quick-buy panel. Disabled until every option Salla
 * marks required is filled; then it adds the pack with the shopper's values and hands
 * over to Salla's checkout (or its login step).
 */
export function BuyNowButton({
  product,
  formHost,
  sticky,
  summary,
  unavailable = false,
}: {
  product: RequiredSource & { id: number | string };
  formHost: RefObject<HTMLElement | null>;
  /** Pinned to the bottom of the screen, with "add to cart" beside "add and pay". */
  sticky?: boolean;
  /** What is being bought and its price, shown above the buttons. */
  summary?: ReactNode;
  /** The current option value is sold out in Salla's product detail. */
  unavailable?: boolean;
}) {
  const { t } = useTranslation();
  const read = useCallback(() => {
    const form = formHost.current?.querySelector('form');
    if (!form) return null;
    const quantity = (form.querySelector('[name="quantity"]') as { value?: unknown } | null)?.value;
    return readFilledForm(new FormData(form).entries() as Iterable<[string, unknown]>, quantity);
  }, [formHost]);
  const [missing, setMissing] = useState<string[]>(() => missingRequired(product, { quantity: 1, options: {} }));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = formHost.current;
    if (!host) return;
    const check = () => {
      const filled = read();
      if (filled) setMissing(missingRequired(product, filled));
    };
    check();
    const events = ['changed', 'change', 'input'];
    events.forEach((name) => host.addEventListener(name, check));
    // Salla mounts the options asynchronously and can preselect a default
    // without input/change. Watch only its form, not the button's own output.
    const form = host.querySelector('form');
    const observer = new MutationObserver(check);
    if (form) observer.observe(form, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      events.forEach((name) => host.removeEventListener(name, check));
    };
  }, [formHost, product, read]);

  const buy = async (checkout = true) => {
    const filled = read();
    const cart = cartOf();
    if (!filled || !cart || unavailable) return;
    const left = missingRequired(product, filled);
    if (left.length) {
      setMissing(left);
      (formHost.current?.querySelector(`[name^="options[${left[0]}]"]`) as HTMLElement | null)?.focus();
      return;
    }
    setBusy(true);
    setFailed(false);
    try {
      await cart.addItem({ id: product.id, quantity: filled.quantity, options: filled.options });
      if (checkout) await cart.submit();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const blocked = missing.length > 0;
  return (
    <div className={`owq-buynow${sticky ? ' owq-buynow--sticky' : ''}`}>
      {summary && <p className="owq-buynow__summary">{summary}</p>}
      <div className="owq-buynow__actions">
        <button
          type="button"
          className="owq-buynow__btn"
          disabled={blocked || busy || unavailable}
          aria-busy={busy || undefined}
          aria-describedby={blocked ? 'owq-buynow-hint' : undefined}
          onClick={() => void buy()}
        >
          {sticky ? t('games.qb_add_and_pay', 'أضف وادفع') : t('games.qb_buy_now', 'اشترِ الآن')}
        </button>
        {sticky && (
          <button
            type="button"
            className="owq-buynow__btn owq-buynow__btn--cart"
            disabled={blocked || busy || unavailable}
            onClick={() => void buy(false)}
          >
            {t('games.qb_add_to_cart', 'أضف للسلة')}
          </button>
        )}
      </div>
      {blocked && (
        <p id="owq-buynow-hint" className="owq-buynow__hint">
          {t('games.qb_fill_required', 'عبّ الحقول المطلوبة عشان تكمل.')}
        </p>
      )}
      {failed && (
        <p className="owq-buynow__hint owq-buynow__hint--error" role="alert">
          {t('games.qb_buy_failed', 'ما قدرنا نكمل الطلب، جرّب مرة ثانية.')}
        </p>
      )}
    </div>
  );
}
