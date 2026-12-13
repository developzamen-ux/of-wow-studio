/**
 * Short pack names, as the leading games stores show them: the words every pack of a
 * category starts with («نشحن لك», «ستور بلايستيشن سعودي») are dropped. «نشحن لك 10 شدة»
 * → «10 شدة». The end is never cut: it holds the unit or the currency.
 * Only what the packs share is removed, so it works with any store's wording; when the
 * result would leave a name empty or make two packs look alike, the names stay as written.
 */

/** A token that only separates (a dash, a bar): never left at the start of a name. */
const SEPARATOR = /^[-–—|·:،,/]+$/;

export function shortPackNames(names: readonly string[]): string[] {
  const full = names.map((n) => String(n ?? '').trim());
  if (full.length < 2) return full;
  // A word and a number written together («لودو7470», «100ريال») count as two words.
  const words = full.map((n) =>
    n
      .replace(/(\p{L})(\p{N})/gu, '$1 $2')
      .replace(/(\p{N})(\p{L})/gu, '$1 $2')
      .split(/\s+/)
      .filter(Boolean)
  );
  if (words.some((w) => !w.length)) return full;

  let start = 0;
  while (words.every((w) => w.length > start + 1 && w[start] === words[0][start])) start += 1;
  if (!start) return full;
  const rest = words.map((w) => {
    let i = start;
    while (i < w.length - 1 && SEPARATOR.test(w[i])) i += 1;
    return w.slice(i);
  });

  const short = rest.map((w) => w.join(' '));
  // Two different packs must not end up with the same name.
  if (new Set(short).size !== new Set(full).size) return full;
  return short;
}
