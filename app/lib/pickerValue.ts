/**
 * The value of a merchant's dropdown setting, however Salla saved it: a plain
 * string, `{ value }` / `{ key }`, or a one-item array of those.
 */
export function pickerValue(raw: unknown): string | undefined {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (typeof first === 'string') return first;
  if (!first || typeof first !== 'object') return undefined;
  const option = first as { value?: unknown; key?: unknown };
  return typeof option.value === 'string' ? option.value : typeof option.key === 'string' ? option.key : undefined;
}
