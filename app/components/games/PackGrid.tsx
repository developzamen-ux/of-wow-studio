import { useState, type CSSProperties, type RefObject } from 'react';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { packRarity, packSaving, topDeals, type LadderPack, type NamedPack } from '../../lib/packLadder';
import { useMoney } from '../../hooks/useMoney';
import { useStripDrag } from '../../hooks/useStripDrag';
import { amountText } from './PackLadder';

/** A name longer than this needs two cells. */
const SHORT_NAME = 13;

/** On a phone: four packs to a row, and no more than five rows in sight. */
const PAGE_COLUMNS = 4;
const PAGE_ROWS = 5;

/**
 * Where each pack sits when a phone shows the packs as pages of four by five, read in
 * rows like the full grid, the next page beside it: a long list (44 sizes) then takes
 * five rows, and the payment choice under it stays in sight. `null` when all fit in one.
 */
export function pagePlaces(widths: readonly number[]): { row: number; column: number; first: boolean }[] | null {
  const cells = widths.reduce((sum, w) => sum + w, 0);
  if (cells <= PAGE_COLUMNS * PAGE_ROWS) return null;
  const places: { row: number; column: number; first: boolean }[] = [];
  let page = 0;
  let row = 0;
  let column = 0;
  for (const width of widths) {
    if (column + width > PAGE_COLUMNS) {
      row += 1;
      column = 0;
    }
    if (row >= PAGE_ROWS) {
      page += 1;
      row = 0;
    }
    places.push({ row: row + 1, column: page * PAGE_COLUMNS + column + 1, first: column === 0 && row === 0 });
    column += width;
  }
  return places;
}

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
  const places = pagePlaces([...ladder.map(() => 1), ...named.map(() => (wide ? 2 : 1))]);
  const pages = places ? Math.max(...places.map((p) => Math.ceil(p.column / PAGE_COLUMNS))) : 1;
  const [page, setPage] = useState(0);
  const placeOf = (index: number, width = 1) => {
    const place = places?.[index];
    if (!place) return {};
    return {
      className: place.first ? 'owp__page-start' : undefined,
      style: { '--owp-row': place.row, '--owp-col': `${place.column} / span ${width}` } as CSSProperties,
    };
  };
  // The page in sight, for the dots: how far the strip is scrolled, either direction.
  const onScroll = () => {
    const el = listRef.current;
    if (!el || !places) return;
    const next = Math.round(Math.abs(el.scrollLeft) / Math.max(1, el.clientWidth * 0.94));
    if (next !== page) setPage(Math.min(pages - 1, next));
  };

  return (
    <>
    <ul className={`owp${places ? ' owp--paged' : ''}${pickedIds ? ' owp--multi' : ''}`} ref={listRef} onScroll={places ? onScroll : undefined}>
      {ladder.map((pack, index) => {
        const saving = deals.get(pack.id);
        const place = placeOf(index);
        return (
          <li key={pack.id} className={place.className} style={place.style}>
            <button
              type="button"
              className={`owp__pack${saving && pack.id !== popularId ? ' is-deal' : ''}`}
              data-rarity={packRarity(index, ladder.length)}
              aria-pressed={isPicked(pack)}
              aria-label={`${amount(pack.amount)} ${pack.unit}`}
              disabled={pack.out}
              onClick={(event) => onPick(pack.id, event.detail === 0)}
              onPointerEnter={() => onPrefetch(pack.id)}
              onPointerDown={() => onPrefetch(pack.id)}
              onFocus={() => onPrefetch(pack.id)}
            >
              {pickedIds && <span className="owp__check" aria-hidden="true" />}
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
      {named.map((pack, index) => {
        const off = pack.was ? Math.round((1 - pack.price / pack.was) * 100) : 0;
        const place = placeOf(ladder.length + index, wide ? 2 : 1);
        return (
          <li key={pack.id} className={[wide ? 'owp__wide' : '', place.className ?? ''].join(' ').trim() || undefined} style={place.style}>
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
              {pickedIds && <span className="owp__check" aria-hidden="true" />}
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
    {places && (
      // Which page of packs is in sight, on a phone.
      <div className="owp-pages" aria-hidden="true">
        {Array.from({ length: pages }, (_, i) => (
          <span key={i} className={i === page ? 'is-on' : undefined} />
        ))}
      </div>
    )}
    </>
  );
}
