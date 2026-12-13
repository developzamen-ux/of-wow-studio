/**
 * Short pack names, as the leading games stores show them: the words every pack of a
 * category starts with («نشحن لك», «ستور بلايستيشن سعودي») are dropped. «نشحن لك 10 شدة»
 * → «10 شدة». The end is never cut: it holds the unit or the currency.
 * Only what most packs share is removed, so it works with any store's wording. A few
 * odd packs in the list («كرت دعم شعبية فوري 50K» among «شعبية ببجي متفرقات 10000…»)
 * keep their own names and don't stop the others from being shortened. When the result
 * would leave a name empty or make two packs look alike, the names stay as written.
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

  // The start most packs share: at least half of them, and two. Each word is taken only
  // while that many packs still go on after it, so no name is left empty.
  const enough = Math.max(2, Math.ceil(full.length / 2));
  const prefix: string[] = [];
  let family = words;
  for (;;) {
    const k = prefix.length;
    const counts = new Map<string, number>();
    for (const w of family) if (w.length > k + 1) counts.set(w[k], (counts.get(w[k]) ?? 0) + 1);
    let next: string | undefined;
    let best = 0;
    for (const [word, count] of counts) if (count > best) [next, best] = [word, count];
    if (next === undefined || best < enough) break;
    prefix.push(next);
    family = family.filter((w) => w.length > k + 1 && w[k] === next);
  }
  if (!prefix.length) return full;
  const rest = words.map((w) => {
    // A pack outside the family drops only the words it shares with the start.
    let i = 0;
    while (i < prefix.length && i < w.length - 1 && w[i] === prefix[i]) i += 1;
    while (i && i < w.length - 1 && SEPARATOR.test(w[i])) i += 1;
    return i ? w.slice(i) : undefined;
  });

  // A name with nothing dropped stays exactly as written («50K», not «50 K»).
  const short = rest.map((w, n) => (w ? w.join(' ') : full[n]));
  // Two different packs must not end up with the same name.
  if (new Set(short).size !== new Set(full).size) return full;
  return short;
}
