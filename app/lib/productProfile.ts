/**
 * What a digital product *is*, read only from Salla's own data, so the theme behaves
 * the same in any store whatever the merchant calls things. The name is never read.
 *
 * Separate questions, each from its own data:
 * - fulfilment: Salla's `type: 'codes'` is a code (which says nothing about *when* it
 *   arrives). A direct top-up has no Salla field: only the merchant's setting says it.
 *   A field to fill is not proof of a direct top-up.
 * - fields: what the shopper types or picks in (player ID, server, a date), from the
 *   product's input options; order-form fields arrive the same way. Shown and required
 *   as Salla sends them, saved on the cart item by Salla.
 * - payment: never a product trait. Salla decides installments at checkout; the theme
 *   promises nothing about them.
 */

export type SellMode = 'code' | 'wallet' | 'digital' | 'bundle' | 'service' | 'product' | 'other';
export type Fulfilment = 'code' | 'direct';

/** A field the shopper types into before buying (the player ID and the like). */
export interface InputField {
  id: string;
  /** The merchant's own label ("آيدي اللاعب"). */
  label: string;
  /** The merchant's help text, from the field's placeholder. */
  hint?: string;
  required: boolean;
}

export interface ProductProfile {
  mode: SellMode;
  /** Only Salla's `codes` type sets it; a direct top-up is the merchant's setting. */
  fulfilment?: Fulfilment;
  /** Fields the shopper types into, in the product's order. */
  fields: InputField[];
}

export interface ProfileOption {
  id?: number | string | null;
  name?: string | null;
  type?: string | null;
  required?: boolean | null;
  placeholder?: string | null;
}

export interface ProfileSource {
  type?: string | null;
  has_custom_form?: boolean | null;
  is_wallet_gift_card?: boolean | null;
  has_bundle_products?: boolean | null;
  options?: ProfileOption[] | null;
}

/** Option types the shopper fills in rather than picks from a list. */
const INPUT_OPTIONS = new Set(['text', 'textarea', 'number', 'date', 'time', 'datetime', 'image', 'file']);

/** The options the shopper fills in (Salla sends order-form fields the same way). */
export function inputFields(options: ProfileSource['options']): InputField[] {
  return (options ?? [])
    .filter((o) => o && INPUT_OPTIONS.has(String(o.type)))
    .map((o) => ({
      id: String(o.id ?? ''),
      label: String(o.name ?? '').trim(),
      hint: String(o.placeholder ?? '').trim() || undefined,
      required: o.required === true,
    }));
}

export function productProfile(p: ProfileSource): ProductProfile {
  const fields = inputFields(p.options);
  if (p.is_wallet_gift_card) return { mode: 'wallet', fields };
  if (p.type === 'group_products' || p.has_bundle_products) return { mode: 'bundle', fields };
  if (p.type === 'codes') return { mode: 'code', fulfilment: 'code', fields };
  if (p.type === 'digital') return { mode: 'digital', fields };
  if (p.type === 'service') return { mode: 'service', fields };
  if (p.type === 'product') return { mode: 'product', fields };
  return { mode: 'other', fields };
}

/** The merchant's choice wins; "auto" (or nothing) keeps what Salla's data says. */
export function fulfilmentOf(profile: ProductProfile, merchant: unknown): Fulfilment | undefined {
  return merchant === 'code' || merchant === 'direct' ? merchant : profile.fulfilment;
}

type OptionAnswer = string | string[] | undefined;

/** IDs of required options that do not have an answer in the form. */
export function missingFieldIds(
  fields: readonly { id: string; required: boolean }[],
  values: Record<string, OptionAnswer>
): string[] {
  return fields.filter(({ id, required }) => {
    if (!required) return false;
    const answer = values[id];
    return Array.isArray(answer) ? !answer.some((value) => value.trim()) : !answer?.trim();
  }).map(({ id }) => id);
}

/* ---------- packs from one product's option ---------- */

export interface PackOptionValue {
  id?: number | string | null;
  name?: string | null;
  additional_price?: number | string | null;
  price?: number | string | null;
  is_out?: boolean | null;
}

export interface PackSku {
  price?: { amount?: number | string | null } | number | string | null;
  sale_price?: { amount?: number | string | null } | number | string | null;
  has_special_price?: boolean | null;
  stock_quantity?: number | null;
  unlimited_quantity?: boolean | null;
  related_option_values?: (number | string)[] | null;
}

export interface PackSource {
  price?: number | string | null;
  sale_price?: number | string | null;
  is_on_sale?: boolean | null;
  options?: (ProfileOption & { details?: PackOptionValue[] | null; values?: PackOptionValue[] | null })[] | null;
  skus?: PackSku[] | null;
}

export interface Pack {
  optionId: string;
  valueId: string;
  name: string;
  /** From Salla: the value's own SKU price, else the product's price plus the value's extra. */
  price: number;
  out: boolean;
}

const CHOICE_OPTIONS = new Set(['single-option', 'radio', 'select', 'thumbnail', 'color']);

const amount = (v: PackSku['price']): number | undefined => {
  const raw = v != null && typeof v === 'object' ? v.amount : v;
  if (raw == null || raw === '') return undefined;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : undefined;
};

/**
 * The packs of a product sold as one item with a choice of amounts or kinds: its single
 * required choice option with two values or more, each priced and stocked as Salla
 * says (its SKU when the product has them). A product with any other shape has no packs
 * and keeps its own product page; nothing is made up from its name.
 */
export function optionPacks(p: PackSource): Pack[] {
  const choices = (p.options ?? []).filter((o) => o && CHOICE_OPTIONS.has(String(o.type)));
  if (choices.length !== 1 || choices[0].required !== true || choices[0].id == null) return [];
  const option = choices[0];
  const values = option.details ?? option.values ?? [];
  if (values.length < 2 || values.some((v) => v.id == null || !String(v.name ?? '').trim())) return [];
  if ((p.options ?? []).some((o) => o !== option && o && !INPUT_OPTIONS.has(String(o.type)))) return [];
  const skus = p.skus ?? [];
  const skuValues = skus.map((sku) => sku.related_option_values?.length === 1 ? String(sku.related_option_values[0]) : '');
  if (skus.length && (new Set(skuValues).size !== skus.length || values.some((value) => !skuValues.includes(String(value.id))))) return [];
  const base = (p.is_on_sale ? amount(p.sale_price) : undefined) ?? amount(p.price);
  if (base == null && !skus.length) return [];
  const packs = values.map((v) => {
    const sku = skus[skuValues.indexOf(String(v.id))];
    const skuPrice = sku ? ((sku.has_special_price ? amount(sku.sale_price) : undefined) ?? amount(sku.price)) : undefined;
    const skuOut = sku ? !sku.unlimited_quantity && sku.stock_quantity != null && sku.stock_quantity === 0 : false;
    const price = sku ? skuPrice : (base ?? 0) + (Number(v.additional_price ?? v.price) || 0);
    return {
      optionId: String(option.id),
      valueId: String(v.id),
      name: String(v.name).trim(),
      price,
      out: v.is_out === true || skuOut,
    };
  });
  const priced = packs.filter((pack): pack is Pack => pack.price != null);
  return priced.length === packs.length ? priced : [];
}
