import type { RefObject } from 'react';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { packSaving, topDeals, type LadderPack, type NamedPack } from '../../lib/packLadder';
import { useMoney } from '../../hooks/useMoney';
import { useStripDrag } from '../../hooks/useStripDrag';
import { amountText } from './PackLadder';

/** A name longer than this needs two cells. */
const SHORT_NAME = 13;

/**
 * Every pack at once, four to a row: the size big, the price under it, and the best
 * three deals tinted gold with «أوفر ٢٧٪» over the top edge. The one look for every list
 * of packs, whatever they are named, and for picking one or several.
 */
export function PackGrid({
  ladder,
  named = [],
  selectedId,
  picked,
  pickedIds,
  popularId,
  listRef,
  onPick,
  onPrefetch,
}: {
  ladder: readonly LadderPack[];
  /** Packs named otherwise («رويال باس 1 - 720 شدة»): after the sizes, by their name. */
  named?: readonly NamedPack[];
  selectedId: string;
  /** Whether the customer has picked a pack yet: until then no cell is marked. */
  picked: boolean;
  /** Picking several at once: the packs picked so far. */
  pickedIds?: ReadonlySet<string>;
  /** The pack sold the most, when the store counts sales: «الأكثر طلبًا». */
  popularId?: string;
  listRef: RefObject<HTMLUListElement | null>;
  /** `byKeyboard`: picked with Enter or Space, so the focus has to follow. */
  onPick: (id: string, byKeyboard: boolean) => void;
  onPrefetch: (id: string) => void;
}) {
  const { t } = useTranslation();
  // Western digits in the grid, as the leading stores show packs: «3,850» over «174.99 ر.س».
  const amount = (n: number) => amountText(n, false);
  const { format } = useMoney();
  useStripDrag(listRef);
  const isPicked = (pack: { id: string; out: boolean }) =>
    !pack.out && (pickedIds ? pickedIds.has(pack.id) : picked && pack.id === selectedId);
  const wide = named.some((pack) => pack.name.length > SHORT_NAME);
  const deals = new Map(topDeals(ladder).map((deal) => [deal.id, packSaving(ladder, deal)]));

  return (
    <ul className="owp" ref={listRef}>
      {ladder.map((pack) => {
        const saving = deals.get(pack.id);
        return (
          <li key={pack.id}>
            <button
              type="button"
              className={`owp__pack${saving && pack.id !== popularId ? ' is-deal' : ''}`}
              aria-pressed={isPicked(pack)}
              aria-label={`${amount(pack.amount)} ${pack.unit}`}
              disabled={pack.out}
              onClick={(event) => onPick(pack.id, event.detail === 0)}
              onPointerEnter={() => onPrefetch(pack.id)}
              onPointerDown={() => onPrefetch(pack.id)}
              onFocus={() => onPrefetch(pack.id)}
            >
              {pack.id === popularId ? (
                <em className="owp__tag owp__tag--top">{t('games.grid_popular', 'الأكثر طلبًا')}</em>
              ) : saving ? (
                <em className="owp__tag">
                  {t('games.ladder_save', 'أوفر')} <bdi dir="ltr">{amount(saving)}%</bdi>
                </em>
              ) : null}
              <b className={`owp__amount${amount(pack.amount).length > 8 ? ' owp__amount--long' : ''}`}>{amount(pack.amount)}</b>
              {pack.out ? (
                <span className="owp__price">{t('games.sold_out', 'نفذت الكمية')}</span>
              ) : (
                <span className="owp__price">
                  <bdi>{format(pack.price)}</bdi>
                </span>
              )}
            </button>
          </li>
        );
      })}
      {named.map((pack) => {
        const off = pack.was ? Math.round((1 - pack.price / pack.was) * 100) : 0;
        return (
          <li key={pack.id} className={wide ? 'owp__wide' : undefined}>
            <button
              type="button"
              className="owp__pack owp__pack--named"
              title={pack.name}
              aria-pressed={isPicked(pack)}
              disabled={pack.out}
              onClick={(event) => onPick(pack.id, event.detail === 0)}
              onPointerEnter={() => onPrefetch(pack.id)}
              onPointerDown={() => onPrefetch(pack.id)}
              onFocus={() => onPrefetch(pack.id)}
            >
              {off >= 1 && !pack.out && (
                <em className="owp__tag">
                  {t('games.ladder_save', 'أوفر')} <bdi dir="ltr">{off}%</bdi>
                </em>
              )}
              <b className="owp__name">{pack.name}</b>
              {pack.out ? (
                <span className="owp__price">{t('games.sold_out', 'نفذت الكمية')}</span>
              ) : (
                <span className="owp__price">
                  <bdi>{format(pack.price)}</bdi>
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
