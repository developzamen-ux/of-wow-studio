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


/**
 * Sales words stores put in every pack's name («- خصم رائع والشحن في 30 ثانيه»,
 * «- كاش - باقل سعر - ببجي», «تقسيط تابي وتمارا»), which the page says once instead.
 */
const SALES_TAILS: RegExp[] = [
  /خصم\s+رائع/g,
  /و?الشحن\s+(?:في|خلال)\s+\d+\s*(?:ثانيه|ثانية|ثواني|ثوان|دقيقه|دقيقة|دقائق)/g,
  /(?:ال)?تسليم\s+(?:في\s+ثواني|فوري)(?:\s*\.{2,}|…)?/g,
  /ب[اأ]قل\s+سعر/g,
  /ارخص\s+سعر/g,
  /(?:^|[\s\-–—|])(?:تقسيط|بالتقسيط|[اأ]قساط)(?:\s+(?:تابي|تمارا|وتمارا|و?امكان|و?مدفوع|و))*\s*(?=$|[\s\-–—|])/g,
  /(?:^|[\s\-–—|])كاش(?=$|[\s\-–—|])/g,
  /\((?:نسخه|نسخة)\)/g,
  /\s*\.{2,}\s*$/g,
];

/** A pack name without its sales words or stray dashes; the name as written if nothing is left. */
export function cleanPackName(name: string): string {
  let s = String(name ?? '');
  for (const re of SALES_TAILS) s = s.replace(re, ' ');
  s = s
    .replace(/(?:\s*[-–—|]\s*){2,}/g, ' - ')
    .replace(/^[\s\-–—|.]+|[\s\-–—|.]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  // «325 شدة ببجي - ببجي»: a tail that only repeats a word of the name goes.
  const tail = /\s+[-–—|]\s+([^-–—|]+)$/.exec(s);
  if (tail && s.slice(0, tail.index).split(/\s+/).includes(tail[1].trim())) s = s.slice(0, tail.index).trim();
  return s || String(name ?? '').trim();
}

/** The delivery promise most pack names carry («الشحن في 30 ثانيه»), said once: «الشحن خلال ٣٠ ثانية». */
export function salesPromise(names: readonly string[]): string | undefined {
  const seconds = names.map((n) => /الشحن\s+(?:في|خلال)\s+(\d+)\s*(?:ثانيه|ثانية|ثواني|ثوان)/.exec(String(n))?.[1]);
  const first = seconds.find(Boolean);
  if (!first || seconds.filter((x) => x === first).length * 2 < names.length) return undefined;
  return `الشحن خلال ${first} ثانية`;
}
