/**
 * Buy now from the quick-buy panel: read what the shopper filled in Salla's own form,
 * hold the button until every option Salla marks required has a value, then add the
 * item with those values (Salla saves them on the cart item) and send the shopper on to
 * Salla's checkout. The theme checks nothing else: price, stock and payment stay Salla's.
 */

export interface RequiredSource {
  options?: { id?: number | string | null; required?: boolean | null }[] | null;
}

export interface FilledForm {
  quantity: number;
  /** Option id → the value Salla expects: the text typed, or the chosen value id(s). */
  options: Record<string, string | string[]>;
}

/** Reads `options[ID]` / `options[ID][]` and `quantity` from the form's fields. */
export function readFilledForm(entries: Iterable<[string, unknown]>, quantity?: unknown): FilledForm {
  const options: Record<string, string | string[]> = {};
  let qty = Number(quantity);
  for (const [key, raw] of entries) {
    if (key === 'quantity' && !Number.isFinite(qty)) qty = Number(raw);
    const m = /^options\[(\d+)\](\[\])?$/.exec(key);
    if (!m || typeof raw !== 'string') continue;
    const value = raw.trim();
    if (!value) continue;
    if (m[2]) options[m[1]] = [...((options[m[1]] as string[] | undefined) ?? []), value];
    else options[m[1]] = value;
  }
  return { quantity: Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 1, options };
}

/** The required options of the product that the form has no value for yet. */
export function missingRequired(product: RequiredSource, filled: FilledForm): string[] {
  return (product.options ?? [])
    .filter((o) => o?.required === true && o.id != null)
    .map((o) => String(o.id))
    .filter((id) => {
      const v = filled.options[id];
      return v == null || (Array.isArray(v) ? v.length === 0 : v === '');
    });
}
