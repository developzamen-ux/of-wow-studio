/**
 * What a digital product *is*, read only from Salla's own data, so the theme behaves
 * the same in any store whatever the merchant calls things. The name is never read.
 *
 * Two separate axes:
 * - fulfilment: a code the shopper redeems, or a direct top-up on their account. Salla
 *   says `type: 'codes'` for a code; a text field the shopper must fill (a product
 *   option, or a field of the order form, both arrive as an option of type `text`)
 *   means a direct top-up. Anything else is left to the merchant's setting.
 * - payment (cash or installments) is not a product trait: it is the category the
 *   merchant set as the installment way, and Salla decides who can pay in installments.
 */

export type SellMode = 'topup' | 'code' | 'wallet' | 'digital' | 'bundle' | 'service' | 'other';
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
  /** Only when Salla's data says it; otherwise the merchant's setting decides. */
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

const TEXT_OPTIONS = new Set(['text', 'textarea', 'number']);

/** The options the shopper types into (Salla sends order-form fields the same way). */
export function inputFields(options: ProfileSource['options']): InputField[] {
  return (options ?? [])
    .filter((o) => o && TEXT_OPTIONS.has(String(o.type)))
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
  if (fields.length) return { mode: 'topup', fulfilment: 'direct', fields };
  if (p.type === 'service') return { mode: 'service', fields };
  return { mode: 'other', fields };
}

/** The merchant's choice wins; "auto" (or nothing) keeps what Salla's data says. */
export function fulfilmentOf(profile: ProductProfile, merchant: unknown): Fulfilment | undefined {
  return merchant === 'code' || merchant === 'direct' ? merchant : profile.fulfilment;
}

/** Every required field has a value: the buy button may go on. */
export function fieldsComplete(fields: InputField[], values: Record<string, string | undefined>): boolean {
  return fields.every((f) => !f.required || !!values[f.id]?.trim());
}

/* ---------- packs from one product's option ---------- */

export interface PackOptionValue {
  id?: number | string | null;
  name?: string | null;
  additional_price?: number | string | null;
  is_out?: boolean | null;
}

export interface PackSource {
  price?: number | string | null;
  sale_price?: number | string | null;
  is_on_sale?: boolean | null;
  options?: (ProfileOption & { details?: PackOptionValue[] | null; values?: PackOptionValue[] | null })[] | null;
}

export interface Pack {
  optionId: string;
  valueId: string;
  name: string;
  /** The product's price plus the value's extra price, from Salla. */
  price: number;
  out: boolean;
}

const CHOICE_OPTIONS = new Set(['single-option', 'radio', 'select', 'thumbnail']);

/**
 * The packs of a product sold as one item with a choice of amounts: its single
 * required choice option with two values or more. A product without one has no packs
 * and is shown as it is; nothing is made up from its name.
 */
export function optionPacks(p: PackSource): Pack[] {
  const choices = (p.options ?? []).filter(
    (o) => o && CHOICE_OPTIONS.has(String(o.type)) && o.required === true
  );
  if (choices.length !== 1) return [];
  const option = choices[0];
  const values = option.details ?? option.values ?? [];
  if (values.length < 2) return [];
  const base = Number(p.is_on_sale && Number(p.sale_price) > 0 ? p.sale_price : p.price) || 0;
  return values.map((v) => ({
    optionId: String(option.id ?? ''),
    valueId: String(v.id ?? ''),
    name: String(v.name ?? '').trim(),
    price: base + (Number(v.additional_price) || 0),
    out: v.is_out === true,
  }));
}
