import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useMoney } from '@salla.sa/twilight-theme-engine/hooks/useMoney';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { packSaving, topDeals, upgradeFor, type LadderPack } from '../../lib/packLadder';

/** Size labels under the ruler: this many at most, the ends always shown. */
const MAX_TICKS = 6;
/** Sliding fires a pick only once the thumb rests this long. */
const SETTLE_MS = 250;

/** 1800 → «1,800», or «١٬٨٠٠» when the store writes Arabic numerals, as its prices do. */
export const amountText = (n: number, arabic: boolean) => {
  const text = new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(n);
  return arabic
    ? text.replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]).replace(/,/g, '٬').replace('.', '٫')
    : text;
};

/**
 * The ladder picker: the best three deals on top, the chosen pack big in the middle with
 * smaller / bigger arrows, a ruler to slide along every pack, and a nudge to the next
 * bigger pack when it is cheaper per unit. All from the packs' own names and prices.
 */
export function PackLadder({
  ladder,
  selectedId,
  onPick,
  onPrefetch,
  splitOf,
}: {
  ladder: readonly LadderPack[];
  selectedId: string;
  onPick: (id: string) => void;
  onPrefetch: (id: string) => void;
  /**
   * The pack's installment price, when it sells in installments: shown under its price
   * as four payments («أو ٤ × ٩٫٤٩ بالتقسيط»). `own` when the page itself is the
   * installment one, so the line reads as the split of the price above it.
   */
  splitOf?: (pack: LadderPack) => { total: number; own: boolean } | undefined;
}) {
  const { format } = useMoney();
  const { t } = useTranslation();
  const { store } = useTwilight();
  // The store's "Arabic numerals" option, the one its prices follow.
  const arabic = Boolean(store?.settings?.arabic_numbers_enabled);
  const amount = (n: number) => amountText(n, arabic);
  const picked = Math.max(0, ladder.findIndex((p) => p.id === selectedId));
  // The ruler moves at once; the pick (and its details request) waits for it to rest.
  const [index, setIndex] = useState(picked);
  const settled = useRef(picked);
  useEffect(() => {
    settled.current = picked;
    setIndex(picked);
  }, [picked]);
  // The list and callbacks are new on every render of the page: read the latest from a
  // ref, so a re-render while the ruler rests does not restart the wait.
  const latest = useRef({ ladder, onPick, onPrefetch });
  latest.current = { ladder, onPick, onPrefetch };
  useEffect(() => {
    if (index === settled.current) return;
    const id = latest.current.ladder[index]?.id;
    if (!id) return;
    latest.current.onPrefetch(id);
    const timer = setTimeout(() => {
      settled.current = index;
      latest.current.onPick(id);
    }, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [index]);

  const pack = ladder[Math.min(index, ladder.length - 1)];
  const unit = pack.unit;
  const split = splitOf?.(pack);
  // Best saving first, so the gold «best» card leads the row.
  const deals = topDeals(ladder).sort((a, b) => packSaving(ladder, b) - packSaving(ladder, a));
  const best = Math.max(...deals.map((deal) => packSaving(ladder, deal)));
  // «الأوفر» names one deal: when several save the same, each just reads «أوفر».
  const bestId = deals.filter((deal) => packSaving(ladder, deal) === best).length === 1
    ? deals.find((deal) => packSaving(ladder, deal) === best)?.id
    : undefined;
  const upgrade = upgradeFor(ladder, pack.id);
  const last = ladder.length - 1;
  const step = (by: number) => {
    let next = index + by;
    while (next >= 0 && next <= last && ladder[next].out) next += by;
    if (next >= 0 && next <= last) setIndex(next);
  };
  const ticks = ladder.length <= MAX_TICKS
    ? ladder.map((_, i) => i)
    : Array.from({ length: MAX_TICKS }, (_, i) => Math.round((i * last) / (MAX_TICKS - 1)));
  const fill = last ? (index / last) * 100 : 0;

  return (
    <div className="owl">
      {deals.length > 0 && (
        <ul className="owl-deals" aria-label={t('games.ladder_deals', 'أوفر الباقات')}>
          {deals.map((deal) => (
            <li key={deal.id}>
              <button
                type="button"
                className={deal.id === bestId ? 'owl-deal owl-deal--best' : 'owl-deal'}
                aria-pressed={deal.id === pack.id}
                onClick={() => setIndex(ladder.indexOf(deal))}
                onPointerEnter={() => onPrefetch(deal.id)}
              >
                <span className="owl-deal__tag">
                  {deal.id === bestId ? t('games.ladder_best', 'الأوفر ·') : t('games.ladder_save', 'أوفر')}{' '}
                  <bdi dir="ltr">{amount(packSaving(ladder, deal))}%</bdi>
                </span>
                <strong className="owl-deal__amount">{amount(deal.amount)}</strong>
                <span className="owl-deal__unit">{unit}</span>
                <bdi className="owl-deal__price">{format(deal.price)}</bdi>
                {deal.was && <s className="owl-deal__was">{format(deal.was)}</s>}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="owl-screen">
        <button
          type="button"
          className="owl-screen__step"
          onClick={() => step(-1)}
          disabled={index === 0}
          aria-label={t('games.ladder_smaller', 'أصغر')}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
          <span>{t('games.ladder_smaller', 'أصغر')}</span>
        </button>
        <div className="owl-screen__value" aria-live="polite">
          <span className="owl-screen__amount">
            <strong>{amount(pack.amount)}</strong> {unit}
          </span>
          <span className="owl-screen__price">
            <bdi>{format(pack.price)}</bdi>
            {pack.was && <s>{format(pack.was)}</s>}
          </span>
          {split && !pack.out && (
            <span className="owl-screen__split">
              {split.own ? t('games.ladder_split_own', 'على ٤ دفعات:') : t('games.ladder_split_or', 'أو بالتقسيط:')}{' '}
              <bdi>
                {amount(4)} × {format(Math.ceil((split.total / 4) * 100) / 100)}
              </bdi>
              <small>{t('games.ladder_split_note', 'تقريبي')}</small>
            </span>
          )}
          {pack.out && <span className="owl-screen__out">{t('games.sold_out', 'نفذت الكمية')}</span>}
        </div>
        <button
          type="button"
          className="owl-screen__step"
          onClick={() => step(1)}
          disabled={index === last}
          aria-label={t('games.ladder_bigger', 'أكبر')}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
          <span>{t('games.ladder_bigger', 'أكبر')}</span>
        </button>
      </div>

      <div className="owl-ruler" style={{ '--owl-fill': `${fill}%` } as CSSProperties}>
        <input
          type="range"
          className="owl-ruler__input"
          min={0}
          max={last}
          step={1}
          value={index}
          onChange={(event) => setIndex(Number(event.target.value))}
          aria-label={t('games.qb_pick', 'اختر الفئة')}
          aria-valuetext={`${amount(pack.amount)} ${unit}`}
        />
        <ol className="owl-ruler__ticks" aria-hidden="true">
          {ticks.map((i) => (
            <li
              key={i}
              className={i === index ? 'is-on' : i < index ? 'is-passed' : undefined}
              style={{ insetInlineStart: `${last ? (i / last) * 100 : 0}%` }}
            >
              <i className="owl-ruler__dot" />
              {amount(ladder[i].amount)}
            </li>
          ))}
        </ol>
      </div>

      {upgrade && (
        <div className="owl-upgrade">
          <p>
            <strong>
              {t('games.ladder_add', 'زد')} <bdi>{format(upgrade.extra)}</bdi> {t('games.ladder_take', 'وخذ')}{' '}
              {amount(upgrade.pack.amount)} {unit}
            </strong>
            <span>
              {t('games.ladder_cheaper', 'كل وحدة أرخص عليك')} <bdi dir="ltr">{amount(upgrade.cheaper)}%</bdi>
            </span>
          </p>
          <button type="button" className="owl-upgrade__btn" onClick={() => setIndex(ladder.indexOf(upgrade.pack))}>
            {t('games.ladder_upgrade', 'رقّها')}
          </button>
        </div>
      )}
    </div>
  );
}
