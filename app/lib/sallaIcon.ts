import { pickerValue } from './pickerValue';

/**
 * A Salla Icons class the merchant picked in an icon field ("sicon-gift"), or
 * undefined. Only the icon font's own class shape is accepted, so a saved value can
 * never inject other classes.
 */
export function sallaIcon(raw: unknown): string | undefined {
  const value = (typeof raw === 'string' ? raw : pickerValue(raw))?.trim();
  return value && /^sicon-[a-z0-9-]+$/.test(value) ? value : undefined;
}
