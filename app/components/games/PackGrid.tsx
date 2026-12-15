import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { packSaving, topDeals, type LadderPack, type NamedPack } from '../../lib/packLadder';
import { amountText } from './PackLadder';

/**
 * Every pack at once, four to a row: the size big, the price under it, and the best
 * three deals tinted gold with «أوفر ٢٧٪» over the top edge.
 */
export function PackGrid({
  ladder,
  named = [],
  selectedId,
  picked,
  popularId,
  onPick,
  onPrefetch,
}: {
  ladder: readonly LadderPack[];
  /** Packs named otherwise («رويال باس 1 - 720 شدة»): after the sizes, by their name. */
  named?: readonly NamedPack[];
  selectedId: string;
  /** Whether the customer has picked a pack yet: until then no cell is marked. */
  picked: boolean;
  /** The pack sold the most, when the store counts sales: «الأكثر طلبًا». */
  popularId?: string;
  onPick: (id: string) => void;
  onPrefetch: (id: string) => void;
}) {
  const { t } = useTranslation();
  // Western digits in the grid, as the leading stores show packs: «3,850» over «174.99 ر.س».
  const amount = (n: number) => amountText(n, false);
  const price = (n: number) => new Intl.NumberFormat('en', { maximumFractionDigits: 2, useGrouping: false }).format(n);
  const deals = new Map(topDeals(ladder).map((deal) => [deal.id, packSaving(ladder, deal)]));

  return (
    <ul className="owp">
      {ladder.map((pack) => {
        const saving = deals.get(pack.id);
        return (
          <li key={pack.id}>
            <button
              type="button"
              className={`owp__pack${saving && pack.id !== popularId ? ' is-deal' : ''}`}
              aria-pressed={picked && pack.id === selectedId}
              aria-label={`${amount(pack.amount)} ${pack.unit}`}
              disabled={pack.out}
              onClick={() => onPick(pack.id)}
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
              <b className="owp__amount">{amount(pack.amount)}</b>
              {pack.out ? (
                <span className="owp__price">{t('games.sold_out', 'نفذت الكمية')}</span>
              ) : (
                <span className="owp__price">
                  <bdi>{price(pack.price)}</bdi> <i className="sicon-sar" aria-hidden="true" />
                </span>
              )}
            </button>
          </li>
        );
      })}
      {named.map((pack) => {
        const off = pack.was ? Math.round((1 - pack.price / pack.was) * 100) : 0;
        return (
          <li key={pack.id} className="owp__wide">
            <button
              type="button"
              className="owp__pack owp__pack--named"
              aria-pressed={picked && pack.id === selectedId}
              disabled={pack.out}
              onClick={() => onPick(pack.id)}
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
                  <bdi>{price(pack.price)}</bdi> <i className="sicon-sar" aria-hidden="true" />
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
