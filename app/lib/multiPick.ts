/**
 * Several packs of one category into the cart at once. Each pack is its own Salla
 * product with its own options; a field the packs share (the same label, e.g. the
 * player ID) is typed once and sent to every pack. Only Salla's own data is read:
 * a pack whose required options are a list to pick from (a server, a region) cannot
 * share one answer, so it is bought on its own.
 */

import { inputFields, type ProfileOption } from './productProfile';

/** Options the shopper types; the ones one answer can serve for every pack. */
const SHAREABLE = new Set(['text', 'textarea', 'number', 'date', 'time', 'datetime']);

export interface MultiSource {
  id: number | string;
  options?: (ProfileOption & { values?: unknown[] | null })[] | null;
}

/** One input on screen, standing for the same field of every pack that has it. */
export interface SharedField {
  key: string;
  label: string;
  hint?: string;
  type: string;
  required: boolean;
  /** Product id → that product's option id for this field. */
  ids: Record<string, string>;
}

const keyOf = (label: string, type: string) =>
  `${type}:${label.replace(/\s+/g, ' ').trim().toLowerCase()}`;

/**
 * True when every required option of the pack is a typed field one answer can fill.
 * A required list (a server, a variant) needs the pack's own page.
 */
export function canShareFields(p: MultiSource): boolean {
  return (p.options ?? []).every((o) => !o?.required || SHAREABLE.has(String(o.type)));
}

/** The fields of the chosen packs, merged by label and type, in first-seen order. */
export function sharedFields(packs: readonly MultiSource[]): SharedField[] {
  const out = new Map<string, SharedField>();
  for (const p of packs) {
    const types = new Map((p.options ?? []).map((o) => [String(o?.id ?? ''), String(o?.type ?? '')]));
    for (const f of inputFields(p.options)) {
      const type = types.get(f.id) ?? 'text';
      if (!SHAREABLE.has(type) || !f.id) continue;
      const key = keyOf(f.label, type);
      const field = out.get(key) ?? { key, label: f.label, hint: f.hint, type, required: false, ids: {} };
      field.required ||= f.required;
      field.hint ??= f.hint;
      field.ids[String(p.id)] = f.id;
      out.set(key, field);
    }
  }
  return [...out.values()];
}

/** Keys of required shared fields still empty. */
export function missingShared(fields: readonly SharedField[], values: Record<string, string>): string[] {
  return fields.filter((f) => f.required && !values[f.key]?.trim()).map((f) => f.key);
}

export interface PickLine {
  id: string;
  quantity: number;
}

/** What Salla's add-to-cart form gets for each pack: its id, quantity and answers. */
export function cartForms(
  lines: readonly PickLine[],
  fields: readonly SharedField[],
  values: Record<string, string>
): { id: string; quantity: number; options: Record<string, string> }[] {
  return lines.map(({ id, quantity }) => {
    const options: Record<string, string> = {};
    for (const f of fields) {
      const optionId = f.ids[id];
      const value = values[f.key]?.trim();
      if (optionId && value) options[optionId] = value;
    }
    return { id, quantity: Math.max(1, Math.floor(quantity) || 1), options };
  });
}
