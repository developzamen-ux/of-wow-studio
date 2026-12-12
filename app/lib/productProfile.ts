/**
 * What a digital product *is*, read only from Salla's own data, so the theme behaves
 * the same in any store whatever the merchant calls things. The name is never read.
 *
 * - `is_wallet_gift_card`                  → store wallet credit
 * - `group_products` / bundle              → a bundle
 * - `type: 'codes'`                       → a code delivered automatically
 * - `type: 'digital'`                     → a file to download
 * - a text option (any type)              → topped up for the shopper: the option takes
 *                                            the ID / phone / email, in the merchant's words
 * - `type: 'service'` + custom form       → the same, Salla's form takes it after the cart
 * - `type: 'service'`                     → a service
 * - anything else                         → nothing to promise beyond the product itself
 */

export type SellMode = 'topup' | 'code' | 'wallet' | 'digital' | 'bundle' | 'service' | 'other';

export interface ProductProfile {
  mode: SellMode;
  /** Where a top-up takes what it needs: the product's own options, or Salla's custom form. */
  inputVia?: 'options' | 'form';
  /** The option's own label ("آيدي اللاعب", "Player ID"), as the merchant wrote it. */
  inputLabel?: string;
}

export interface ProfileSource {
  type?: string | null;
  has_custom_form?: boolean | null;
  is_wallet_gift_card?: boolean | null;
  has_bundle_products?: boolean | null;
  options?: { name?: string | null; type?: string | null }[] | null;
}

const TEXT_OPTIONS = new Set(['text', 'textarea', 'number']);

/** The first option the shopper types into, if the product has one. */
function textOption(options: ProfileSource['options']) {
  return (options ?? []).find((o) => o && TEXT_OPTIONS.has(String(o.type)));
}

export function productProfile(p: ProfileSource): ProductProfile {
  if (p.is_wallet_gift_card) return { mode: 'wallet' };
  if (p.type === 'group_products' || p.has_bundle_products) return { mode: 'bundle' };
  if (p.type === 'codes') return { mode: 'code' };
  if (p.type === 'digital') return { mode: 'digital' };
  const option = textOption(p.options);
  if (option) return { mode: 'topup', inputVia: 'options', inputLabel: String(option.name ?? '').trim() || undefined };
  if (p.type === 'service' && p.has_custom_form) return { mode: 'topup', inputVia: 'form' };
  if (p.type === 'service') return { mode: 'service' };
  return { mode: 'other' };
}
