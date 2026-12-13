import { Fragment, useId, useRef, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { Image } from '@salla.sa/twilight-theme-engine/common';
import { useMoney } from '@salla.sa/twilight-theme-engine/hooks/useMoney';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { product as productApi } from '@salla.sa/twilight-theme-engine/api/product';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { canShareFields, cartForms, missingShared, sharedFields, type MultiSource } from '../../lib/multiPick';
import type { SavedIds } from '../../hooks/useSavedIds';
import { SavedIdsBar } from './SavedIdsBar';

// The SDK's form.submit returns the operation's result; the engine types expose only onSubmit.
type SubmittingForm = NonNullable<Window['salla']>['form'] & {
  submit?: (action: 'cart.addItem', data: FormData) => Promise<unknown>;
};

export interface PickedPack {
  product: Product;
  quantity: number;
}

const MAX_QTY = 99;
const isPlaceholder = (url?: string | null) => !url || /\/themes\/default\//.test(url);

/**
 * The chosen packs of a multi-pick: each with its quantity, the fields they share typed
 * once (the player ID), the total, and one add for all. Every pack goes to the cart
 * through Salla's own add-to-cart, with its answers, one after the other; a pack Salla
 * refuses stays picked so the shopper sees which one and can try again.
 */
export function MultiPickPanel({
  picks,
  priceOf,
  onQuantity,
  onRemove,
  onAdded,
  sticky,
  idMemory,
}: {
  picks: PickedPack[];
  priceOf: (p: Product) => number;
  onQuantity: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
  /** These packs are in the cart now: drop them from the picks. */
  onAdded: (ids: string[]) => void;
  sticky?: boolean;
  /** The game's saved player IDs, offered under the shared ID field. */
  idMemory?: SavedIds;
}) {
  const { t } = useTranslation();
  const { format } = useMoney();
  const uid = useId();
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  const [error, setError] = useState(false);
  const [done, setDone] = useState(0);
  const pending = useRef(false);
  const fieldsBox = useRef<HTMLDivElement>(null);

  const details = useQueries({
    queries: picks.map(({ product }) => ({ ...productApi.queries.detail(String(product.id)), staleTime: 60_000 })),
  });
  const loaded = details.every((d) => d.data);
  const sources = details.flatMap((d) => (d.data ? [d.data as unknown as MultiSource] : []));
  const alone = new Set(sources.filter((p) => !canShareFields(p)).map((p) => String(p.id)));
  const fields = sharedFields(sources.filter((p) => !alone.has(String(p.id))));
  const missing = missingShared(fields, values);
  // The player ID: the first text (or number) field the packs share.
  const idKey = fields.find((f) => f.type === 'text' || f.type === 'number')?.key;
  const total = picks.reduce((sum, { product, quantity }) => sum + priceOf(product) * quantity, 0);
  const count = picks.reduce((sum, { quantity }) => sum + quantity, 0);
  const blocked = !picks.length || !loaded || alone.size > 0 || missing.length > 0;

  const add = async (checkout: boolean) => {
    const salla = window.salla;
    const form = salla?.form as SubmittingForm | undefined;
    if (pending.current) return;
    if (missing.length) {
      fieldsBox.current?.querySelector<HTMLInputElement>(`[data-key="${CSS.escape(missing[0])}"]`)?.focus();
      return;
    }
    if (blocked) return;
    if (!form?.submit || (checkout && !salla?.cart?.submit)) {
      setError(true);
      return;
    }
    pending.current = true;
    setBusy(true);
    setError(false);
    setFailed([]);
    const lines = picks.map(({ product, quantity }) => ({ id: String(product.id), quantity }));
    const added: string[] = [];
    const refused: string[] = [];
    for (const line of cartForms(lines, fields, values)) {
      const data = new FormData();
      data.set('id', line.id);
      data.set('quantity', String(line.quantity));
      for (const [optionId, value] of Object.entries(line.options)) data.set(`options[${optionId}]`, value);
      try {
        await form.submit('cart.addItem', data);
        added.push(line.id);
      } catch {
        refused.push(line.id);
      }
    }
    pending.current = false;
    setBusy(false);
    if (added.length) onAdded(added);
    if (refused.length) {
      setFailed(refused);
      return;
    }
    setDone(added.length);
    if (checkout) {
      try {
        await salla!.cart.submit();
      } catch {
        setError(true);
      }
    }
  };

  if (!picks.length) {
    return done ? (
      <p className="owq-multi__done" role="status">
        {t('games.qb_multi_added', 'انضافت الفئات للسلة.')}
      </p>
    ) : (
      <p className="owq-multi__empty">{t('games.qb_multi_empty', 'اختر فئة أو أكثر من القائمة.')}</p>
    );
  }

  return (
    <div className="owq-multi">
      <ul className="owq-multi__lines">
        {picks.map(({ product, quantity }) => {
          const id = String(product.id);
          return (
            <li key={id} className={`owq-multi__line${failed.includes(id) ? ' is-failed' : ''}`}>
              {!isPlaceholder(product.image?.url) && (
                <Image src={product.image!.url} alt="" width={40} height={40} className="owq-multi__thumb" />
              )}
              <div className="owq-multi__what">
                <strong>{product.name}</strong>
                <bdi>{format(priceOf(product) * quantity)}</bdi>
                {alone.has(id) && (
                  <span className="owq-multi__note">
                    {t('games.qb_multi_alone', 'هذي الفئة لها خيارات خاصة، اشترها لحالها.')}
                  </span>
                )}
                {failed.includes(id) && (
                  <span className="owq-multi__note" role="alert">
                    {t('games.qb_multi_failed', 'ما انضافت، جرّب مرة ثانية.')}
                  </span>
                )}
              </div>
              <div className="owq-multi__qty" role="group" aria-label={`${t('games.qb_quantity', 'الكمية')}: ${product.name}`}>
                <button
                  type="button"
                  aria-label={t('games.qb_less', 'أقل')}
                  onClick={() => (quantity > 1 ? onQuantity(id, quantity - 1) : onRemove(id))}
                >
                  {quantity > 1 ? '−' : (
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>
                  )}
                </button>
                <output aria-live="polite">{quantity}</output>
                <button
                  type="button"
                  aria-label={t('games.qb_more', 'أكثر')}
                  disabled={quantity >= MAX_QTY}
                  onClick={() => onQuantity(id, quantity + 1)}
                >
                  +
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {fields.length > 0 && (
        <div className="owq-multi__fields" ref={fieldsBox}>
          {fields.map((f) => {
            const inputId = `${uid}-${f.key}`;
            const type = f.type === 'textarea' ? undefined : f.type === 'datetime' ? 'datetime-local' : f.type;
            const common = {
              id: inputId,
              'data-key': f.key,
              value: values[f.key] ?? '',
              placeholder: f.hint,
              required: f.required,
              'aria-required': f.required,
              onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [f.key]: e.target.value })),
              // Leaving the ID field keeps it, when the shopper turned saving on.
              ...(f.key === idKey && idMemory ? { onBlur: (e: { target: { value: string } }) => idMemory.remember(e.target.value) } : {}),
            };
            return (
              <Fragment key={f.key}>
              <label className="owq-multi__field" htmlFor={inputId}>
                <span>
                  {f.label}
                  {f.required && <b aria-hidden="true"> *</b>}
                </span>
                {type ? <input type={type} {...common} /> : <textarea rows={2} {...common} />}
              </label>
              {/* After the label, not in it: the bar has its own label (the save switch). */}
              {f.key === idKey && idMemory && (
                <SavedIdsBar
                  memory={idMemory}
                  value={values[f.key] ?? ''}
                  onPick={(id) => setValues((v) => ({ ...v, [f.key]: id }))}
                />
              )}
              </Fragment>
            );
          })}
          {picks.length > 1 && (
            <p className="owq-multi__shared">{t('games.qb_multi_shared', 'نفس البيانات تنرسل مع كل الفئات المختارة.')}</p>
          )}
        </div>
      )}

      <div className={`owq-buynow${sticky ? ' owq-buynow--sticky' : ''}`}>
        <p className="owq-buynow__summary">
          <span className="owq-buynow__what">
            {t('games.qb_multi_count', 'عدد الفئات')}: <bdi>{count}</bdi>
          </span>
          <bdi className="owq-buynow__price">{format(total)}</bdi>
        </p>
        <div className="owq-buynow__actions">
          <button
            type="button"
            className="owq-buynow__btn"
            disabled={blocked || busy}
            aria-busy={busy || undefined}
            onClick={() => void add(true)}
          >
            {t('games.qb_add_and_pay', 'أضف وادفع')}
          </button>
          <button
            type="button"
            className="owq-buynow__btn owq-buynow__btn--cart"
            disabled={blocked || busy}
            onClick={() => void add(false)}
          >
            {t('games.qb_multi_add_all', 'أضف الكل للسلة')}
          </button>
        </div>
        {missing.length > 0 && (
          <p className="owq-buynow__hint">{t('games.qb_fill_required', 'عبّ الحقول المطلوبة عشان تكمل.')}</p>
        )}
        {error && (
          <p className="owq-buynow__hint owq-buynow__hint--error" role="alert">
            {t('games.qb_buy_failed', 'ما قدرنا نكمل الطلب، جرّب مرة ثانية.')}
          </p>
        )}
      </div>
    </div>
  );
}
